export type Role = "sme" | "lender" | "admin";

export type User = {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  email_verified: boolean;
};

export type Tokens = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_at: string;
};

export type Company = {
  id: string;
  name: string;
  legal_name: string;
  industry: string;
  size: string;
  estimated_revenue: number;
  country: string;
};

export type ScoreComponent = {
  key: string;
  label: string;
  weight: number;
  score: number;
  explanation: string;
  trend: "improving" | "stable" | "declining" | string;
  recommendation: string;
};

export type HealthScore = {
  id?: string;
  company_id: string;
  score: number;
  risk_level: string;
  summary: string;
  source: string;
  created_at: string;
  components: ScoreComponent[];
};

export type Transaction = {
  id: string;
  company_id: string;
  posted_at: string;
  description: string;
  counterparty: string;
  amount: number;
  direction: "inflow" | "outflow";
  category: "revenue" | "expense" | "debt" | "tax" | "payroll" | "inventory" | "receivable" | "payable";
  ai_category: string;
  confidence: number;
  source: string;
  status: string;
};

export type RiskSignal = {
  id: string;
  severity: "low" | "medium" | "high" | "critical";
  signal_type: string;
  title: string;
  description: string;
  status: string;
  occurred_at: string;
};

export type ForecastPoint = {
  date: string;
  balance: number;
  inflow: number;
  outflow: number;
};

export type Forecast = {
  id?: string;
  company_id: string;
  scenario: string;
  horizon_days: number;
  opening_cash: number;
  closing_cash: number;
  net_cashflow: number;
  runway_days: number;
  points: ForecastPoint[];
  warnings: string[];
  created_at: string;
};

export type Report = {
  id: string;
  company_id: string;
  report_number: string;
  status: string;
  content: Record<string, unknown>;
  created_at: string;
};

export type LenderApplication = {
  id: string;
  company_id: string;
  company_name: string;
  industry: string;
  loan_amount: number;
  purpose: string;
  status: string;
  score: number;
  risk_level: string;
  submitted_at: string;
};

export type UploadRecord = {
  id: string;
  file_name: string;
  file_type: string;
  file_size: number;
  status: string;
  parsed_rows: number;
  created_at: string;
};
