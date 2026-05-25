import { useEffect, useState } from "react";
import { Activity, Building2, Database, Gauge, Server, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartCard } from "../../components/ui/ChartCard";
import { MetricCard } from "../../components/ui/MetricCard";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/ui/Button";
import { api } from "../../services/api";
import { useAuth } from "../../stores/auth";

const usage = [
  { day: "Mon", calls: 1180 },
  { day: "Tue", calls: 1410 },
  { day: "Wed", calls: 1320 },
  { day: "Thu", calls: 1680 },
  { day: "Fri", calls: 1745 },
  { day: "Sat", calls: 860 },
  { day: "Sun", calls: 740 }
];

export function AdminPage() {
  const { tokens } = useAuth();
  const [metrics, setMetrics] = useState<Record<string, unknown>>({});

  useEffect(() => {
    void api.adminMetrics(tokens?.access_token ?? "").then(setMetrics);
  }, [tokens?.access_token]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Users" value={String(metrics.users ?? 3)} detail="Active accounts" icon={<Users className="h-5 w-5" />} />
        <MetricCard label="Companies" value={String(metrics.companies ?? 3)} detail="SME profiles" icon={<Building2 className="h-5 w-5" />} />
        <MetricCard label="Transactions" value={String(metrics.transactions ?? 252)} detail="Seeded rows" icon={<Database className="h-5 w-5" />} tone="good" />
        <MetricCard label="API uptime" value={String(metrics.api_uptime ?? "99.98%")} detail="Last 30 days" icon={<Server className="h-5 w-5" />} tone="good" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <ChartCard title="API usage">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={usage}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="calls" fill="#06b6d4" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-brand-600" />
            <h2 className="text-base font-semibold text-ink dark:text-white">Score config</h2>
          </div>
          <div className="mt-5 space-y-4">
            {[
              ["Revenue Stability", 20],
              ["Cashflow Strength", 25],
              ["Debt Burden", 20],
              ["Payment Discipline", 15],
              ["Growth Quality", 10],
              ["Customer Concentration", 10]
            ].map(([label, value]) => (
              <div key={label as string}>
                <div className="flex justify-between text-sm"><span>{label as string}</span><span>{value as number}%</span></div>
                <input className="mt-2 w-full accent-brand-600" type="range" min="0" max="40" defaultValue={value as number} />
              </div>
            ))}
          </div>
          <Button className="mt-5 w-full">Save config</Button>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          ["User management", "Create, invite, deactivate, and role-switch platform users."],
          ["Company management", "Inspect SME profiles, memberships, and data readiness."],
          ["Audit logs", "Track auth, scoring, upload, report, and lender decisions."]
        ].map(([title, body]) => (
          <Card key={title} className="p-5">
            <Activity className="h-5 w-5 text-brand-600" />
            <h2 className="mt-4 text-base font-semibold text-ink dark:text-white">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{body}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
