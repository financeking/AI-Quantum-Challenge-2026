package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/sme-health-score/backend/internal/admin"
	"github.com/sme-health-score/backend/internal/apikeys"
	"github.com/sme-health-score/backend/internal/auth"
	"github.com/sme-health-score/backend/internal/cashflow"
	"github.com/sme-health-score/backend/internal/companies"
	"github.com/sme-health-score/backend/internal/config"
	"github.com/sme-health-score/backend/internal/database"
	"github.com/sme-health-score/backend/internal/lender"
	"github.com/sme-health-score/backend/internal/middleware"
	"github.com/sme-health-score/backend/internal/notifications"
	"github.com/sme-health-score/backend/internal/reports"
	"github.com/sme-health-score/backend/internal/scoring"
	"github.com/sme-health-score/backend/internal/transactions"
)

func main() {
	cfg := config.Load()
	if cfg.AppEnv == "production" {
		gin.SetMode(gin.ReleaseMode)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	store, err := database.Connect(ctx, cfg)
	if err != nil {
		log.Fatalf("database connection failed: %v", err)
	}
	defer store.Close()

	router := gin.New()
	router.Use(gin.Recovery(), gin.Logger())
	router.Use(cors.New(cors.Config{
		AllowOrigins:     cfg.CORSOrigins,
		AllowMethods:     []string{"GET", "POST", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Authorization", "Content-Type", "X-API-Key"},
		ExposeHeaders:    []string{"Content-Disposition"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	router.GET("/healthz", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok", "service": "sme-health-api"})
	})
	router.GET("/docs/openapi.yaml", func(c *gin.Context) {
		c.File("docs/openapi.yaml")
	})
	router.GET("/docs", func(c *gin.Context) {
		c.Header("Content-Type", "text/html")
		c.String(http.StatusOK, swaggerHTML)
	})

	auth.RegisterRoutes(router.Group("/api/v1/auth"), auth.Handler{DB: store.DB, Redis: store.Redis, Cfg: cfg})

	api := router.Group("/api/v1")
	api.Use(middleware.Auth(cfg, store.Redis), middleware.RateLimit(store.Redis, 180, time.Minute))

	companies.RegisterRoutes(api, companies.Handler{DB: store.DB, Cfg: cfg})
	company := api.Group("/companies/:id", middleware.RequireCompanyAccess(store.DB))
	transactions.RegisterRoutes(company, transactions.Handler{DB: store.DB, Cfg: cfg})
	scoring.RegisterRoutes(company, scoring.Handler{DB: store.DB, Redis: store.Redis, Cfg: cfg})
	cashflow.RegisterRoutes(company, cashflow.Handler{DB: store.DB, Cfg: cfg})
	reports.RegisterCompanyRoutes(company, reports.Handler{DB: store.DB, Cfg: cfg})
	reports.RegisterRoutes(api, reports.Handler{DB: store.DB, Cfg: cfg})
	lender.RegisterRoutes(api, lender.Handler{DB: store.DB, Cfg: cfg})
	admin.RegisterRoutes(api, admin.Handler{DB: store.DB, Cfg: cfg})
	notifications.RegisterRoutes(api, notifications.Handler{DB: store.DB, Cfg: cfg})
	apikeys.RegisterRoutes(api, apikeys.Handler{DB: store.DB, Cfg: cfg})

	server := &http.Server{Addr: ":" + cfg.Port, Handler: router}
	go func() {
		log.Printf("SME Health Score API listening on :%s", cfg.Port)
		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("server failed: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer shutdownCancel()
	if err := server.Shutdown(shutdownCtx); err != nil {
		log.Printf("forced shutdown: %v", err)
	}
}

const swaggerHTML = `<!doctype html>
<html>
<head>
  <title>SME Health Score API Docs</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css">
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>SwaggerUIBundle({url: '/docs/openapi.yaml', dom_id: '#swagger-ui'});</script>
</body>
</html>`
