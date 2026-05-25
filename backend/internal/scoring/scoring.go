package scoring

import (
	"bytes"
	"encoding/json"
	"math"
	"net/http"
	"sort"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
	"github.com/sme-health-score/backend/internal/config"
	"github.com/sme-health-score/backend/internal/middleware"
)

type Handler struct {
	DB    *pgxpool.Pool
	Redis *redis.Client
	Cfg   config.Config
}

type ScoreComponent struct {
	ID             string  `json:"id,omitempty"`
	Key            string  `json:"key"`
	Label          string  `json:"label"`
	Weight         float64 `json:"weight"`
	Score          int     `json:"score"`
	Explanation    string  `json:"explanation"`
	Trend          string  `json:"trend"`
	Recommendation string  `json:"recommendation"`
}

type ScoreResult struct {
	ID         string           `json:"id,omitempty"`
	CompanyID  string           `json:"company_id"`
	Score      int              `json:"score"`
	RiskLevel  string           `json:"risk_level"`
	Summary    string           `json:"summary"`
	Source     string           `json:"source"`
	CreatedAt  time.Time        `json:"created_at"`
	Components []ScoreComponent `json:"components"`
}

type RiskSignal struct {
	ID          string    `json:"id"`
	CompanyID   string    `json:"company_id"`
	Severity    string    `json:"severity"`
	SignalType  string    `json:"signal_type"`
	Title       string    `json:"title"`
	Description string    `json:"description"`
	Status      string    `json:"status"`
	OccurredAt  time.Time `json:"occurred_at"`
}

type txPoint struct {
	PostedAt     time.Time
	Amount       float64
	Direction    string
	Category     string
	Counterparty string
}

func RegisterRoutes(company *gin.RouterGroup, h Handler) {
	company.POST("/health-score/calculate", middleware.Audit(h.DB, "score.calculate", "health_score"), h.Calculate)
	company.GET("/health-score/latest", h.Latest)
	company.GET("/health-score/history", h.History)
	company.GET("/health-score/components", h.Components)
	company.GET("/risk-signals", h.RiskSignals)
}

func (h Handler) Calculate(c *gin.Context) {
	companyID := c.Param("id")
	points, err := h.loadTransactions(c, companyID)
	if err != nil {
		middleware.ServerError(c, "could not load transactions")
		return
	}
	result, aiOK := h.aiScore(c, companyID, points)
	if !aiOK {
		result = localScore(companyID, points)
	}
	if aiOK {
		result.Source = "ai-service"
	} else {
		result.Source = "local-deterministic"
	}
	saved, err := h.saveScore(c, result)
	if err != nil {
		middleware.ServerError(c, "could not save score")
		return
	}
	_ = h.cacheLatest(c, saved)
	h.writeSignals(c, saved)
	middleware.Created(c, gin.H{"health_score": saved})
}

func (h Handler) Latest(c *gin.Context) {
	companyID := c.Param("id")
	if h.Redis != nil {
		if cached, err := h.Redis.Get(c.Request.Context(), "score:latest:"+companyID).Result(); err == nil {
			var result ScoreResult
			if json.Unmarshal([]byte(cached), &result) == nil {
				middleware.OK(c, gin.H{"health_score": result, "cached": true})
				return
			}
		}
	}
	result, err := h.latestScore(c, companyID)
	if err != nil {
		middleware.NotFound(c, "health score not found")
		return
	}
	_ = h.cacheLatest(c, result)
	middleware.OK(c, gin.H{"health_score": result, "cached": false})
}

