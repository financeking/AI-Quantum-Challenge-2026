import { Activity, Banknote, Clock3, CreditCard, RefreshCw, TrendingUp, WalletCards, Zap } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { ChartCard } from "../../components/ui/ChartCard";
import { MetricCard } from "../../components/ui/MetricCard";
import { RiskBadge } from "../../components/ui/RiskBadge";
import { ScoreGauge } from "../../components/ui/ScoreGauge";
import { money } from "../../lib/format";
import { api } from "../../services/api";
import { expenseBreakdown } from "../../services/demoData";
import { useDashboardData } from "../../hooks/useDashboardData";

const colors = ["#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#64748b"];

export function DashboardPage() {
  const { token, companies, company, selectedCompanyId, setSelectedCompanyId, score, setScore, forecast, signals, revenueTrend } = useDashboardData();
  const currentScore = score?.score ?? 87;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900 md:flex-row md:items-center">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">Company workspace</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <select
              value={selectedCompanyId}
              onChange={(event) => setSelectedCompanyId(event.target.value)}
              className="h-11 rounded-lg border border-line bg-white px-3 text-sm font-semibold outline-none dark:border-slate-800 dark:bg-slate-950"
            >
              {companies.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
            {score ? <RiskBadge level={score.risk_level} /> : null}
          </div>
        </div>
        <Button
          icon={<RefreshCw className="h-4 w-4" />}
          onClick={async () => {
            if (!company) return;
            setScore(await api.calculateScore(token, company.id));
          }}
        >
          Calculate score
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5 md:col-span-2 xl:col-span-1">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-slate-500">SME Health Score</p>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{score?.summary}</p>
            </div>
            <Zap className="h-5 w-5 text-brand-600" />
          </div>
          <div className="mt-4 grid place-items-center">
            <ScoreGauge score={currentScore} />
          </div>
        </Card>
        <MetricCard label="Cash Runway" value={`${forecast?.runway_days ?? 92} days`} detail="Base-case forecast" trend={8} icon={<Clock3 className="h-5 w-5" />} tone="good" />
        <MetricCard label="Revenue Stability" value="88/100" detail="12-month variance" trend={4} icon={<TrendingUp className="h-5 w-5" />} tone="good" />
        <MetricCard label="Debt Pressure" value="18%" detail="Debt vs inflows" trend={-2} icon={<CreditCard className="h-5 w-5" />} tone="warn" />
        <MetricCard label="Payment Discipline" value="90/100" detail="Tax/payroll clean" trend={3} icon={<Banknote className="h-5 w-5" />} tone="good" />
        <MetricCard label="Growth Trend" value="+14.8%" detail="Recent 3-month trend" trend={6} icon={<Activity className="h-5 w-5" />} />
        <MetricCard label="Working Capital Stress" value="Low" detail="No breach in 90 days" trend={5} icon={<WalletCards className="h-5 w-5" />} tone="good" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="Revenue trend">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={revenueTrend}>
              <defs>
                <linearGradient id="rev" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" />
              <YAxis tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
              <Tooltip formatter={(v) => money(Number(v))} />
              <Area type="monotone" dataKey="revenue" stroke="#06b6d4" fill="url(#rev)" strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Cash inflow and outflow">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenueTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" />
              <YAxis tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
              <Tooltip formatter={(v) => money(Number(v))} />
              <Bar dataKey="inflow" fill="#10b981" radius={[6, 6, 0, 0]} />
              <Bar dataKey="outflow" fill="#f59e0b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Expense breakdown">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={expenseBreakdown} dataKey="value" nameKey="name" innerRadius={64} outerRadius={100} paddingAngle={3}>
                {expenseBreakdown.map((_, index) => <Cell key={index} fill={colors[index % colors.length]} />)}
              </Pie>
              <Tooltip formatter={(value) => `${value}%`} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Risk signals timeline">
          <div className="space-y-3 overflow-y-auto pr-2 scrollbar-thin">
            {signals.map((signal) => (
              <div key={signal.id} className="rounded-lg border border-line p-4 dark:border-slate-800">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-ink dark:text-white">{signal.title}</p>
                  <span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-200">{signal.severity}</span>
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{signal.description}</p>
              </div>
            ))}
          </div>
        </ChartCard>
      </div>

      <ChartCard title="Debt repayment schedule">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={revenueTrend}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Line type="monotone" dataKey="score" stroke="#10b981" strokeWidth={3} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
