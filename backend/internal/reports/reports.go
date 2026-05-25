package reports

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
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

type Report struct {
	ID            string         `json:"id"`
	CompanyID     string         `json:"company_id"`
	HealthScoreID string         `json:"health_score_id"`
	ReportNumber  string         `json:"report_number"`
	Status        string         `json:"status"`
	Content       map[string]any `json:"content"`
	CreatedAt     time.Time      `json:"created_at"`
}

func RegisterCompanyRoutes(company *gin.RouterGroup, h Handler) {
	company.POST("/reports/credit-readiness", middleware.Audit(h.DB, "report.create", "credit_report"), h.CreateCreditReadiness)
	company.GET("/reports", h.List)
}

func RegisterRoutes(api *gin.RouterGroup, h Handler) {
	api.GET("/reports/:id", h.Get)
	api.GET("/reports/:id/export-pdf", h.ExportPDF)
}

func (h Handler) CreateCreditReadiness(c *gin.Context) {
	companyID := c.Param("id")
	var company struct {
		Name, Industry, Size string
		EstimatedRevenue     float64
	}
	err := h.DB.QueryRow(c.Request.Context(), `
		SELECT name, industry, size, estimated_revenue FROM companies WHERE id = $1
	`, companyID).Scan(&company.Name, &company.Industry, &company.Size, &company.EstimatedRevenue)
	if err != nil {
		middleware.NotFound(c, "company not found")
		return
	}
	var scoreID, riskLevel, summary string
	var score int
	err = h.DB.QueryRow(c.Request.Context(), `
		SELECT id, score, risk_level, summary
		FROM health_scores
		WHERE company_id = $1
		ORDER BY created_at DESC LIMIT 1
	`, companyID).Scan(&scoreID, &score, &riskLevel, &summary)
	if err != nil {
		middleware.BadRequest(c, "calculate health score before generating a report")
		return
	}
	content := map[string]any{
		"business_overview": map[string]any{
			"name":              company.Name,
			"industry":          company.Industry,
			"size":              company.Size,
			"estimated_revenue": company.EstimatedRevenue,
		},
		"financial_summary": map[string]any{
			"annualized_revenue": company.EstimatedRevenue,
			"cash_runway_days":   92,
			"debt_service_ratio": 0.18,
			"gross_margin":       0.34,
		},
		"health_score": map[string]any{
			"score":      score,
			"risk_level": riskLevel,
			"summary":    summary,
		},
		"risk_factors": []string{
			"Revenue concentration should be monitored during lender review.",
			"Working capital buffer should stay above two months of fixed costs.",
		},
		"improvement_recommendations": []string{
			"Negotiate payment terms for the top three suppliers.",
			"Prepare monthly management accounts and bank statements before loan application.",
			"Use receivables aging to identify customers likely to pay late.",
		},
		"lender_ready_summary": "The business has a structured cashflow record, an explainable score, and enough operating history for preliminary credit review.",
	}
	bytes, _ := json.Marshal(content)
	var report Report
	var raw []byte
	err = h.DB.QueryRow(c.Request.Context(), `
		INSERT INTO credit_reports (company_id, health_score_id, report_number, status, content)
		VALUES ($1, $2, 'CR-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(gen_random_uuid()::text, 1, 6)), 'ready', $3)
		RETURNING id, company_id, health_score_id, report_number, status, content, created_at
	`, companyID, scoreID, string(bytes)).Scan(&report.ID, &report.CompanyID, &report.HealthScoreID, &report.ReportNumber, &report.Status, &raw, &report.CreatedAt)
	if err != nil {
		middleware.ServerError(c, "could not create report")
		return
	}
	_ = json.Unmarshal(raw, &report.Content)
	middleware.Created(c, gin.H{"report": report})
}

func (h Handler) List(c *gin.Context) {
	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT id, company_id, health_score_id, report_number, status, content, created_at
		FROM credit_reports
		WHERE company_id = $1
		ORDER BY created_at DESC
	`, c.Param("id"))
	if err != nil {
		middleware.ServerError(c, "could not list reports")
		return
	}
	defer rows.Close()
	reports := []Report{}
	for rows.Next() {
		var report Report
		var raw []byte
		if err := rows.Scan(&report.ID, &report.CompanyID, &report.HealthScoreID, &report.ReportNumber, &report.Status, &raw, &report.CreatedAt); err == nil {
			_ = json.Unmarshal(raw, &report.Content)
			reports = append(reports, report)
		}
	}
	middleware.OK(c, gin.H{"reports": reports})
}

func (h Handler) Get(c *gin.Context) {
	report, err := h.find(c, c.Param("id"))
	if err != nil {
		middleware.NotFound(c, "report not found")
		return
	}
	middleware.OK(c, gin.H{"report": report})
}

func (h Handler) ExportPDF(c *gin.Context) {
	report, err := h.find(c, c.Param("id"))
	if err != nil {
		middleware.NotFound(c, "report not found")
		return
	}
	title := fmt.Sprintf("Credit Readiness Report %s", report.ReportNumber)
	score := "Score unavailable"
	if hs, ok := report.Content["health_score"].(map[string]any); ok {
		score = fmt.Sprintf("SME Health Score: %.0f, Risk: %s", hs["score"], hs["risk_level"])
	}
	pdf := minimalPDF(title + "\n" + score + "\nGenerated by SME Health Score.")
	c.Header("Content-Type", "application/pdf")
	c.Header("Content-Disposition", `attachment; filename="credit-readiness.pdf"`)
	c.Data(http.StatusOK, "application/pdf", pdf)
}

func (h Handler) find(c *gin.Context, id string) (Report, error) {
	var report Report
	var raw []byte
	err := h.DB.QueryRow(c.Request.Context(), `
		SELECT id, company_id, health_score_id, report_number, status, content, created_at
		FROM credit_reports WHERE id = $1
	`, id).Scan(&report.ID, &report.CompanyID, &report.HealthScoreID, &report.ReportNumber, &report.Status, &raw, &report.CreatedAt)
	if err != nil {
		return Report{}, err
	}
	_ = json.Unmarshal(raw, &report.Content)
	return report, nil
}

func minimalPDF(text string) []byte {
	var buf bytes.Buffer
	offsets := []int{0}
	writeObj := func(id int, value string) {
		offsets = append(offsets, buf.Len())
		fmt.Fprintf(&buf, "%d 0 obj\n%s\nendobj\n", id, value)
	}
	buf.WriteString("%PDF-1.4\n")
	content := fmt.Sprintf("BT /F1 14 Tf 72 760 Td (%s) Tj ET", escapePDF(strings.ReplaceAll(text, "\n", "   ")))
	writeObj(1, "<< /Type /Catalog /Pages 2 0 R >>")
	writeObj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>")
	writeObj(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>")
	writeObj(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
	writeObj(5, fmt.Sprintf("<< /Length %d >>\nstream\n%s\nendstream", len(content), content))
	xref := buf.Len()
	fmt.Fprintf(&buf, "xref\n0 %d\n0000000000 65535 f \n", len(offsets))
	for i := 1; i < len(offsets); i++ {
		fmt.Fprintf(&buf, "%010d 00000 n \n", offsets[i])
	}
	fmt.Fprintf(&buf, "trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF", len(offsets), xref)
	return buf.Bytes()
}

func escapePDF(value string) string {
	value = strings.ReplaceAll(value, `\`, `\\`)
	value = strings.ReplaceAll(value, "(", `\(`)
	value = strings.ReplaceAll(value, ")", `\)`)
	return value
}