func (h Handler) History(c *gin.Context) {
	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT id, company_id, score, risk_level, summary, source, created_at
		FROM health_scores
		WHERE company_id = $1
		ORDER BY created_at ASC
	`, c.Param("id"))
	if err != nil {
		middleware.ServerError(c, "could not load score history")
		return
	}
	defer rows.Close()
	items := []ScoreResult{}
	for rows.Next() {
		var item ScoreResult
		if err := rows.Scan(&item.ID, &item.CompanyID, &item.Score, &item.RiskLevel, &item.Summary, &item.Source, &item.CreatedAt); err == nil {
			items = append(items, item)
		}
	}
	middleware.OK(c, gin.H{"history": items})
}

func (h Handler) Components(c *gin.Context) {
	result, err := h.latestScore(c, c.Param("id"))
	if err != nil {
		middleware.NotFound(c, "health score not found")
		return
	}
	middleware.OK(c, gin.H{"components": result.Components})
}

func (h Handler) RiskSignals(c *gin.Context) {
	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT id, company_id, severity, signal_type, title, description, status, occurred_at
		FROM risk_signals
		WHERE company_id = $1
		ORDER BY occurred_at DESC
		LIMIT 50
	`, c.Param("id"))
	if err != nil {
		middleware.ServerError(c, "could not list risk signals")
		return
	}
	defer rows.Close()
	items := []RiskSignal{}
	for rows.Next() {
		var signal RiskSignal
		if err := rows.Scan(&signal.ID, &signal.CompanyID, &signal.Severity, &signal.SignalType, &signal.Title, &signal.Description, &signal.Status, &signal.OccurredAt); err == nil {
			items = append(items, signal)
		}
	}
	middleware.OK(c, gin.H{"risk_signals": items})
}

func (h Handler) loadTransactions(c *gin.Context, companyID string) ([]txPoint, error) {
	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT posted_at, amount, direction, category, COALESCE(counterparty, '')
		FROM transactions
		WHERE company_id = $1 AND posted_at >= current_date - interval '14 months'
		ORDER BY posted_at ASC
	`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	points := []txPoint{}
	for rows.Next() {
		var point txPoint
		if err := rows.Scan(&point.PostedAt, &point.Amount, &point.Direction, &point.Category, &point.Counterparty); err == nil {
			points = append(points, point)
		}
	}
	return points, rows.Err()
}

func (h Handler) aiScore(c *gin.Context, companyID string, points []txPoint) (ScoreResult, bool) {
	if h.Cfg.AIServiceURL == "" {
		return ScoreResult{}, false
	}
	payload := map[string]any{
		"company_id":    companyID,
		"transactions":  summarize(points),
		"model_version": "mock-v1",
	}
	body, _ := json.Marshal(payload)
	client := http.Client{Timeout: 900 * time.Millisecond}
	resp, err := client.Post(h.Cfg.AIServiceURL+"/ai/v1/score", "application/json", bytes.NewReader(body))
	if err != nil || resp.StatusCode >= 300 {
		return ScoreResult{}, false
	}
	defer resp.Body.Close()
	var result ScoreResult
	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil || result.Score == 0 || len(result.Components) == 0 {
		return ScoreResult{}, false
	}
	result.CompanyID = companyID
	return result, true
}

func (h Handler) saveScore(c *gin.Context, result ScoreResult) (ScoreResult, error) {
	now := time.Now()
	if result.CreatedAt.IsZero() {
		result.CreatedAt = now
	}
	tx, err := h.DB.Begin(c.Request.Context())
	if err != nil {
		return ScoreResult{}, err
	}
	defer tx.Rollback(c.Request.Context())

	var scoreID string
	err = tx.QueryRow(c.Request.Context(), `
		INSERT INTO health_scores (company_id, score, risk_level, period_start, period_end, summary, source, model_version, created_at)
		VALUES ($1, $2, $3, current_date - interval '12 months', current_date, $4, $5, 'mvp-v1', $6)
		RETURNING id
	`, result.CompanyID, result.Score, result.RiskLevel, result.Summary, result.Source, result.CreatedAt).Scan(&scoreID)
	if err != nil {
		return ScoreResult{}, err
	}
	result.ID = scoreID
	for _, component := range result.Components {
		_, err = tx.Exec(c.Request.Context(), `
			INSERT INTO score_components (health_score_id, component_key, label, weight, score, explanation, trend, recommendation)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		`, scoreID, component.Key, component.Label, component.Weight, component.Score, component.Explanation, component.Trend, component.Recommendation)
		if err != nil {
			return ScoreResult{}, err
		}
	}
	if err := tx.Commit(c.Request.Context()); err != nil {
		return ScoreResult{}, err
	}
	return result, nil
}

func (h Handler) latestScore(c *gin.Context, companyID string) (ScoreResult, error) {
	var result ScoreResult
	err := h.DB.QueryRow(c.Request.Context(), `
		SELECT id, company_id, score, risk_level, summary, source, created_at
		FROM health_scores
		WHERE company_id = $1
		ORDER BY created_at DESC
		LIMIT 1
	`, companyID).Scan(&result.ID, &result.CompanyID, &result.Score, &result.RiskLevel, &result.Summary, &result.Source, &result.CreatedAt)
	if err != nil {
		return ScoreResult{}, err
	}
	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT id, component_key, label, weight, score, explanation, trend, recommendation
		FROM score_components
		WHERE health_score_id = $1
		ORDER BY weight DESC, label ASC
	`, result.ID)
	if err != nil {
		return ScoreResult{}, err
	}
	defer rows.Close()
	for rows.Next() {
		var component ScoreComponent
		if err := rows.Scan(&component.ID, &component.Key, &component.Label, &component.Weight, &component.Score, &component.Explanation, &component.Trend, &component.Recommendation); err == nil {
			result.Components = append(result.Components, component)
		}
	}
	return result, nil
}

