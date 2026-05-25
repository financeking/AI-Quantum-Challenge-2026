# SME Health Score

SME Health Score is a full-stack MVP platform for SME financial health scoring, cash flow risk forecasting, lender-ready credit reports, and bank/fintech review workflows. 

## Product, Business, and Financial Context

SME Health Score is not just a software dashboard. The product solves a much bigger problem: SMEs need capital to grow, but banks and fintech lenders often lack reliable, structured data to evaluate risk quickly, fairly, and transparently. 

### Current System Capabilities

From a software perspective, the MVP currently includes the following workflows:

* SMEs can register, create company profiles, upload data, or use demo datasets.
* The system standardizes transactions and classifies revenue, expenses, debt, taxes, payroll, inventory, receivables, and payables.
* A scoring engine calculates the SME Health Score using six categories:

  * Revenue Stability
  * Cashflow Strength
  * Debt Burden
  * Payment Discipline
  * Growth Quality
  * Customer Concentration
* Dashboards display scores, risk levels, cash runway, debt pressure, working capital stress, revenue trends, expense breakdowns, and risk timelines.
* Cashflow Forecast generates 30/60/90-day scenarios:

  * Base case
  * Revenue down 20%
  * Expenses up 15%
  * Late receivables
* Credit Readiness Reports generate lender-ready summaries.
* A Lender Portal allows banks and fintechs to review applications, leave notes, and approve/reject/review cases.
* An Admin Dashboard manages users, companies, scoring configurations, audit logs, and API usage.
* The AI service currently returns mock responses through FastAPI, but the architecture is already designed for real AI models in the future. 

From a business perspective, the system acts as a “financial health layer” between SMEs and lenders:

* SMEs use the platform to understand whether they are financially healthy enough to borrow, identify weaknesses, and improve before applying.
* Lenders use the system to reduce underwriting time, prioritize high-quality applications, detect early warning signals, and generate explainable credit decisions.
* Accounting firms, ERP providers, POS systems, marketplaces, and payment companies can use the product as an embedded finance module that converts operational data into lending readiness. 

From a financial and economic perspective, the core problem is information asymmetry:

* SMEs have real cash flow, customers, and transaction histories, but the data is fragmented across bank statements, invoices, Excel files, POS systems, ERP software, and accounting records.
* Lenders need to evaluate default probability, repayment capacity, growth quality, working capital pressure, and payment discipline, but the data is often delayed, incomplete, or unstructured.
* SME lending is rarely just about revenue. It is fundamentally about:

  * Cash conversion cycle
  * Margins
  * Debt service capacity
  * Customer concentration
  * Receivables aging
  * Inventory turnover
  * Shock resilience 

## Technology and Financial Intelligence Required

The product needs to combine four major capability layers:

### 1. Data Ingestion

* Bank statement ingestion
* Accounting software integrations
* E-invoice ingestion
* POS and payment gateway integrations
* ERP integrations
* Marketplace, payroll, tax, AR/AP integrations

### 2. Financial Intelligence

Transform raw transactions into meaningful metrics such as:

* DSCR
* Cash runway
* Gross margin proxy
* Burn rate
* Working capital gap
* Receivable days
* Payable days
* Inventory cycle
* Concentration risk

### 3. Risk Decisioning

* Explainable scoring
* Cash flow forecasting
* Scenario stress testing
* Early warning systems
* Fraud/anomaly detection
* Model governance

### 4. Distribution Workflow

* SME improvement plans
* Lender-ready reports
* Lender portals
* API integrations
* Audit trails
* Consent management
* Secure data rooms

If executed correctly, SME Health Score is not selling a “score.” It is selling trust, underwriting speed, loan readiness, and better access to capital. 

# How To Create Real Value and Sell This Product

## Value Proposition by Customer Segment

### SME Owners / CFOs

* Understand why they were approved or rejected.
* Know which metrics to improve before applying for loans.
* Generate structured reports instead of sending messy Excel files.
* Monitor cash runway and cash flow risks weekly.

### Lenders / Fintechs / Banks

* Reduce underwriting time.
* Improve approval quality without increasing risk.
* Gain explainable credit decision support.
* Enable post-disbursement early warning systems.
* Receive standardized API-ready data instead of manual processing.

### Accounting and Bookkeeping Firms

* Launch new services such as:

  * Financial health reviews
  * Loan readiness packages
* Turn accounting data into monetizable financial insights.
* Help SME clients prepare for working capital financing, invoice financing, and trade finance.

### ERP / POS / Payment / Marketplace Platforms

* Increase customer retention through financing insights.
* Generate referral or embedded lending revenue.
* Unlock additional value from transaction data already captured. 

# Enterprise Sales Strategy

