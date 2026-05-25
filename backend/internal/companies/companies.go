package companies

import (
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/sme-health-score/backend/internal/config"
	"github.com/sme-health-score/backend/internal/middleware"
)

type Handler struct {
	DB  *pgxpool.Pool
	Cfg config.Config
}

type Company struct {
	ID               string    `json:"id"`
	OwnerID          string    `json:"owner_id"`
	Name             string    `json:"name"`
	LegalName        string    `json:"legal_name"`
	Industry         string    `json:"industry"`
	Size             string    `json:"size"`
	EstimatedRevenue float64   `json:"estimated_revenue"`
	TaxID            string    `json:"tax_id"`
	Country          string    `json:"country"`
	CreatedAt        time.Time `json:"created_at"`
}

type Member struct {
	ID       string    `json:"id"`
	Email    string    `json:"email"`
	FullName string    `json:"full_name"`
	Role     string    `json:"role"`
	JoinedAt time.Time `json:"joined_at"`
}

func RegisterRoutes(api *gin.RouterGroup, h Handler) {
	api.POST("/companies", h.Create)
	api.GET("/companies", h.List)
	company := api.Group("/companies/:id", middleware.RequireCompanyAccess(h.DB))
	company.GET("", h.Get)
	company.PATCH("", middleware.Audit(h.DB, "company.update", "company"), h.Update)
	company.DELETE("", middleware.Audit(h.DB, "company.delete", "company"), h.Delete)
	company.POST("/members", middleware.Audit(h.DB, "company.member.add", "company"), h.AddMember)
	company.GET("/members", h.Members)
}