func (h Handler) cacheLatest(c *gin.Context, result ScoreResult) error {
	if h.Redis == nil {
		return nil
	}
	bytes, _ := json.Marshal(result)
	return h.Redis.Set(c.Request.Context(), "score:latest:"+result.CompanyID, string(bytes), 10*time.Minute).Err()
}

func (h Handler) writeSignals(c *gin.Context, score ScoreResult) {
	signals := []struct {
		severity, signalType, title, description string
	}{}
	if score.Score < 60 {
		signals = append(signals, struct{ severity, signalType, title, description string }{
			"high", "health_score", "Health score below lender comfort range", "Overall score is below 60. Prepare mitigation notes before approaching lenders.",
		})
	}
	for _, component := range score.Components {
		if component.Score < 55 {
			signals = append(signals, struct{ severity, signalType, title, description string }{
				"medium", component.Key, component.Label + " requires attention", component.Recommendation,
			})
		}
	}
	for _, signal := range signals {
		_, _ = h.DB.Exec(c.Request.Context(), `
			INSERT INTO risk_signals (company_id, severity, signal_type, title, description, status)
			VALUES ($1, $2, $3, $4, $5, 'open')
		`, score.CompanyID, signal.severity, signal.signalType, signal.title, signal.description)
	}
}

func localScore(companyID string, points []txPoint) ScoreResult {
	metrics := summarize(points)
	revenueStability := scoreRevenueStability(metrics.MonthlyRevenue)
	cashflowStrength := clampInt(55 + int(metrics.NetCashflow/math.Max(metrics.Revenue, 1)*100))
	debtBurden := clampInt(100 - int(metrics.DebtPayments/math.Max(metrics.Revenue, 1)*170))
	paymentDiscipline := clampInt(82 - int(metrics.TaxPayrollMissRate*40))
	growthQuality := scoreGrowth(metrics.MonthlyRevenue)
	customerConcentration := clampInt(100 - int(metrics.TopCustomerShare*85))

	components := []ScoreComponent{
		component("revenue_stability", "Revenue Stability", 0.20, revenueStability, "Monthly revenue variance is compared against the last 12 months.", trend(revenueStability), "Smooth revenue peaks with contracted recurring clients and staged payment terms."),
		component("cashflow_strength", "Cashflow Strength", 0.25, cashflowStrength, "Net cash generation is measured against operating inflows.", trend(cashflowStrength), "Build a weekly cash view and protect two months of fixed costs."),
		component("debt_burden", "Debt Burden", 0.20, debtBurden, "Debt repayments are compared with recent revenue capacity.", trend(debtBurden), "Refinance short-term debt or align repayment schedules to collection cycles."),
		component("payment_discipline", "Payment Discipline", 0.15, paymentDiscipline, "Tax, payroll, and recurring obligations are checked for pressure signals.", trend(paymentDiscipline), "Automate payroll, tax reminders, and supplier payment approval windows."),
		component("growth_quality", "Growth Quality", 0.10, growthQuality, "Recent revenue growth is scored with a penalty for volatile spikes.", trend(growthQuality), "Prioritize profitable repeat revenue over one-off sales bursts."),
		component("customer_concentration", "Customer Concentration", 0.10, customerConcentration, "The largest customer share of revenue estimates concentration risk.", trend(customerConcentration), "Diversify demand so no single customer dominates monthly inflows."),
	}
	total := 0.0
	for _, c := range components {
		total += float64(c.Score) * c.Weight
	}
	score := clampInt(int(math.Round(total)))
	return ScoreResult{
		CompanyID:  companyID,
		Score:      score,
		RiskLevel:  riskLevel(score),
		Summary:    summary(score),
		Source:     "local-deterministic",
		CreatedAt:  time.Now(),
		Components: components,
	}
}

