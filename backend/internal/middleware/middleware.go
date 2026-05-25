package middleware

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
	"github.com/sme-health-score/backend/internal/config"
)

type UserContext struct {
	ID    string `json:"id"`
	Email string `json:"email"`
	Role  string `json:"role"`
	JTI   string `json:"jti"`
}

type ErrorResponse struct {
	Error string `json:"error"`
}

func CurrentUser(c *gin.Context) UserContext {
	value, _ := c.Get("user")
	user, _ := value.(UserContext)
	return user
}

func OK(c *gin.Context, data any) {
	c.JSON(http.StatusOK, data)
}

func Created(c *gin.Context, data any) {
	c.JSON(http.StatusCreated, data)
}

func BadRequest(c *gin.Context, message string) {
	c.JSON(http.StatusBadRequest, ErrorResponse{Error: message})
}

func Unauthorized(c *gin.Context, message string) {
	c.JSON(http.StatusUnauthorized, ErrorResponse{Error: message})
}

func Forbidden(c *gin.Context, message string) {
	c.JSON(http.StatusForbidden, ErrorResponse{Error: message})
}

func NotFound(c *gin.Context, message string) {
	c.JSON(http.StatusNotFound, ErrorResponse{Error: message})
}

func ServerError(c *gin.Context, message string) {
	c.JSON(http.StatusInternalServerError, ErrorResponse{Error: message})
}

func Auth(cfg config.Config, redisClient *redis.Client) gin.HandlerFunc {
	return func(c *gin.Context) {
		header := c.GetHeader("Authorization")
		if !strings.HasPrefix(header, "Bearer ") {
			Unauthorized(c, "missing bearer token")
			c.Abort()
			return
		}
		tokenString := strings.TrimPrefix(header, "Bearer ")
		token, err := jwt.Parse(tokenString, func(token *jwt.Token) (any, error) {
			return []byte(cfg.JWTAccessSecret), nil
		}, jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}))
		if err != nil || !token.Valid {
			Unauthorized(c, "invalid access token")
			c.Abort()
			return
		}
		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			Unauthorized(c, "invalid token claims")
			c.Abort()
			return
		}
		jti, _ := claims["jti"].(string)
		if redisClient != nil && jti != "" {
			if exists, _ := redisClient.Exists(c.Request.Context(), "jwt:blacklist:"+jti).Result(); exists > 0 {
				Unauthorized(c, "token revoked")
				c.Abort()
				return
			}
		}
		c.Set("user", UserContext{
			ID:    stringClaim(claims, "sub"),
			Email: stringClaim(claims, "email"),
			Role:  stringClaim(claims, "role"),
			JTI:   jti,
		})
		c.Next()
	}
}

func RequireRoles(roles ...string) gin.HandlerFunc {
	allowed := map[string]bool{}
	for _, role := range roles {
		allowed[role] = true
	}
	return func(c *gin.Context) {
		user := CurrentUser(c)
		if !allowed[user.Role] {
			Forbidden(c, "insufficient permissions")
			c.Abort()
			return
		}
		c.Next()
	}
}

func RateLimit(redisClient *redis.Client, limit int, window time.Duration) gin.HandlerFunc {
	return func(c *gin.Context) {
		if redisClient == nil {
			c.Next()
			return
		}
		key := "rl:" + c.ClientIP() + ":" + c.FullPath()
		ctx := c.Request.Context()
		count, err := redisClient.Incr(ctx, key).Result()
		if err == nil && count == 1 {
			_ = redisClient.Expire(ctx, key, window).Err()
		}
		if err == nil && count > int64(limit) {
			c.JSON(http.StatusTooManyRequests, ErrorResponse{Error: "rate limit exceeded"})
			c.Abort()
			return
		}
		c.Next()
	}
}

func RequireCompanyAccess(db *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		user := CurrentUser(c)
		if user.Role == "admin" || user.Role == "lender" {
			c.Next()
			return
		}
		companyID := c.Param("id")
		if companyID == "" {
			companyID = c.Param("companyId")
		}
		if companyID == "" {
			BadRequest(c, "company id is required")
			c.Abort()
			return
		}
		var exists bool
		err := db.QueryRow(context.Background(), `
			SELECT EXISTS (
				SELECT 1 FROM company_members
				WHERE company_id = $1 AND user_id = $2
			)
		`, companyID, user.ID).Scan(&exists)
		if err != nil || !exists {
			Forbidden(c, "company access denied")
			c.Abort()
			return
		}
		c.Next()
	}
}

func Audit(db *pgxpool.Pool, action, entityType string) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Next()
		if c.Writer.Status() >= 400 {
			return
		}
		user := CurrentUser(c)
		entityID := c.Param("id")
		if entityID == "" {
			entityID = c.Param("transactionId")
		}
		_, _ = db.Exec(c.Request.Context(), `
			INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, ip_address, user_agent)
			VALUES ($1, $2, $3, NULLIF($4, '')::uuid, $5, $6)
		`, nullable(user.ID), action, entityType, entityID, c.ClientIP(), c.Request.UserAgent())
	}
}

func HashToken(value string) string {
	sum := sha256.Sum256([]byte(value))
	return hex.EncodeToString(sum[:])
}

func stringClaim(claims jwt.MapClaims, key string) string {
	value, _ := claims[key].(string)
	return value
}

func nullable(value string) any {
	if value == "" {
		return nil
	}
	return value
}
