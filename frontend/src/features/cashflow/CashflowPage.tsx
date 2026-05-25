import { useEffect, useState } from "react";
import { AlertTriangle, CalendarDays, TrendingDown, TrendingUp } from "lucide-react";
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "../../components/ui/Card";
import { ChartCard } from "../../components/ui/ChartCard";
import { MetricCard } from "../../components/ui/MetricCard";
import { money } from "../../lib/format";
import { api } from "../../services/api";
import type { Forecast } from "../../types";
import { useDashboardData } from "../../hooks/useDashboardData";

export function CashflowPage() {
  const { token, company, forecast } = useDashboardData();
  const [scenarios, setScenarios] = useState<Forecast[]>([]);

  useEffect(() => {
    if (company) void api.scenarios(token, company.id).then(setScenarios);
  }, [company?.id, token]);

  const active = forecast ?? scenarios[0];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="30-day forecast" value={money(active?.points?.[29]?.balance ?? 246000)} detail="Projected cash" icon={<CalendarDays className="h-5 w-5" />} tone="good" />
        <MetricCard label="60-day forecast" value={money(active?.points?.[59]?.balance ?? 271000)} detail="Projected cash" trend={6} icon={<TrendingUp className="h-5 w-5" />} tone="good" />
        <MetricCard label="90-day forecast" value={money(active?.closing_cash ?? 292400)} detail="Closing balance" trend={8} icon={<TrendingUp className="h-5 w-5" />} tone="good" />
        <MetricCard label="Downside runway" value="73 days" detail="Revenue down 20%" trend={-12} icon={<TrendingDown className="h-5 w-5" />} tone="warn" />
      </div>

      <ChartCard title="Cash balance forecast">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={active?.points ?? []}>
            <defs>
              <linearGradient id="balance" x1="0" x2="0" y1="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="date" minTickGap={36} />
            <YAxis tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
            <Tooltip formatter={(value) => money(Number(value))} />
            <Area type="monotone" dataKey="balance" stroke="#10b981" strokeWidth={3} fill="url(#balance)" />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <div className="grid gap-5 xl:grid-cols-4">
        {scenarios.map((scenario) => (
          <Card key={scenario.scenario} className="p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-ink dark:text-white">{scenario.scenario}</h2>
              <span className={scenario.net_cashflow >= 0 ? "text-mint-600" : "text-danger"}>{money(scenario.net_cashflow)}</span>
            </div>
            <div className="mt-4 h-32">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={scenario.points.filter((_, index) => index % 6 === 0)}>
                  <Line type="monotone" dataKey="balance" stroke={scenario.net_cashflow >= 0 ? "#10b981" : "#ef4444"} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              {scenario.warnings[0]}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
