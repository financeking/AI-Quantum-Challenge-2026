import type {
  Company,
  Forecast,
  HealthScore,
  LenderApplication,
  Report,
  RiskSignal,
  Transaction,
  UploadRecord,
  User
} from "../types";

export const demoUsers: Record<string, User> = {
  "admin@example.com": {
    id: "00000000-0000-0000-0000-000000000001",
    email: "admin@example.com",
    full_name: "Avery Nguyen",
    role: "admin",
    email_verified: true
  },
  "sme@example.com": {
    id: "00000000-0000-0000-0000-000000000002",
    email: "sme@example.com",
    full_name: "Linh Tran",
    role: "sme",
    email_verified: true
  },
  "lender@example.com": {
    id: "00000000-0000-0000-0000-000000000003",
    email: "lender@example.com",
    full_name: "Maya Patel",
    role: "lender",
    email_verified: true
  }
};

export const demoCompanies: Company[] = [
  {
    id: "10000000-0000-0000-0000-000000000001",
    name: "Aurora Textiles",
    legal_name: "Aurora Textiles Co., Ltd.",
    industry: "Manufacturing",
    size: "42 employees",
    estimated_revenue: 1840000,
    country: "Vietnam"
  },
  {
    id: "10000000-0000-0000-0000-000000000002",
    name: "Mekong Fresh Foods",
    legal_name: "Mekong Fresh Foods JSC",
    industry: "Food Distribution",
    size: "28 employees",
    estimated_revenue: 1260000,
    country: "Vietnam"
  },
  {
    id: "10000000-0000-0000-0000-000000000003",
    name: "Lotus Logistics",
    legal_name: "Lotus Logistics Services",
    industry: "Logistics",
    size: "65 employees",
    estimated_revenue: 2380000,
    country: "Vietnam"
  }
];

export const demoHealthScore: HealthScore = {
  id: "20000000-0000-0000-0000-000000000002",
  company_id: demoCompanies[0].id,
  score: 87,
  risk_level: "Low Risk",
  source: "seed",
  summary: "Strong lender-ready profile with resilient cashflow, clean payment history, and improving working capital.",
  created_at: new Date().toISOString(),
  components: [
    {
      key: "revenue_stability",
      label: "Revenue Stability",
      weight: 0.2,
      score: 88,
      explanation: "Revenue has remained predictable across the last 12 months.",
      trend: "improving",
      recommendation: "Keep recurring purchase orders and reduce seasonal discounting."
    },
    {
      key: "cashflow_strength",
      label: "Cashflow Strength",
      weight: 0.25,
      score: 91,
      explanation: "Cash generation covers operating obligations with margin.",
      trend: "improving",
      recommendation: "Protect current cash buffer and add rolling 13-week cash planning."
    },
    {
      key: "debt_burden",
      label: "Debt Burden",
      weight: 0.2,
      score: 82,
      explanation: "Debt payments remain moderate versus revenue.",
      trend: "stable",
      recommendation: "Maintain debt-service coverage above lender covenant thresholds."
    },
    {
      key: "payment_discipline",
      label: "Payment Discipline",
      weight: 0.15,
      score: 90,
      explanation: "Payroll and tax payments are consistently on schedule.",
      trend: "stable",
      recommendation: "Keep tax calendar controls in place."
    },
    {
      key: "growth_quality",
      label: "Growth Quality",
      weight: 0.1,
      score: 78,
      explanation: "Growth is steady without severe revenue spikes.",
      trend: "improving",
      recommendation: "Prioritize higher-margin repeat customers."
    },
    {
      key: "customer_concentration",
      label: "Customer Concentration",
      weight: 0.1,
      score: 80,
      explanation: "Top customer share is acceptable but should be monitored.",
      trend: "stable",
      recommendation: "Add two mid-sized customers to reduce concentration."
    }
  ]
};

export const revenueTrend = [
  { month: "Jun", revenue: 122000, inflow: 154000, outflow: 98000, score: 80 },
  { month: "Jul", revenue: 128000, inflow: 160000, outflow: 101000, score: 81 },
  { month: "Aug", revenue: 135000, inflow: 171000, outflow: 103000, score: 82 },
  { month: "Sep", revenue: 132000, inflow: 164000, outflow: 102500, score: 83 },
  { month: "Oct", revenue: 142000, inflow: 178000, outflow: 108000, score: 85 },
  { month: "Nov", revenue: 149000, inflow: 185000, outflow: 111000, score: 86 },
  { month: "Dec", revenue: 158000, inflow: 197000, outflow: 119000, score: 87 },
  { month: "Jan", revenue: 152000, inflow: 189000, outflow: 115000, score: 87 },
  { month: "Feb", revenue: 161000, inflow: 205000, outflow: 121000, score: 88 },
  { month: "Mar", revenue: 166000, inflow: 211000, outflow: 126000, score: 88 },
  { month: "Apr", revenue: 171000, inflow: 216000, outflow: 128000, score: 87 },
  { month: "May", revenue: 176000, inflow: 225000, outflow: 132000, score: 87 }
];

