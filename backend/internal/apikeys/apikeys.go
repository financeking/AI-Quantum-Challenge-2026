package apikeys

import (
	"crypto/rand"
	"encoding/base64"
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

func RegisterRoutes(api *gin.RouterGroup, h Handler) {
	api.POST("/api-keys", middleware.Audit(h.DB, "api_key.create", "api_key"), h.Create)
	api.GET("/api-keys", h.List)
	api.DELETE("/api-keys/:id", middleware.Audit(h.DB, "api_key.delete", "api_key"), h.Delete)
}

func (h Handler) Create(c *gin.Context) {
	user := middleware.CurrentUser(c)
	var req struct {
		Name      string `json:"name" binding:"required"`
		CompanyID string `json:"company_id"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	raw := "smehs_" + randomKey()
	prefix := raw[:14]
	var id string
	err := h.DB.QueryRow(c.Request.Context(), `
		INSERT INTO api_keys (user_id, company_id, name, key_hash, key_prefix)
		VALUES ($1, NULLIF($2, '')::uuid, $3, $4, $5)
		RETURNING id
	`, user.ID, req.CompanyID, req.Name, middleware.HashToken(raw), prefix).Scan(&id)
	if err != nil {
		middleware.ServerError(c, "could not create api key")
		return
	}
	middleware.Created(c, gin.H{"api_key": gin.H{"id": id, "name": req.Name, "key": raw, "key_prefix": prefix}})
}

func (h Handler) List(c *gin.Context) {
	user := middleware.CurrentUser(c)
	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT id, COALESCE(company_id::text, ''), name, key_prefix, last_used_at, created_at
		FROM api_keys
		WHERE user_id = $1 AND revoked_at IS NULL
		ORDER BY created_at DESC
	`, user.ID)
	if err != nil {
		middleware.ServerError(c, "could not list api keys")
		return
	}
	defer rows.Close()
	items := []gin.H{}
	for rows.Next() {
		var id, companyID, name, prefix string
		var lastUsedAt *time.Time
		var createdAt time.Time
		if err := rows.Scan(&id, &companyID, &name, &prefix, &lastUsedAt, &createdAt); err == nil {
			items = append(items, gin.H{"id": id, "company_id": companyID, "name": name, "key_prefix": prefix, "last_used_at": lastUsedAt, "created_at": createdAt})
		}
	}
	middleware.OK(c, gin.H{"api_keys": items})
}

func (h Handler) Delete(c *gin.Context) {
	user := middleware.CurrentUser(c)
	tag, err := h.DB.Exec(c.Request.Context(), `
		UPDATE api_keys SET revoked_at = now()
		WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL
	`, c.Param("id"), user.ID)
	if err != nil {
		middleware.ServerError(c, "could not revoke api key")
		return
	}
	if tag.RowsAffected() == 0 {
		middleware.NotFound(c, "api key not found")
		return
	}
	middleware.OK(c, gin.H{"message": "api key revoked"})
}

func randomKey() string {
	bytes := make([]byte, 32)
	if _, err := rand.Read(bytes); err != nil {
		return strings.ReplaceAll(time.Now().Format(time.RFC3339Nano), ":", "")
	}
	return strings.TrimRight(base64.URLEncoding.EncodeToString(bytes), "=")
}
