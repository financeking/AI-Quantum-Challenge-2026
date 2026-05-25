package transactions

import (
	"encoding/csv"
	"io"
	"strconv"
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

type Transaction struct {
	ID           string    `json:"id"`
	CompanyID    string    `json:"company_id"`
	PostedAt     time.Time `json:"posted_at"`
	Description  string    `json:"description"`
	Counterparty string    `json:"counterparty"`
	Amount       float64   `json:"amount"`
	Direction    string    `json:"direction"`
	Category     string    `json:"category"`
	AICategory   string    `json:"ai_category"`
	Confidence   float64   `json:"confidence"`
	Source       string    `json:"source"`
	Status       string    `json:"status"`
	CreatedAt    time.Time `json:"created_at"`
}

type Upload struct {
	ID             string    `json:"id"`
	CompanyID      string    `json:"company_id"`
	FileName       string    `json:"file_name"`
	FileType       string    `json:"file_type"`
	FileSize       int64     `json:"file_size"`
	Status         string    `json:"status"`
	ParsedRows     int       `json:"parsed_rows"`
	ValidationJSON string    `json:"validation_errors"`
	CreatedAt      time.Time `json:"created_at"`
}

func RegisterRoutes(company *gin.RouterGroup, h Handler) {
	company.POST("/uploads", middleware.Audit(h.DB, "upload.create", "upload"), h.CreateUpload)
	company.GET("/uploads", h.ListUploads)
	company.POST("/transactions", middleware.Audit(h.DB, "transaction.create", "transaction"), h.Create)
	company.GET("/transactions", h.List)
	company.GET("/transactions/:transactionId", h.Get)
	company.PATCH("/transactions/:transactionId", middleware.Audit(h.DB, "transaction.update", "transaction"), h.Update)
	company.DELETE("/transactions/:transactionId", middleware.Audit(h.DB, "transaction.delete", "transaction"), h.Delete)
	company.POST("/transactions/import-csv", middleware.Audit(h.DB, "transaction.import", "transaction"), h.ImportCSV)
}

func (h Handler) CreateUpload(c *gin.Context) {
	var req struct {
		FileName         string   `json:"file_name" binding:"required"`
		FileType         string   `json:"file_type" binding:"required"`
		FileSize         int64    `json:"file_size"`
		ParsedRows       int      `json:"parsed_rows"`
		ValidationErrors []string `json:"validation_errors"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	var upload Upload
	err := h.DB.QueryRow(c.Request.Context(), `
		INSERT INTO uploads (company_id, file_name, file_type, file_size, status, parsed_rows, validation_errors)
		VALUES ($1, $2, $3, $4, 'parsed', $5, to_jsonb($6::text[]))
		RETURNING id, company_id, file_name, file_type, file_size, status, parsed_rows, validation_errors::text, created_at
	`, c.Param("id"), req.FileName, req.FileType, req.FileSize, req.ParsedRows, req.ValidationErrors).Scan(
		&upload.ID, &upload.CompanyID, &upload.FileName, &upload.FileType, &upload.FileSize, &upload.Status, &upload.ParsedRows, &upload.ValidationJSON, &upload.CreatedAt,
	)
	if err != nil {
		middleware.ServerError(c, "could not create upload")
		return
	}
	middleware.Created(c, gin.H{"upload": upload})
}

func (h Handler) ListUploads(c *gin.Context) {
	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT id, company_id, file_name, file_type, file_size, status, parsed_rows, validation_errors::text, created_at
		FROM uploads WHERE company_id = $1 ORDER BY created_at DESC
	`, c.Param("id"))
	if err != nil {
		middleware.ServerError(c, "could not list uploads")
		return
	}
	defer rows.Close()
	uploads := []Upload{}
	for rows.Next() {
		var upload Upload
		if err := rows.Scan(&upload.ID, &upload.CompanyID, &upload.FileName, &upload.FileType, &upload.FileSize, &upload.Status, &upload.ParsedRows, &upload.ValidationJSON, &upload.CreatedAt); err == nil {
			uploads = append(uploads, upload)
		}
	}
	middleware.OK(c, gin.H{"uploads": uploads})
}

func (h Handler) Create(c *gin.Context) {
	var req struct {
		PostedAt     string  `json:"posted_at" binding:"required"`
		Description  string  `json:"description" binding:"required"`
		Counterparty string  `json:"counterparty"`
		Amount       float64 `json:"amount" binding:"required"`
		Direction    string  `json:"direction" binding:"required,oneof=inflow outflow"`
		Category     string  `json:"category" binding:"required"`
		AICategory   string  `json:"ai_category"`
		Confidence   float64 `json:"confidence"`
		Source       string  `json:"source"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	postedAt, err := time.Parse("2006-01-02", req.PostedAt)
	if err != nil {
		middleware.BadRequest(c, "posted_at must be YYYY-MM-DD")
		return
	}
	if req.Source == "" {
		req.Source = "manual"
	}
	if req.AICategory == "" {
		req.AICategory = suggestCategory(req.Description, req.Category)
	}
	if req.Confidence == 0 {
		req.Confidence = 0.82
	}
	tx, err := h.insert(c, c.Param("id"), postedAt, req.Description, req.Counterparty, req.Amount, req.Direction, req.Category, req.AICategory, req.Confidence, req.Source)
	if err != nil {
		middleware.ServerError(c, "could not create transaction")
		return
	}
	middleware.Created(c, gin.H{"transaction": tx})
}

func (h Handler) List(c *gin.Context) {
	page := queryInt(c, "page", 1)
	limit := queryInt(c, "limit", 20)
	if limit > 100 {
		limit = 100
	}
	offset := (page - 1) * limit
	search := "%" + c.Query("search") + "%"
	category := c.Query("category")
	direction := c.Query("direction")

	rows, err := h.DB.Query(c.Request.Context(), `
		SELECT id, company_id, posted_at, description, COALESCE(counterparty, ''), amount, direction,
		       category, COALESCE(ai_category, ''), confidence, source, status, created_at,
		       count(*) OVER() AS total
		FROM transactions
		WHERE company_id = $1
		  AND ($2 = '%%' OR description ILIKE $2 OR COALESCE(counterparty, '') ILIKE $2)
		  AND ($3 = '' OR category = $3)
		  AND ($4 = '' OR direction = $4)
		ORDER BY posted_at DESC, created_at DESC
		LIMIT $5 OFFSET $6
	`, c.Param("id"), search, category, direction, limit, offset)
	if err != nil {
		middleware.ServerError(c, "could not list transactions")
		return
	}
	defer rows.Close()
	items := []Transaction{}
	total := 0
	for rows.Next() {
		var tx Transaction
		if err := rows.Scan(&tx.ID, &tx.CompanyID, &tx.PostedAt, &tx.Description, &tx.Counterparty, &tx.Amount, &tx.Direction, &tx.Category, &tx.AICategory, &tx.Confidence, &tx.Source, &tx.Status, &tx.CreatedAt, &total); err == nil {
			items = append(items, tx)
		}
	}
	middleware.OK(c, gin.H{"transactions": items, "page": page, "limit": limit, "total": total})
}

func (h Handler) Get(c *gin.Context) {
	tx, err := h.find(c, c.Param("id"), c.Param("transactionId"))
	if err != nil {
		middleware.NotFound(c, "transaction not found")
		return
	}
	middleware.OK(c, gin.H{"transaction": tx})
}

func (h Handler) Update(c *gin.Context) {
	var req struct {
		Description  *string  `json:"description"`
		Counterparty *string  `json:"counterparty"`
		Amount       *float64 `json:"amount"`
		Direction    *string  `json:"direction"`
		Category     *string  `json:"category"`
		AICategory   *string  `json:"ai_category"`
		Status       *string  `json:"status"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		middleware.BadRequest(c, err.Error())
		return
	}
	var tx Transaction
	err := h.DB.QueryRow(c.Request.Context(), `
		UPDATE transactions SET
			description = COALESCE($3, description),
			counterparty = COALESCE($4, counterparty),
			amount = COALESCE($5, amount),
			direction = COALESCE($6, direction),
			category = COALESCE($7, category),
			ai_category = COALESCE($8, ai_category),
			status = COALESCE($9, status),
			updated_at = now()
		WHERE company_id = $1 AND id = $2
		RETURNING id, company_id, posted_at, description, COALESCE(counterparty, ''), amount, direction, category,
		          COALESCE(ai_category, ''), confidence, source, status, created_at
	`, c.Param("id"), c.Param("transactionId"), req.Description, req.Counterparty, req.Amount, req.Direction, req.Category, req.AICategory, req.Status).Scan(
		&tx.ID, &tx.CompanyID, &tx.PostedAt, &tx.Description, &tx.Counterparty, &tx.Amount, &tx.Direction, &tx.Category, &tx.AICategory, &tx.Confidence, &tx.Source, &tx.Status, &tx.CreatedAt,
	)
	if err != nil {
		middleware.NotFound(c, "transaction not found")
		return
	}
	middleware.OK(c, gin.H{"transaction": tx})
}

func (h Handler) Delete(c *gin.Context) {
	tag, err := h.DB.Exec(c.Request.Context(), `DELETE FROM transactions WHERE company_id = $1 AND id = $2`, c.Param("id"), c.Param("transactionId"))
	if err != nil {
		middleware.ServerError(c, "could not delete transaction")
		return
	}
	if tag.RowsAffected() == 0 {
		middleware.NotFound(c, "transaction not found")
		return
	}
	middleware.OK(c, gin.H{"message": "transaction deleted"})
}

func (h Handler) ImportCSV(c *gin.Context) {
	file, _, err := c.Request.FormFile("file")
	if err != nil {
		middleware.BadRequest(c, "multipart file field 'file' is required")
		return
	}
	defer file.Close()

	reader := csv.NewReader(file)
	reader.TrimLeadingSpace = true
	header, err := reader.Read()
	if err != nil {
		middleware.BadRequest(c, "csv header required")
		return
	}
	index := map[string]int{}
	for i, key := range header {
		index[key] = i
	}
	imported := []Transaction{}
	errors := []string{}
	for line := 2; ; line++ {
		record, err := reader.Read()
		if err == io.EOF {
			break
		}
		if err != nil {
			errors = append(errors, "line "+strconv.Itoa(line)+": invalid csv row")
			continue
		}
		postedAt, err := time.Parse("2006-01-02", field(record, index, "posted_at"))
		if err != nil {
			errors = append(errors, "line "+strconv.Itoa(line)+": invalid posted_at")
			continue
		}
		amount, err := strconv.ParseFloat(field(record, index, "amount"), 64)
		if err != nil {
			errors = append(errors, "line "+strconv.Itoa(line)+": invalid amount")
			continue
		}
		category := field(record, index, "category")
		description := field(record, index, "description")
		tx, err := h.insert(c, c.Param("id"), postedAt, description, field(record, index, "counterparty"), amount, field(record, index, "direction"), category, suggestCategory(description, category), 0.84, "csv")
		if err != nil {
			errors = append(errors, "line "+strconv.Itoa(line)+": could not import")
			continue
		}
		imported = append(imported, tx)
	}
	middleware.Created(c, gin.H{"imported": imported, "errors": errors})
}

func (h Handler) insert(c *gin.Context, companyID string, postedAt time.Time, description, counterparty string, amount float64, direction, category, aiCategory string, confidence float64, source string) (Transaction, error) {
	var tx Transaction
	err := h.DB.QueryRow(c.Request.Context(), `
		INSERT INTO transactions (company_id, posted_at, description, counterparty, amount, direction, category, ai_category, confidence, source)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
		RETURNING id, company_id, posted_at, description, COALESCE(counterparty, ''), amount, direction, category,
		          COALESCE(ai_category, ''), confidence, source, status, created_at
	`, companyID, postedAt, description, counterparty, amount, direction, category, aiCategory, confidence, source).Scan(
		&tx.ID, &tx.CompanyID, &tx.PostedAt, &tx.Description, &tx.Counterparty, &tx.Amount, &tx.Direction, &tx.Category, &tx.AICategory, &tx.Confidence, &tx.Source, &tx.Status, &tx.CreatedAt,
	)
	return tx, err
}

func (h Handler) find(c *gin.Context, companyID, txID string) (Transaction, error) {
	var tx Transaction
	err := h.DB.QueryRow(c.Request.Context(), `
		SELECT id, company_id, posted_at, description, COALESCE(counterparty, ''), amount, direction, category,
		       COALESCE(ai_category, ''), confidence, source, status, created_at
		FROM transactions WHERE company_id = $1 AND id = $2
	`, companyID, txID).Scan(&tx.ID, &tx.CompanyID, &tx.PostedAt, &tx.Description, &tx.Counterparty, &tx.Amount, &tx.Direction, &tx.Category, &tx.AICategory, &tx.Confidence, &tx.Source, &tx.Status, &tx.CreatedAt)
	return tx, err
}

func queryInt(c *gin.Context, key string, fallback int) int {
	value, err := strconv.Atoi(c.Query(key))
	if err != nil || value < 1 {
		return fallback
	}
	return value
}

func field(record []string, index map[string]int, key string) string {
	if i, ok := index[key]; ok && i < len(record) {
		return record[i]
	}
	return ""
}

func suggestCategory(description, fallback string) string {
	if fallback != "" {
		return fallback
	}
	text := description
	switch {
	case containsAny(text, "loan", "debt", "repayment", "interest"):
		return "debt"
	case containsAny(text, "tax", "vat", "customs"):
		return "tax"
	case containsAny(text, "salary", "payroll", "wage"):
		return "payroll"
	case containsAny(text, "invoice", "sale", "revenue", "customer"):
		return "revenue"
	case containsAny(text, "supplier", "inventory", "stock"):
		return "inventory"
	default:
		return "expense"
	}
}

func containsAny(text string, needles ...string) bool {
	for _, needle := range needles {
		if len(text) >= len(needle) {
			for i := 0; i <= len(text)-len(needle); i++ {
				if equalFold(text[i:i+len(needle)], needle) {
					return true
				}
			}
		}
	}
	return false
}

func equalFold(a, b string) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		ca, cb := a[i], b[i]
		if ca >= 'A' && ca <= 'Z' {
			ca += 32
		}
		if cb >= 'A' && cb <= 'Z' {
			cb += 32
		}
		if ca != cb {
			return false
		}
	}
	return true
}
