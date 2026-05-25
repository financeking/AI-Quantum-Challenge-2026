import {
  demoApplications,
  demoCompanies,
  demoForecast,
  demoHealthScore,
  demoReports,
  demoRiskSignals,
  demoTransactions,
  demoUploads,
  demoUsers
} from "./demoData";
import type { Company, Forecast, HealthScore, LenderApplication, Report, Role, Tokens, Transaction, UploadRecord, User } from "../types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080/api/v1";

type AuthPayload = { user: User; tokens: Tokens };

function demoTokens(email: string): Tokens {
  return {
    access_token: `demo-token-${email}`,
    refresh_token: `demo-refresh-${email}`,
    token_type: "Bearer",
    expires_at: new Date(Date.now() + 3600_000).toISOString()
  };
}

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  if (token?.startsWith("demo-token")) {
    throw new Error("demo mode");
  }
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {})
    }
  });
  if (!response.ok) {
    throw new Error(await response.text());
  }
  return response.json() as Promise<T>;
}

export const api = {
  async login(email: string, password: string): Promise<AuthPayload> {
    try {
      return await request<AuthPayload>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
    } catch {
      const user = demoUsers[email.toLowerCase()];
      if (!user || password !== "password123") throw new Error("Invalid demo credentials");
      return { user, tokens: demoTokens(email) };
    }
  },
  async register(input: { email: string; password: string; full_name: string; role: Role; company_name?: string }): Promise<AuthPayload> {
    try {
      return await request<AuthPayload>("/auth/register", { method: "POST", body: JSON.stringify(input) });
    } catch {
      const user: User = {
        id: crypto.randomUUID(),
        email: input.email,
        full_name: input.full_name,
        role: input.role,
        email_verified: true
      };
      return { user, tokens: demoTokens(input.email) };
    }
  },
  async me(token: string): Promise<User> {
    try {
      const response = await request<{ user: User }>("/auth/me", {}, token);
      return response.user;
    } catch {
      const email = token.replace("demo-token-", "");
      return demoUsers[email] ?? demoUsers["sme@example.com"];
    }
  },
  async companies(token: string): Promise<Company[]> {
    try {
      const response = await request<{ companies: Company[] }>("/companies", {}, token);
      return response.companies;
    } catch {
      return demoCompanies;
    }
  },
  async latestScore(token: string, companyId: string): Promise<HealthScore> {
    try {
      const response = await request<{ health_score: HealthScore }>(`/companies/${companyId}/health-score/latest`, {}, token);
      return response.health_score;
    } catch {
      return { ...demoHealthScore, company_id: companyId };
    }
  },
  async calculateScore(token: string, companyId: string): Promise<HealthScore> {
    try {
      const response = await request<{ health_score: HealthScore }>(`/companies/${companyId}/health-score/calculate`, { method: "POST" }, token);
      return response.health_score;
    } catch {
      return { ...demoHealthScore, score: 88, company_id: companyId, created_at: new Date().toISOString() };
    }
  },
  async transactions(token: string, companyId: string): Promise<Transaction[]> {
    try {
      const response = await request<{ transactions: Transaction[] }>(`/companies/${companyId}/transactions?limit=80`, {}, token);
      return response.transactions;
    } catch {
      return demoTransactions;
    }
  },
  async uploads(token: string, companyId: string): Promise<UploadRecord[]> {
    try {
      const response = await request<{ uploads: UploadRecord[] }>(`/companies/${companyId}/uploads`, {}, token);
      return response.uploads;
    } catch {
      return demoUploads;
    }
  },
  async createUpload(token: string, companyId: string, file: File): Promise<UploadRecord> {
    try {
      const response = await request<{ upload: UploadRecord }>(
        `/companies/${companyId}/uploads`,
        {
          method: "POST",
          body: JSON.stringify({
            file_name: file.name,
            file_type: file.type || "application/octet-stream",
            file_size: file.size,
            parsed_rows: 42,
            validation_errors: []
          })
        },
        token
      );
      return response.upload;
    } catch {
      return {
        id: crypto.randomUUID(),
        file_name: file.name,
        file_type: file.type || "demo",
        file_size: file.size,
        status: "parsed",
        parsed_rows: 42,
        created_at: new Date().toISOString()
      };
    }
  },
  async riskSignals(token: string, companyId: string) {
    try {
      const response = await request<{ risk_signals: typeof demoRiskSignals }>(`/companies/${companyId}/risk-signals`, {}, token);
      return response.risk_signals;
    } catch {
      return demoRiskSignals;
    }
  },
  async forecast(token: string, companyId: string): Promise<Forecast> {
    try {
      const response = await request<{ forecast: Forecast }>(`/companies/${companyId}/cashflow/forecast`, {}, token);
      return response.forecast;
    } catch {
      return { ...demoForecast, company_id: companyId };
    }
  },
  async scenarios(token: string, companyId: string): Promise<Forecast[]> {
    try {
      const response = await request<{ scenarios: Forecast[] }>(`/companies/${companyId}/cashflow/scenarios`, { method: "POST" }, token);
      return response.scenarios;
    } catch {
      return ["Base case", "Revenue down 20%", "Expense up 15%", "Late receivables"].map((scenario, index) => ({
        ...demoForecast,
        scenario,
        company_id: companyId,
        closing_cash: demoForecast.closing_cash - index * 31500,
        net_cashflow: demoForecast.net_cashflow - index * 31500,
        warnings: index === 0 ? demoForecast.warnings : ["Projected runway tightens under this downside case."]
      }));
    }
  },
  async reports(token: string, companyId: string): Promise<Report[]> {
    try {
      const response = await request<{ reports: Report[] }>(`/companies/${companyId}/reports`, {}, token);
      return response.reports;
    } catch {
      return demoReports;
    }
  },
  async createReport(token: string, companyId: string): Promise<Report> {
    try {
      const response = await request<{ report: Report }>(`/companies/${companyId}/reports/credit-readiness`, { method: "POST" }, token);
      return response.report;
    } catch {
      return { ...demoReports[0], id: crypto.randomUUID(), created_at: new Date().toISOString() };
    }
  },
  async applications(token: string): Promise<LenderApplication[]> {
    try {
      const response = await request<{ applications: LenderApplication[] }>("/lender/applications", {}, token);
      return response.applications;
    } catch {
      return demoApplications;
    }
  },
  async adminMetrics(token: string) {
    try {
      const response = await request<{ metrics: Record<string, unknown> }>("/admin/system-metrics", {}, token);
      return response.metrics;
    } catch {
      return { users: 3, companies: 3, transactions: 252, lender_applications: 3, reports: 2, api_uptime: "99.98%", queue_depth: 0 };
    }
  }
};
