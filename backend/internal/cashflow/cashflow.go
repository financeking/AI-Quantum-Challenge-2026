package cashflow

import (
	"bytes"
	"encoding/json"
	"math"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/sme-health-score/backend/internal/config"
	"github.com/sme-health-score/backend/internal/middleware"
)

type Handler struct {
	DB  *pgxpool.Pool
	Cfg config.Config
}

type Forecast struct {
	ID          string          `json:"id,omitempty"`
	CompanyID   string          `json:"company_id"`
	Scenario    string          `json:"scenario"`
	HorizonDays int             `json:"horizon_days"`
	OpeningCash float64         `json:"opening_cash"`
	ClosingCash float64         `json:"closing_cash"`
	NetCashflow float64         `json:"net_cashflow"`
	RunwayDays  int             `json:"runway_days"`
	Points      []ForecastPoint `json:"points"`
	Warnings    []string        `json:"warnings"`
	CreatedAt   time.Time       `json:"created_at"`
}

type ForecastPoint struct {
	Date    string  `json:"date"`
	Balance float64 `json:"balance"`
	Inflow  float64 `json:"inflow"`
	Outflow float64 `json:"outflow"`
}

func RegisterRoutes(company *gin.RouterGroup, h Handler) {
	company.POST("/cashflow/forecast", middleware.Audit(h.DB, "cashflow.forecast", "cashflow_forecast"), h.CreateForecast)
	company.GET("/cashflow/forecast", h.LatestForecast)
	company.POST("/cashflow/scenarios", h.Scenarios)
}

func (h Handler) CreateForecast(c *gin.Context) {
	var req struct {
		HorizonDays int    `json:"horizon_days"`
		Scenario    string `json:"scenario"`
	}
	_ = c.ShouldBindJSON(&req)
	if req.HorizonDays == 0 {
		req.HorizonDays = 90
	}
	if req.Scenario == "" {
		req.Scenario = "Base case"
	}
	forecast, aiOK := h.aiForecast(c, c.Param("id"), req.Scenario, req.HorizonDays)
	if !aiOK {
		forecast = h.localForecast(c, c.Param("id"), req.Scenario, req.HorizonDays)
	}
	saved, err := h.save(c, forecast)
	if err != nil {
		middleware.ServerError(c, "could not save forecast")
		return
	}
	middleware.Created(c, gin.H{"forecast": saved})
}

func (h Handler) LatestForecast(c *gin.Context) {
	var forecast Forecast
	var points, warnings []byte
	err := h.DB.QueryRow(c.Request.Context(), `
		SELECT id, company_id, scenario, horizon_days, opening_cash, closing_cash, net_cashflow, runway_days,
		       points, warnings, created_at
		FROM cashflow_forecasts
		WHERE company_id = $1
		ORDER BY created_at DESC
		LIMIT 1
	`, c.Param("id")).Scan(&forecast.ID, &forecast.CompanyID, &forecast.Scenario, &forecast.HorizonDays, &forecast.OpeningCash, &forecast.ClosingCash, &forecast.NetCashflow, &forecast.RunwayDays, &points, &warnings, &forecast.CreatedAt)
	if err != nil {
		middleware.NotFound(c, "forecast not found")
		return
	}
	_ = json.Unmarshal(points, &forecast.Points)
	_ = json.Unmarshal(warnings, &forecast.Warnings)
	middleware.OK(c, gin.H{"forecast": forecast})
}

func (h Handler) Scenarios(c *gin.Context) {
	scenarios := []string{"Base case", "Revenue down 20%", "Expense up 15%", "Late receivables"}
	forecasts := []Forecast{}
	for _, scenario := range scenarios {
		forecasts = append(forecasts, h.localForecast(c, c.Param("id"), scenario, 90))
	}
	middleware.OK(c, gin.H{"scenarios": forecasts})
}

