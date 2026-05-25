package notifications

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
	api.GET("/notifications", h.List)
	api.PATCH("/notifications/:id/read", h.MarkRead)
}

func (h Handler) List(c *gin.Context) {
	user := middleware.CurrentUser(c)
	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT id, type, title, body, read_at, created_at
		FROM notifications
		WHERE user_id = $1
		ORDER BY created_at DESC
		LIMIT 50
	`, user.ID)
	if err != nil {
		middleware.ServerError(c, "could not list notifications")
		return
	}
	defer rows.Close()
	items := []gin.H{}
	for rows.Next() {
		var id, kind, title, body string
		var readAt *time.Time
		var createdAt time.Time
		if err := rows.Scan(&id, &kind, &title, &body, &readAt, &createdAt); err == nil {
			items = append(items, gin.H{"id": id, "type": kind, "title": title, "body": body, "read_at": readAt, "created_at": createdAt})
		}
	}
	middleware.OK(c, gin.H{"notifications": items})
}

func (h Handler) MarkRead(c *gin.Context) {
	user := middleware.CurrentUser(c)
	tag, err := h.DB.Exec(c.Request.Context(), `
		UPDATE notifications SET read_at = now()
		WHERE id = $1 AND user_id = $2
	`, c.Param("id"), user.ID)
	if err != nil {
		middleware.ServerError(c, "could not mark notification")
		return
	}
	if tag.RowsAffected() == 0 {
		middleware.NotFound(c, "notification not found")
		return
	}
	middleware.OK(c, gin.H{"message": "notification read"})
}