export const expenseBreakdown = [
  { name: "Inventory", value: 38 },
  { name: "Payroll", value: 18 },
  { name: "Debt", value: 7 },
  { name: "Tax", value: 5 },
  { name: "Operations", value: 11 }
];

export const demoTransactions: Transaction[] = Array.from({ length: 36 }).map((_, index) => {
  const inflow = index % 3 === 0;
  const categories: Transaction["category"][] = ["revenue", "inventory", "payroll", "debt", "tax", "expense", "receivable"];
  const category = inflow ? (index % 4 === 0 ? "receivable" : "revenue") : categories[index % categories.length];
  return {
    id: `tx-${index + 1}`,
    company_id: demoCompanies[0].id,
    posted_at: new Date(Date.now() - index * 86400000 * 5).toISOString(),
    description: inflow ? "Customer invoice settlement" : "Operating vendor payment",
    counterparty: inflow ? ["Northstar Retail", "Harbor Trading", "Metro Commercial"][index % 3] : ["Core Supplier Network", "Employees", "Commercial Bank"][index % 3],
    amount: inflow ? 18500 + index * 420 : 5600 + index * 210,
    direction: inflow ? "inflow" : "outflow",
    category,
    ai_category: category,
    confidence: 0.86 + (index % 8) / 100,
    source: index % 5 === 0 ? "csv" : "seed",
    status: "posted"
  };
});

export const demoRiskSignals: RiskSignal[] = [
  {
    id: "risk-1",
    severity: "low",
    signal_type: "customer_concentration",
    title: "Top customer share trending down",
    description: "Aurora reduced top customer dependence by adding two wholesale accounts.",
    status: "open",
    occurred_at: new Date().toISOString()
  },
  {
    id: "risk-2",
    severity: "medium",
    signal_type: "receivables",
    title: "Receivable cycle stretched by 4 days",
    description: "The forecast remains healthy, but payment collection should be watched during payroll week.",
    status: "open",
    occurred_at: new Date(Date.now() - 86400000 * 2).toISOString()
  }
];

export const demoForecast: Forecast = {
  company_id: demoCompanies[0].id,
  scenario: "Base case",
  horizon_days: 90,
  opening_cash: 218500,
  closing_cash: 292400,
  net_cashflow: 73900,
  runway_days: 90,
  warnings: ["Cash runway remains above lender comfort threshold."],
  created_at: new Date().toISOString(),
  points: Array.from({ length: 90 }).map((_, index) => ({
    date: new Date(Date.now() + (index + 1) * 86400000).toISOString().slice(0, 10),
    balance: Math.round(218500 + index * 820 + Math.sin(index / 4) * 4800),
    inflow: Math.round(4200 + Math.cos(index / 7) * 900),
    outflow: Math.round(3300 + Math.sin(index / 5) * 700)
  }))
};

export const demoReports: Report[] = [
  {
    id: "30000000-0000-0000-0000-000000000001",
    company_id: demoCompanies[0].id,
    report_number: "CR-DEMO-AURORA",
    status: "ready",
    created_at: new Date().toISOString(),
    content: {
      lender_ready_summary: "Strong repayment capacity and clean operating history.",
      health_score: { score: 87, risk_level: "Low Risk" }
    }
  }
];

export const demoApplications: LenderApplication[] = [
  {
    id: "40000000-0000-0000-0000-000000000001",
    company_id: demoCompanies[0].id,
    company_name: "Aurora Textiles",
    industry: "Manufacturing",
    loan_amount: 250000,
    purpose: "Working capital line for export orders",
    status: "review",
    score: 87,
    risk_level: "Low Risk",
    submitted_at: new Date(Date.now() - 86400000 * 8).toISOString()
  },
  {
    id: "40000000-0000-0000-0000-000000000002",
    company_id: demoCompanies[1].id,
    company_name: "Mekong Fresh Foods",
    industry: "Food Distribution",
    loan_amount: 180000,
    purpose: "Inventory financing for peak season",
    status: "review",
    score: 68,
    risk_level: "Medium Risk",
    submitted_at: new Date(Date.now() - 86400000 * 5).toISOString()
  },
  {
    id: "40000000-0000-0000-0000-000000000003",
    company_id: demoCompanies[2].id,
    company_name: "Lotus Logistics",
    industry: "Logistics",
    loan_amount: 420000,
    purpose: "Fleet expansion for signed route contracts",
    status: "approve",
    score: 76,
    risk_level: "Medium Risk",
    submitted_at: new Date(Date.now() - 86400000 * 12).toISOString()
  }
];

export const demoUploads: UploadRecord[] = [
  {
    id: "upload-1",
    file_name: "aurora-bank-statements-q2.csv",
    file_type: "text/csv",
    file_size: 43800,
    status: "parsed",
    parsed_rows: 286,
    created_at: new Date().toISOString()
  },
  {
    id: "upload-2",
    file_name: "supplier-invoices-april.xlsx",
    file_type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    file_size: 92144,
    status: "validated",
    parsed_rows: 74,
    created_at: new Date(Date.now() - 86400000 * 4).toISOString()
  }
];
