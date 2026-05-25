package auth

import (
	"crypto/rand"
	"encoding/hex"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
	"github.com/sme-health-score/backend/internal/config"
	"github.com/sme-health-score/backend/internal/middleware"
	"golang.org/x/crypto/bcrypt"
)

type Handler struct {
	DB    *pgxpool.Pool
	Redis *redis.Client
	Cfg   config.Config
}

func RegisterRoutes(router *gin.RouterGroup, h Handler) {
	router.POST("/register", h.Register)
	router.POST("/login", h.Login)
	router.POST("/logout", middleware.Auth(h.Cfg, h.Redis), h.Logout)
	router.POST("/refresh", h.Refresh)
	router.POST("/forgot-password", h.ForgotPassword)
	router.POST("/reset-password", h.ResetPassword)
	router.GET("/me", middleware.Auth(h.Cfg, h.Redis), h.Me)
}

type authRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=8"`
}

type registerRequest struct {
	Email       string `json:"email" binding:"required,email"`
	Password    string `json:"password" binding:"required,min=8"`
	FullName    string `json:"full_name" binding:"required"`
	Role        string `json:"role" binding:"required,oneof=sme lender admin"`
	CompanyName string `json:"company_name"`
}

type refreshRequest struct {
	RefreshToken string `json:"refresh_token" binding:"required"`
}

type userDTO struct {
	ID            string    `json:"id"`
	Email         string    `json:"email"`
	FullName      string    `json:"full_name"`
	Role          string    `json:"role"`
	EmailVerified bool      `json:"email_verified"`
	CreatedAt     time.Time `json:"created_at"`
}

func (h Handler) Register(c *gin.Context) {
	var req registerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		middleware.ServerError(c, "could not hash password")
		return
	}
	tx, err := h.DB.Begin(c.Request.Context())
	if err != nil {
		middleware.ServerError(c, "could not start registration")
		return
	}
	defer tx.Rollback(c.Request.Context())

	var user userDTO
	err = tx.QueryRow(c.Request.Context(), `
		INSERT INTO users (email, password_hash, full_name, role, email_verified)
		VALUES ($1, $2, $3, $4, true)
		RETURNING id, email, full_name, role, email_verified, created_at
	`, req.Email, string(hash), req.FullName, req.Role).Scan(
		&user.ID, &user.Email, &user.FullName, &user.Role, &user.EmailVerified, &user.CreatedAt,
	)
	if err != nil {
		middleware.BadRequest(c, "email already exists or invalid payload")
		return
	}
	if req.Role == "sme" && req.CompanyName != "" {
		var companyID string
		err = tx.QueryRow(c.Request.Context(), `
			INSERT INTO companies (owner_id, name, legal_name, industry, size, estimated_revenue)
			VALUES ($1, $2, $2, 'General Services', 'SME', 0)
			RETURNING id
		`, user.ID, req.CompanyName).Scan(&companyID)
		if err != nil {
			middleware.ServerError(c, "could not create company")
			return
		}
		_, err = tx.Exec(c.Request.Context(), `
			INSERT INTO company_members (company_id, user_id, role) VALUES ($1, $2, 'owner')
		`, companyID, user.ID)
		if err != nil {
			middleware.ServerError(c, "could not create membership")
			return
		}
	}
	if err := tx.Commit(c.Request.Context()); err != nil {
		middleware.ServerError(c, "could not finish registration")
		return
	}
	tokens, err := h.issueTokens(c, user.ID, user.Email, user.Role)
	if err != nil {
		middleware.ServerError(c, "could not issue tokens")
		return
	}
	middleware.Created(c, gin.H{"user": user, "tokens": tokens})
}