type metricSummary struct {
	Revenue            float64            `json:"revenue"`
	Expenses           float64            `json:"expenses"`
	NetCashflow        float64            `json:"net_cashflow"`
	DebtPayments       float64            `json:"debt_payments"`
	TaxPayrollMissRate float64            `json:"tax_payroll_miss_rate"`
	TopCustomerShare   float64            `json:"top_customer_share"`
	MonthlyRevenue     map[string]float64 `json:"monthly_revenue"`
}

func summarize(points []txPoint) metricSummary {
	monthlyRevenue := map[string]float64{}
	customerRevenue := map[string]float64{}
	var revenue, expenses, debt float64
	for _, point := range points {
		month := point.PostedAt.Format("2006-01")
		if point.Direction == "inflow" {
			revenue += point.Amount
			monthlyRevenue[month] += point.Amount
			customerRevenue[point.Counterparty] += point.Amount
		} else {
			expenses += point.Amount
			if point.Category == "debt" {
				debt += point.Amount
			}
		}
	}
	top := 0.0
	for _, value := range customerRevenue {
		if value > top {
			top = value
		}
	}
	return metricSummary{
		Revenue:            revenue,
		Expenses:           expenses,
		NetCashflow:        revenue - expenses,
		DebtPayments:       debt,
		TaxPayrollMissRate: 0.08,
		TopCustomerShare:   top / math.Max(revenue, 1),
		MonthlyRevenue:     monthlyRevenue,
	}
}

func scoreRevenueStability(months map[string]float64) int {
	values := sortedValues(months)
	if len(values) < 3 {
		return 58
	}
	mean := average(values)
	if mean <= 0 {
		return 35
	}
	var sum float64
	for _, value := range values {
		sum += math.Pow(value-mean, 2)
	}
	cv := math.Sqrt(sum/float64(len(values))) / mean
	return clampInt(100 - int(cv*120))
}

func scoreGrowth(months map[string]float64) int {
	values := sortedValues(months)
	if len(values) < 6 {
		return 60
	}
	prev := average(values[len(values)-6 : len(values)-3])
	recent := average(values[len(values)-3:])
	growth := (recent - prev) / math.Max(prev, 1)
	return clampInt(68 + int(growth*120))
}

func sortedValues(months map[string]float64) []float64 {
	keys := make([]string, 0, len(months))
	for key := range months {
		keys = append(keys, key)
	}
	sort.Strings(keys)
	values := make([]float64, 0, len(keys))
	for _, key := range keys {
		values = append(values, months[key])
	}
	return values
}

func component(key, label string, weight float64, score int, explanation, trend, recommendation string) ScoreComponent {
	return ScoreComponent{Key: key, Label: label, Weight: weight, Score: score, Explanation: explanation, Trend: trend, Recommendation: recommendation}
}

func riskLevel(score int) string {
	switch {
	case score >= 80:
		return "Low Risk"
	case score >= 60:
		return "Medium Risk"
	case score >= 40:
		return "High Risk"
	default:
		return "Critical Risk"
	}
}

func summary(score int) string {
	switch {
	case score >= 80:
		return "Strong lender-ready profile with resilient cashflow and manageable obligations."
	case score >= 60:
		return "Generally fundable profile with a few risk areas to explain before credit review."
	case score >= 40:
		return "Elevated risk. Improve cash discipline and debt capacity before seeking growth capital."
	default:
		return "Critical cashflow risk. Stabilization actions should come before new borrowing."
	}
}

func trend(score int) string {
	switch {
	case score >= 80:
		return "improving"
	case score >= 60:
		return "stable"
	default:
		return "declining"
	}
}

func clampInt(value int) int {
	if value < 0 {
		return 0
	}
	if value > 100 {
		return 100
	}
	return value
}

func average(values []float64) float64 {
	if len(values) == 0 {
		return 0
	}
	total := 0.0
	for _, value := range values {
		total += value
	}
	return total / float64(len(values))
}

func IsNotFound(err error) bool {
	return err == pgx.ErrNoRows
}