func (h Handler) Create(c *gin.Context) {
	user := middleware.CurrentUser(c)
	var req struct {
		Name             string  `json:"name" binding:"required"`
		LegalName        string  `json:"legal_name"`
		Industry         string  `json:"industry" binding:"required"`
		Size             string  `json:"size"`
		EstimatedRevenue float64 `json:"estimated_revenue"`
		TaxID            string  `json:"tax_id"`
		Country          string  `json:"country"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	if req.LegalName == "" {
		req.LegalName = req.Name
	}
	if req.Size == "" {
		req.Size = "SME"
	}
	if req.Country == "" {
		req.Country = "Vietnam"
	}
	tx, err := h.DB.Begin(c.Request.Context())
	if err != nil {
		middleware.ServerError(c, "could not create company")
		return
	}
	defer tx.Rollback(c.Request.Context())
	var company Company
	err = tx.QueryRow(c.Request.Context(), `
		INSERT INTO companies (owner_id, name, legal_name, industry, size, estimated_revenue, tax_id, country)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		RETURNING id, owner_id, name, legal_name, industry, size, estimated_revenue, COALESCE(tax_id, ''), country, created_at
	`, user.ID, req.Name, req.LegalName, req.Industry, req.Size, req.EstimatedRevenue, req.TaxID, req.Country).Scan(
		&company.ID, &company.OwnerID, &company.Name, &company.LegalName, &company.Industry, &company.Size,
		&company.EstimatedRevenue, &company.TaxID, &company.Country, &company.CreatedAt,
	)
	if err != nil {
		middleware.ServerError(c, "could not insert company")
		return
	}
	_, err = tx.Exec(c.Request.Context(), `
		INSERT INTO company_members (company_id, user_id, role) VALUES ($1, $2, 'owner')
	`, company.ID, user.ID)
	if err != nil {
		middleware.ServerError(c, "could not create membership")
		return
	}
	if err := tx.Commit(c.Request.Context()); err != nil {
		middleware.ServerError(c, "could not commit company")
		return
	}
	middleware.Created(c, gin.H{"company": company})
}

func (h Handler) List(c *gin.Context) {
	user := middleware.CurrentUser(c)
	query := `
		SELECT c.id, c.owner_id, c.name, c.legal_name, c.industry, c.size, c.estimated_revenue,
		       COALESCE(c.tax_id, ''), c.country, c.created_at
		FROM companies c
	`
	args := []any{}
	if user.Role == "sme" {
		query += ` JOIN company_members cm ON cm.company_id = c.id WHERE cm.user_id = $1`
		args = append(args, user.ID)
	}
	query += ` ORDER BY c.created_at DESC`
	rows, err := h.DB.Query(c.Request.Context(), query, args...)
	if err != nil {
		middleware.ServerError(c, "could not list companies")
		return
	}
	defer rows.Close()
	items := []Company{}
	for rows.Next() {
		var company Company
		if err := rows.Scan(&company.ID, &company.OwnerID, &company.Name, &company.LegalName, &company.Industry, &company.Size, &company.EstimatedRevenue, &company.TaxID, &company.Country, &company.CreatedAt); err == nil {
			items = append(items, company)
		}
	}
	middleware.OK(c, gin.H{"companies": items})
}

func (h Handler) Get(c *gin.Context) {
	company, err := h.findCompany(c, c.Param("id"))
	if err != nil {
		middleware.NotFound(c, "company not found")
		return
	}
	middleware.OK(c, gin.H{"company": company})
}

func (h Handler) Update(c *gin.Context) {
	var req struct {
		Name             *string  `json:"name"`
		LegalName        *string  `json:"legal_name"`
		Industry         *string  `json:"industry"`
		Size             *string  `json:"size"`
		EstimatedRevenue *float64 `json:"estimated_revenue"`
		TaxID            *string  `json:"tax_id"`
		Country          *string  `json:"country"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	var company Company
	err := h.DB.QueryRow(c.Request.Context(), `
		UPDATE companies SET
			name = COALESCE($2, name),
			legal_name = COALESCE($3, legal_name),
			industry = COALESCE($4, industry),
			size = COALESCE($5, size),
			estimated_revenue = COALESCE($6, estimated_revenue),
			tax_id = COALESCE($7, tax_id),
			country = COALESCE($8, country),
			updated_at = now()
		WHERE id = $1
		RETURNING id, owner_id, name, legal_name, industry, size, estimated_revenue, COALESCE(tax_id, ''), country, created_at
	`, c.Param("id"), req.Name, req.LegalName, req.Industry, req.Size, req.EstimatedRevenue, req.TaxID, req.Country).Scan(
		&company.ID, &company.OwnerID, &company.Name, &company.LegalName, &company.Industry, &company.Size,
		&company.EstimatedRevenue, &company.TaxID, &company.Country, &company.CreatedAt,
	)
	if err != nil {
		middleware.NotFound(c, "company not found")
		return
	}
	middleware.OK(c, gin.H{"company": company})
}

func (h Handler) Delete(c *gin.Context) {
	_, err := h.DB.Exec(c.Request.Context(), `DELETE FROM companies WHERE id = $1`, c.Param("id"))
	if err != nil {
		middleware.ServerError(c, "could not delete company")
		return
	}
	middleware.OK(c, gin.H{"message": "company deleted"})
}

func (h Handler) AddMember(c *gin.Context) {
	var req struct {
		Email string `json:"email" binding:"required,email"`
		Role  string `json:"role" binding:"required,oneof=owner admin analyst viewer"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	var userID string
	err := h.DB.QueryRow(c.Request.Context(), `SELECT id FROM users WHERE lower(email) = lower($1)`, req.Email).Scan(&userID)
	if err != nil {
		middleware.NotFound(c, "user not found")
		return
	}
	_, err = h.DB.Exec(c.Request.Context(), `
		INSERT INTO company_members (company_id, user_id, role)
		VALUES ($1, $2, $3)
		ON CONFLICT (company_id, user_id) DO UPDATE SET role = EXCLUDED.role
	`, c.Param("id"), userID, req.Role)
	if err != nil {
		middleware.ServerError(c, "could not add member")
		return
	}
	h.Members(c)
}

func (h Handler) Members(c *gin.Context) {
	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT u.id, u.email, u.full_name, cm.role, cm.created_at
		FROM company_members cm
		JOIN users u ON u.id = cm.user_id
		WHERE cm.company_id = $1
		ORDER BY cm.created_at ASC
	`, c.Param("id"))
	if err != nil {
		middleware.ServerError(c, "could not list members")
		return
	}
	defer rows.Close()
	members := []Member{}
	for rows.Next() {
		var member Member
		if err := rows.Scan(&member.ID, &member.Email, &member.FullName, &member.Role, &member.JoinedAt); err == nil {
			members = append(members, member)
		}
	}
	middleware.OK(c, gin.H{"members": members})
}

func (h Handler) findCompany(c *gin.Context, id string) (Company, error) {
	var company Company
	err := h.DB.QueryRow(c.Request.Context(), `
		SELECT id, owner_id, name, legal_name, industry, size, estimated_revenue, COALESCE(tax_id, ''), country, created_at
		FROM companies WHERE id = $1
	`, id).Scan(&company.ID, &company.OwnerID, &company.Name, &company.LegalName, &company.Industry, &company.Size, &company.EstimatedRevenue, &company.TaxID, &company.Country, &company.CreatedAt)
	if err == pgx.ErrNoRows {
		return Company{}, err
	}
	return company, err
}