func (h Handler) Login(c *gin.Context) {
	var req authRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	var user userDTO
	var passwordHash string
	err := h.DB.QueryRow(c.Request.Context(), `
		SELECT id, email, full_name, role, email_verified, created_at, password_hash
		FROM users WHERE lower(email) = lower($1)
	`, req.Email).Scan(&user.ID, &user.Email, &user.FullName, &user.Role, &user.EmailVerified, &user.CreatedAt, &passwordHash)
	if err != nil {
		middleware.Unauthorized(c, "invalid credentials")
		return
	}
	if err := bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(req.Password)); err != nil {
		middleware.Unauthorized(c, "invalid credentials")
		return
	}
	tokens, err := h.issueTokens(c, user.ID, user.Email, user.Role)
	if err != nil {
		middleware.ServerError(c, "could not issue tokens")
		return
	}
	middleware.OK(c, gin.H{"user": user, "tokens": tokens})
}

func (h Handler) Logout(c *gin.Context) {
	var req refreshRequest
	_ = c.ShouldBindJSON(&req)
	if req.RefreshToken != "" {
		_, _ = h.DB.Exec(c.Request.Context(), `
			UPDATE refresh_tokens SET revoked_at = now()
			WHERE token_hash = $1 AND revoked_at IS NULL
		`, middleware.HashToken(req.RefreshToken))
	}
	user := middleware.CurrentUser(c)
	if h.Redis != nil && user.JTI != "" {
		_ = h.Redis.Set(c.Request.Context(), "jwt:blacklist:"+user.JTI, "1", h.Cfg.AccessTTL).Err()
	}
	middleware.OK(c, gin.H{"message": "logged out"})
}

func (h Handler) Refresh(c *gin.Context) {
	var req refreshRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	claims, err := parseRefresh(req.RefreshToken, h.Cfg.JWTRefreshSecret)
	if err != nil {
		middleware.Unauthorized(c, "invalid refresh token")
		return
	}
	tokenHash := middleware.HashToken(req.RefreshToken)
	var user userDTO
	var revokedAt *time.Time
	var expiresAt time.Time
	err = h.DB.QueryRow(c.Request.Context(), `
		SELECT u.id, u.email, u.full_name, u.role, u.email_verified, u.created_at, rt.revoked_at, rt.expires_at
		FROM refresh_tokens rt
		JOIN users u ON u.id = rt.user_id
		WHERE rt.token_hash = $1 AND rt.user_id = $2
	`, tokenHash, claims.Subject).Scan(
		&user.ID, &user.Email, &user.FullName, &user.Role, &user.EmailVerified, &user.CreatedAt, &revokedAt, &expiresAt,
	)
	if err != nil || revokedAt != nil || time.Now().After(expiresAt) {
		middleware.Unauthorized(c, "refresh token revoked or expired")
		return
	}
	_, _ = h.DB.Exec(c.Request.Context(), `UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1`, tokenHash)
	tokens, err := h.issueTokens(c, user.ID, user.Email, user.Role)
	if err != nil {
		middleware.ServerError(c, "could not rotate refresh token")
		return
	}
	middleware.OK(c, gin.H{"user": user, "tokens": tokens})
}

func (h Handler) ForgotPassword(c *gin.Context) {
	var payload struct {
		Email string `json:"email" binding:"required,email"`
	}
	if err := c.ShouldBindJSON(&payload); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	code := randomHex(24)
	_, _ = h.DB.Exec(c.Request.Context(), `
		UPDATE users SET reset_token_hash = $1, reset_token_expires_at = now() + interval '30 minutes'
		WHERE lower(email) = lower($2)
	`, middleware.HashToken(code), payload.Email)
	middleware.OK(c, gin.H{"message": "reset link generated", "demo_reset_token": code})
}