func (h Handler) aiForecast(c *gin.Context, companyID, scenario string, horizon int) (Forecast, bool) {
	payload, _ := json.Marshal(map[string]any{
		"company_id":    companyID,
		"scenario":      scenario,
		"horizon_days":  horizon,
		"model_version": "mock-v1",
	})
	client := http.Client{Timeout: 900 * time.Millisecond}
	resp, err := client.Post(h.Cfg.AIServiceURL+"/ai/v1/forecast", "application/json", bytes.NewReader(payload))
	if err != nil || resp.StatusCode >= 300 {
		return Forecast{}, false
	}
	defer resp.Body.Close()
	var forecast Forecast
	if err := json.NewDecoder(resp.Body).Decode(&forecast); err != nil || forecast.HorizonDays == 0 {
		return Forecast{}, false
	}
	forecast.CompanyID = companyID
	return forecast, true
}

func (h Handler) localForecast(c *gin.Context, companyID, scenario string, horizon int) Forecast {
	var inflow30, outflow30 float64
	_ = h.DB.QueryRow(c.Request.Context(), `
		SELECT
			COALESCE(SUM(amount) FILTER (WHERE direction = 'inflow'), 0),
			COALESCE(SUM(amount) FILTER (WHERE direction = 'outflow'), 0)
		FROM transactions
		WHERE company_id = $1 AND posted_at >= current_date - interval '90 days'
	`, companyID).Scan(&inflow30, &outflow30)
	avgDailyInflow := inflow30 / 90
	avgDailyOutflow := outflow30 / 90
	openingCash := math.Max(35000, inflow30-outflow30+85000)
	switch scenario {
	case "Revenue down 20%":
		avgDailyInflow *= 0.8
	case "Expense up 15%":
		avgDailyOutflow *= 1.15
	case "Late receivables":
		avgDailyInflow *= 0.72
	}
	points := make([]ForecastPoint, 0, horizon)
	balance := openingCash
	warnings := []string{}
	for day := 1; day <= horizon; day++ {
		inflow := avgDailyInflow * seasonalMultiplier(day)
		outflow := avgDailyOutflow
		if day%30 == 25 {
			outflow *= 1.7
		}
		balance += inflow - outflow
		if balance < openingCash*0.35 && len(warnings) == 0 {
			warnings = append(warnings, "Projected cash balance drops below 35% of opening cash.")
		}
		points = append(points, ForecastPoint{
			Date:    time.Now().AddDate(0, 0, day).Format("2006-01-02"),
			Balance: math.Round(balance),
			Inflow:  math.Round(inflow),
			Outflow: math.Round(outflow),
		})
	}
	if len(warnings) == 0 {
		warnings = append(warnings, "Cash runway remains above the warning threshold for this scenario.")
	}
	net := balance - openingCash
	runway := horizon
	if avgDailyOutflow > avgDailyInflow {
		runway = int(openingCash / (avgDailyOutflow - avgDailyInflow))
	}
	return Forecast{
		CompanyID:   companyID,
		Scenario:    scenario,
		HorizonDays: horizon,
		OpeningCash: math.Round(openingCash),
		ClosingCash: math.Round(balance),
		NetCashflow: math.Round(net),
		RunwayDays:  runway,
		Points:      points,
		Warnings:    warnings,
		CreatedAt:   time.Now(),
	}
}

func (h Handler) save(c *gin.Context, forecast Forecast) (Forecast, error) {
	points, _ := json.Marshal(forecast.Points)
	warnings, _ := json.Marshal(forecast.Warnings)
	err := h.DB.QueryRow(c.Request.Context(), `
		INSERT INTO cashflow_forecasts (company_id, scenario, horizon_days, opening_cash, closing_cash, net_cashflow, runway_days, points, warnings)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING id, created_at
	`, forecast.CompanyID, forecast.Scenario, forecast.HorizonDays, forecast.OpeningCash, forecast.ClosingCash, forecast.NetCashflow, forecast.RunwayDays, string(points), string(warnings)).Scan(&forecast.ID, &forecast.CreatedAt)
	return forecast, err
}

func seasonalMultiplier(day int) float64 {
	if day%30 < 8 {
		return 1.35
	}
	if day%30 > 23 {
		return 0.7
	}
	return 1
}
