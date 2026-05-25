package config

import (
	"os"
	"strconv"
	"strings"
	"time"
)

type Config struct {
	AppEnv           string
	Port             string
	DatabaseURL      string
	RedisAddr        string
	RedisPassword    string
	JWTAccessSecret  string
	JWTRefreshSecret string
	AccessTTL        time.Duration
	RefreshTTL       time.Duration
	AIServiceURL     string
	CORSOrigins      []string
}

func Load() Config {
	return Config{
		AppEnv:           get("APP_ENV", "development"),
		Port:             get("PORT", "8080"),
		DatabaseURL:      get("DATABASE_URL", "postgres://sme:sme@localhost:5432/sme_health?sslmode=disable"),
		RedisAddr:        get("REDIS_ADDR", "localhost:6379"),
		RedisPassword:    get("REDIS_PASSWORD", ""),
		JWTAccessSecret:  get("JWT_ACCESS_SECRET", "dev-access-secret-change-me"),
		JWTRefreshSecret: get("JWT_REFRESH_SECRET", "dev-refresh-secret-change-me"),
		AccessTTL:        minutes("JWT_ACCESS_TTL_MINUTES", 15),
		RefreshTTL:       hours("JWT_REFRESH_TTL_HOURS", 24*7),
		AIServiceURL:     strings.TrimRight(get("AI_SERVICE_URL", "http://localhost:8000"), "/"),
		CORSOrigins:      splitCSV(get("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000")),
	}
}

func get(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func minutes(key string, fallback int) time.Duration {
	value, err := strconv.Atoi(get(key, strconv.Itoa(fallback)))
	if err != nil {
		value = fallback
	}
	return time.Duration(value) * time.Minute
}

func hours(key string, fallback int) time.Duration {
	value, err := strconv.Atoi(get(key, strconv.Itoa(fallback)))
	if err != nil {
		value = fallback
	}
	return time.Duration(value) * time.Hour
}

func splitCSV(value string) []string {
	parts := strings.Split(value, ",")
	out := make([]string, 0, len(parts))
	for _, part := range parts {
		part = strings.TrimSpace(part)
		if part != "" {
			out = append(out, part)
		}
	}
	return out
}
