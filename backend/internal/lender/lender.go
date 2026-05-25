package lender

import (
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

type Application struct {
	ID          string    `json:"id"`
	CompanyID   string    `json:"company_id"`
	CompanyName string    `json:"company_name"`
	Industry    string    `json:"industry"`
	LenderID    string    `json:"lender_id"`
	LoanAmount  float64   `json:"loan_amount"`
	Purpose     string    `json:"purpose"`
	Status      string    `json:"status"`
	Score       int       `json:"score"`
	RiskLevel   string    `json:"risk_level"`
	SubmittedAt time.Time `json:"submitted_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

func RegisterRoutes(api *gin.RouterGroup, h Handler) {
	group := api.Group("/lender", middleware.RequireRoles("lender", "admin"))
	group.POST("/applications", middleware.Audit(h.DB, "lender.application.create", "lender_application"), h.CreateApplication)
	group.GET("/applications", h.ListApplications)
	group.GET("/applications/:id", h.GetApplication)
	group.POST("/applications/:id/decision", middleware.Audit(h.DB, "lender.decision.create", "lender_application"), h.Decision)
	group.POST("/applications/:id/notes", middleware.Audit(h.DB, "lender.note.create", "lender_application"), h.Note)
}

func (h Handler) CreateApplication(c *gin.Context) {
	user := middleware.CurrentUser(c)
	var req struct {
		CompanyID  string  `json:"company_id" binding:"required"`
		LoanAmount float64 `json:"loan_amount" binding:"required"`
		Purpose    string  `json:"purpose" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	var id string
	err := h.DB.QueryRow(c.Request.Context(), `
		INSERT INTO lender_applications (company_id, lender_id, loan_amount, purpose, status)
		VALUES ($1, $2, $3, $4, 'review')
		RETURNING id
	`, req.CompanyID, user.ID, req.LoanAmount, req.Purpose).Scan(&id)
	if err != nil {
		middleware.ServerError(c, "could not create application")
		return
	}
	app, _ := h.find(c, id)
	middleware.Created(c, gin.H{"application": app})
}

func (h Handler) ListApplications(c *gin.Context) {
	risk := c.Query("risk_level")
	industry := c.Query("industry")
	minScore := c.DefaultQuery("min_score", "0")
	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT la.id, la.company_id, c.name, c.industry, la.lender_id, la.loan_amount, la.purpose, la.status,
		       COALESCE(hs.score, 0), COALESCE(hs.risk_level, 'Unscored'), la.submitted_at, la.updated_at
		FROM lender_applications la
		JOIN companies c ON c.id = la.company_id
		LEFT JOIN LATERAL (
			SELECT score, risk_level FROM health_scores
			WHERE company_id = c.id ORDER BY created_at DESC LIMIT 1
		) hs ON true
		WHERE ($1 = '' OR hs.risk_level = $1)
		  AND ($2 = '' OR c.industry = $2)
		  AND COALESCE(hs.score, 0) >= $3::int
		ORDER BY la.updated_at DESC
	`, risk, industry, minScore)
	if err != nil {
		middleware.ServerError(c, "could not list applications")
		return
	}
	defer rows.Close()
	apps := []Application{}
	for rows.Next() {
		var app Application
		if err := rows.Scan(&app.ID, &app.CompanyID, &app.CompanyName, &app.Industry, &app.LenderID, &app.LoanAmount, &app.Purpose, &app.Status, &app.Score, &app.RiskLevel, &app.SubmittedAt, &app.UpdatedAt); err == nil {
			apps = append(apps, app)
		}
	}
	middleware.OK(c, gin.H{"applications": apps})
}

func (h Handler) GetApplication(c *gin.Context) {
	app, err := h.find(c, c.Param("id"))
	if err != nil {
		middleware.NotFound(c, "application not found")
		return
	}
	decisions := h.decisions(c, app.ID)
	notes := h.notes(c, app.ID)
	middleware.OK(c, gin.H{"application": app, "decisions": decisions, "notes": notes})
}

func (h Handler) Decision(c *gin.Context) {
	user := middleware.CurrentUser(c)
	var req struct {
		Decision string `json:"decision" binding:"required,oneof=approve reject review"`
		Notes    string `json:"notes"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	tx, err := h.DB.Begin(c.Request.Context())
	if err != nil {
		middleware.ServerError(c, "could not save decision")
		return
	}
	defer tx.Rollback(c.Request.Context())
	_, err = tx.Exec(c.Request.Context(), `
		INSERT INTO lender_decisions (application_id, decision, notes, decided_by)
		VALUES ($1, $2, $3, $4)
	`, c.Param("id"), req.Decision, req.Notes, user.ID)
	if err != nil {
		middleware.ServerError(c, "could not save decision")
		return
	}
	_, err = tx.Exec(c.Request.Context(), `
		UPDATE lender_applications SET status = $2, updated_at = now() WHERE id = $1
	`, c.Param("id"), req.Decision)
	if err != nil {
		middleware.ServerError(c, "could not update application")
		return
	}
	if err := tx.Commit(c.Request.Context()); err != nil {
		middleware.ServerError(c, "could not commit decision")
		return
	}
	h.GetApplication(c)
}

func (h Handler) Note(c *gin.Context) {
	user := middleware.CurrentUser(c)
	var req struct {
		Note string `json:"note" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	_, err := h.DB.Exec(c.Request.Context(), `
		INSERT INTO lender_notes (application_id, author_id, note)
		VALUES ($1, $2, $3)
	`, c.Param("id"), user.ID, req.Note)
	if err != nil {
		middleware.ServerError(c, "could not save note")
		return
	}
	h.GetApplication(c)
}

func (h Handler) find(c *gin.Context, id string) (Application, error) {
	var app Application
	err := h.DB.QueryRow(c.Request.Context(), `
		SELECT la.id, la.company_id, c.name, c.industry, la.lender_id, la.loan_amount, la.purpose, la.status,
		       COALESCE(hs.score, 0), COALESCE(hs.risk_level, 'Unscored'), la.submitted_at, la.updated_at
		FROM lender_applications la
		JOIN companies c ON c.id = la.company_id
		LEFT JOIN LATERAL (
			SELECT score, risk_level FROM health_scores
			WHERE company_id = c.id ORDER BY created_at DESC LIMIT 1
		) hs ON true
		WHERE la.id = $1
	`, id).Scan(&app.ID, &app.CompanyID, &app.CompanyName, &app.Industry, &app.LenderID, &app.LoanAmount, &app.Purpose, &app.Status, &app.Score, &app.RiskLevel, &app.SubmittedAt, &app.UpdatedAt)
	return app, err
}

func (h Handler) decisions(c *gin.Context, id string) []gin.H {
	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT ld.id, ld.decision, COALESCE(ld.notes, ''), u.full_name, ld.created_at
		FROM lender_decisions ld
		JOIN users u ON u.id = ld.decided_by
		WHERE application_id = $1
		ORDER BY ld.created_at DESC
	`, id)
	if err != nil {
		return []gin.H{}
	}
	defer rows.Close()
	items := []gin.H{}
	for rows.Next() {
		var row struct {
			ID, Decision, Notes, DecidedBy string
			CreatedAt                      time.Time
		}
		if err := rows.Scan(&row.ID, &row.Decision, &row.Notes, &row.DecidedBy, &row.CreatedAt); err == nil {
			items = append(items, gin.H{"id": row.ID, "decision": row.Decision, "notes": row.Notes, "decided_by": row.DecidedBy, "created_at": row.CreatedAt})
		}
	}
	return items
}

func (h Handler) notes(c *gin.Context, id string) []gin.H {
	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT ln.id, ln.note, u.full_name, ln.created_at
		FROM lender_notes ln
		JOIN users u ON u.id = ln.author_id
		WHERE application_id = $1
		ORDER BY ln.created_at DESC
	`, id)
	if err != nil {
		return []gin.H{}
	}
	defer rows.Close()
	items := []gin.H{}
	for rows.Next() {
		var row struct {
			ID, Note, Author string
			CreatedAt        time.Time
		}
		if err := rows.Scan(&row.ID, &row.Note, &row.Author, &row.CreatedAt); err == nil {
			items = append(items, gin.H{"id": row.ID, "note": row.Note, "author": row.Author, "created_at": row.CreatedAt})
		}
	}
	return items
}
