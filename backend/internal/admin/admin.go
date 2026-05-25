package admin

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

func RegisterRoutes(api *gin.RouterGroup, h Handler) {
	group := api.Group("/admin", middleware.RequireRoles("admin"))
	group.GET("/users", h.Users)
	group.GET("/companies", h.Companies)
	group.GET("/audit-logs", h.AuditLogs)
	group.GET("/system-metrics", h.SystemMetrics)
	group.PATCH("/scoring-config", middleware.Audit(h.DB, "admin.scoring_config.update", "scoring_config"), h.UpdateScoringConfig)
}

func (h Handler) Users(c *gin.Context) {
	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT id, email, full_name, role, email_verified, created_at
		FROM users ORDER BY created_at DESC
	`)
	if err != nil {
		middleware.ServerError(c, "could not list users")
		return
	}
	defer rows.Close()
	items := []gin.H{}
	for rows.Next() {
		var id, email, name, role string
		var verified bool
		var createdAt time.Time
		if err := rows.Scan(&id, &email, &name, &role, &verified, &createdAt); err == nil {
			items = append(items, gin.H{"id": id, "email": email, "full_name": name, "role": role, "email_verified": verified, "created_at": createdAt})
		}
	}
	middleware.OK(c, gin.H{"users": items})
}

func (h Handler) Companies(c *gin.Context) {
	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT c.id, c.name, c.industry, c.size, c.estimated_revenue, u.full_name, c.created_at
		FROM companies c
		JOIN users u ON u.id = c.owner_id
		ORDER BY c.created_at DESC
	`)
	if err != nil {
		middleware.ServerError(c, "could not list companies")
		return
	}
	defer rows.Close()
	items := []gin.H{}
	for rows.Next() {
		var id, name, industry, size, owner string
		var revenue float64
		var createdAt time.Time
		if err := rows.Scan(&id, &name, &industry, &size, &revenue, &owner, &createdAt); err == nil {
			items = append(items, gin.H{"id": id, "name": name, "industry": industry, "size": size, "estimated_revenue": revenue, "owner": owner, "created_at": createdAt})
		}
	}
	middleware.OK(c, gin.H{"companies": items})
}

func (h Handler) AuditLogs(c *gin.Context) {
	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT al.id, COALESCE(u.email, 'system'), al.action, al.entity_type, al.entity_id::text,
		       al.ip_address, al.user_agent, al.created_at
		FROM audit_logs al
		LEFT JOIN users u ON u.id = al.actor_id
		ORDER BY al.created_at DESC
		LIMIT 200
	`)
	if err != nil {
		middleware.ServerError(c, "could not list audit logs")
		return
	}
	defer rows.Close()
	items := []gin.H{}
	for rows.Next() {
		var id, actor, action, entityType, entityID, ip, ua string
		var createdAt time.Time
		if err := rows.Scan(&id, &actor, &action, &entityType, &entityID, &ip, &ua, &createdAt); err == nil {
			items = append(items, gin.H{"id": id, "actor": actor, "action": action, "entity_type": entityType, "entity_id": entityID, "ip_address": ip, "user_agent": ua, "created_at": createdAt})
		}
	}
	middleware.OK(c, gin.H{"audit_logs": items})
}

func (h Handler) SystemMetrics(c *gin.Context) {
	var users, companies, txs, applications, reports int
	_ = h.DB.QueryRow(c.Request.Context(), `SELECT count(*) FROM users`).Scan(&users)
	_ = h.DB.QueryRow(c.Request.Context(), `SELECT count(*) FROM companies`).Scan(&companies)
	_ = h.DB.QueryRow(c.Request.Context(), `SELECT count(*) FROM transactions`).Scan(&txs)
	_ = h.DB.QueryRow(c.Request.Context(), `SELECT count(*) FROM lender_applications`).Scan(&applications)
	_ = h.DB.QueryRow(c.Request.Context(), `SELECT count(*) FROM credit_reports`).Scan(&reports)
	middleware.OK(c, gin.H{
		"metrics": gin.H{
			"users":               users,
			"companies":           companies,
			"transactions":        txs,
			"lender_applications": applications,
			"reports":             reports,
			"api_uptime":          "99.98%",
			"queue_depth":         0,
			"ai_service":          "mock-ready",
		},
	})
}

func (h Handler) UpdateScoringConfig(c *gin.Context) {
	var req struct {
		RevenueStability      float64 `json:"revenue_stability"`
		CashflowStrength      float64 `json:"cashflow_strength"`
		DebtBurden            float64 `json:"debt_burden"`
		PaymentDiscipline     float64 `json:"payment_discipline"`
		GrowthQuality         float64 `json:"growth_quality"`
		CustomerConcentration float64 `json:"customer_concentration"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	weights := map[string]float64{
		"revenue_stability":      req.RevenueStability,
		"cashflow_strength":      req.CashflowStrength,
		"debt_burden":            req.DebtBurden,
		"payment_discipline":     req.PaymentDiscipline,
		"growth_quality":         req.GrowthQuality,
		"customer_concentration": req.CustomerConcentration,
	}
	for key, weight := range weights {
		if weight == 0 {
			continue
		}
		_, _ = h.DB.Exec(c.Request.Context(), `
			INSERT INTO scoring_configs (component_key, weight, active)
			VALUES ($1, $2, true)
			ON CONFLICT (component_key) DO UPDATE SET weight = EXCLUDED.weight, updated_at = now()
		`, key, weight)
	}
	middleware.OK(c, gin.H{"message": "scoring config updated", "weights": weights})
}