Do not start by trying to sell a beautiful dashboard to large banks. Big banks buy proof, not ideas. Five things are required:

1. Proof of data quality

   * Parsing accuracy
   * Reconciliation
   * Duplicate detection
   * Categorization quality
   * Missing data detection

2. Proof of risk improvement

   * Demonstrate better risk differentiation than manual rules.

3. Proof of workflow ROI

   * Reduce underwriting from days to minutes/hours.

4. Proof of compliance

   * Audit logs
   * RBAC
   * Consent management
   * Encryption
   * Explainability
   * Data retention
   * Model governance

5. Proof of distribution

   * Real SME datasets
   * Real case studies
   * Real lender pipelines

### Recommended Enterprise Sales Sequence

1. Pilot with smaller partners:

   * Accounting firms
   * Loan brokers
   * Fintech lenders
   * Microfinance institutions
   * Supply-chain finance providers

2. Collect 50–200 real SME cases.

3. Measure ROI:

   * Decision time
   * Approval rates
   * Default proxies
   * Missing document reduction
   * Report completion rate

4. Package the solution as:

   * “SME Risk Intelligence API + Lender Portal”

5. Sell to larger banks using case studies and integration plans — not just slides. 

# Pricing Suggestions

* SME SaaS:

  * $19–$99/month depending on size and number of companies
* Accounting firms:

  * $199–$999/month based on client volume
* Lender portal:

  * Platform fee + per-application fee
* API partners:

  * Monthly minimum + usage-based pricing
* Embedded lending/referral:

  * Success fee or revenue share
  * Must consider regulatory/licensing constraints 

# Recommended Next Features

## Data & Integrations

* Advanced bank statement parsing for CSV/XLSX/PDF/image scans
* OCR invoice ingestion
* Integrations:

  * QuickBooks
  * Xero
  * MISA
  * Fast
  * KiotViet
  * Sapo
  * Haravan
  * POS/payment gateways
* Open banking connectors
* Data quality engine
* Consent management

## Financial Intelligence

* Cash conversion cycle analytics
* DSCR and debt capacity estimation
* Loan affordability calculators
* Working capital gap forecasting
* Customer concentration analysis
* Revenue seasonality analysis
* Industry benchmarking

## AI & Risk

* ML transaction categorization
* Explainable risk models
* Early warning systems
* Fraud detection
* Model monitoring
* AI financial copilot

## Lender & Enterprise Workflow

* Credit policy builders
* Configurable scorecards
* Document checklists
* Auto-generated decision memos
* Portfolio monitoring
* Covenant tracking
* API webhooks
* White-label portals

## Monetization & Expansion

* Marketplace lender matching
* Loan-readiness subscriptions
* Embedded finance APIs/SDKs
* Industry-specific templates 

# First Customers and First Revenue

Do not begin with large banks if the product is still new. Start with segments that have:

* Clear pain points
* Short sales cycles
* High willingness to pay

### Best Early Customers

* Accounting/bookkeeping firms
* Loan brokers
* Fintech lenders
* Invoice financing providers
* SMEs with recurring cash flow
* ERP/POS/payment agencies

### First Revenue Strategies

* Loan readiness assessments:

  * $99–$499 per SME
* Accounting firm subscription packages
* Small lender pilots
* Industry-specific report templates
* Concierge MVP services

### First 90-Day Goals

1. 20–30 SMEs using real data
2. 3–5 accounting/loan advisory partners
3. 1 lender reviewing reports
4. Measurable before/after operational metrics
5. 2 strong case studies for enterprise sales decks 

# Strategic Positioning

A strong positioning statement:

> “SME Health Score turns messy SME financial data into lender-ready risk intelligence.”

Avoid positioning too early as “AI SME credit scoring,” because it immediately raises concerns about:

* Regulatory scrutiny
* Bias
* Model explainability
* Historical data quality

Better positioning options:

* Financial health operating system for SMEs
* Loan readiness and cashflow risk platform
* SME risk intelligence layer for lenders
* Embedded finance infrastructure for ERP/POS/payment ecosystems 

# North Star Metrics

* SMEs with 12+ months of financial data
* Time from upload to lender-ready report
* Transaction categorization accuracy
* SME score improvement over time
* Number of lender-reviewed applications
* Reduction in manual underwriting time
* Revenue per SME/application 

# Tech Stack

* Frontend:

  * React
  * TypeScript
  * Vite
  * Tailwind CSS
  * Recharts
  * lucide-react

* Backend:

  * Golang
  * Gin
  * PostgreSQL
  * Redis
  * JWT auth

* AI Service:

  * Python FastAPI

* DevOps:

  * Docker Compose

* API Docs:

  * OpenAPI YAML
  * Swagger UI 