func (h Handler) ResetPassword(c *gin.Context) {
	var payload struct {
		Token       string `json:"token" binding:"required"`
		NewPassword string `json:"new_password" binding:"required,min=8"`
	}
	if err := c.ShouldBindJSON(&payload); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(payload.NewPassword), bcrypt.DefaultCost)
	if err != nil {
		middleware.ServerError(c, "could not hash password")
		return
	}
	tag, err := h.DB.Exec(c.Request.Context(), `
		UPDATE users
		SET password_hash = $1, reset_token_hash = NULL, reset_token_expires_at = NULL
		WHERE reset_token_hash = $2 AND reset_token_expires_at > now()
	`, string(hash), middleware.HashToken(payload.Token))
	if err != nil || tag.RowsAffected() == 0 {
		middleware.BadRequest(c, "invalid or expired reset token")
		return
	}
	middleware.OK(c, gin.H{"message": "password reset"})
}

func (h Handler) Me(c *gin.Context) {
	ctxUser := middleware.CurrentUser(c)
	var user userDTO
	err := h.DB.QueryRow(c.Request.Context(), `
		SELECT id, email, full_name, role, email_verified, created_at
		FROM users WHERE id = $1
	`, ctxUser.ID).Scan(&user.ID, &user.Email, &user.FullName, &user.Role, &user.EmailVerified, &user.CreatedAt)
	if err != nil {
		middleware.NotFound(c, "user not found")
		return
	}
	middleware.OK(c, gin.H{"user": user})
}

type tokenPair struct {
	AccessToken  string    `json:"access_token"`
	RefreshToken string    `json:"refresh_token"`
	TokenType    string    `json:"token_type"`
	ExpiresAt    time.Time `json:"expires_at"`
}

func (h Handler) issueTokens(c *gin.Context, userID, email, role string) (tokenPair, error) {
	now := time.Now()
	accessExpires := now.Add(h.Cfg.AccessTTL)
	accessClaims := jwt.MapClaims{
		"sub":   userID,
		"email": email,
		"role":  role,
		"jti":   uuid.NewString(),
		"iat":   now.Unix(),
		"exp":   accessExpires.Unix(),
	}
	access, err := jwt.NewWithClaims(jwt.SigningMethodHS256, accessClaims).SignedString([]byte(h.Cfg.JWTAccessSecret))
	if err != nil {
		return tokenPair{}, err
	}
	refreshExpires := now.Add(h.Cfg.RefreshTTL)
	refreshClaims := jwt.RegisteredClaims{
		Subject:   userID,
		ID:        uuid.NewString(),
		IssuedAt:  jwt.NewNumericDate(now),
		ExpiresAt: jwt.NewNumericDate(refreshExpires),
	}
	refresh, err := jwt.NewWithClaims(jwt.SigningMethodHS256, refreshClaims).SignedString([]byte(h.Cfg.JWTRefreshSecret))
	if err != nil {
		return tokenPair{}, err
	}
	_, err = h.DB.Exec(c.Request.Context(), `
		INSERT INTO refresh_tokens (user_id, token_hash, expires_at, user_agent, ip_address)
		VALUES ($1, $2, $3, $4, $5)
	`, userID, middleware.HashToken(refresh), refreshExpires, c.Request.UserAgent(), c.ClientIP())
	if err != nil {
		return tokenPair{}, err
	}
	return tokenPair{AccessToken: access, RefreshToken: refresh, TokenType: "Bearer", ExpiresAt: accessExpires}, nil
}

func parseRefresh(tokenString, secret string) (*jwt.RegisteredClaims, error) {
	claims := &jwt.RegisteredClaims{}
	token, err := jwt.ParseWithClaims(tokenString, claims, func(token *jwt.Token) (any, error) {
		return []byte(secret), nil
	}, jwt.WithValidMethods([]string{jwt.SigningMethodHS256.Alg()}))
	if err != nil || !token.Valid {
		return nil, pgx.ErrNoRows
	}
	return claims, nil
}

func randomHex(size int) string {
	bytes := make([]byte, size)
	if _, err := rand.Read(bytes); err != nil {
		return uuid.NewString()
	}
	return hex.EncodeToString(bytes)
}

func AuthenticatedClientError(c *gin.Context, err error) {
	if err == nil {
		return
	}
	c.JSON(http.StatusUnauthorized, middleware.ErrorResponse{Error: err.Error()})
}
