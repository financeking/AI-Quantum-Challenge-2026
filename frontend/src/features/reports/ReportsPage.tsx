import { useEffect, useState } from "react";
import { Download, FileText, Plus } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { RiskBadge } from "../../components/ui/RiskBadge";
import { date } from "../../lib/format";
import { api } from "../../services/api";
import type { Report } from "../../types";
import { useDashboardData } from "../../hooks/useDashboardData";

export function ReportsPage() {
  const { token, company, score } = useDashboardData();
  const [reports, setReports] = useState<Report[]>([]);

  useEffect(() => {
    if (company) void api.reports(token, company.id).then(setReports);
  }, [company?.id, token]);

  async function create() {
    if (!company) return;
    const report = await api.createReport(token, company.id);
    setReports((items) => [report, ...items]);
  }

  const columns: Column<Report>[] = [
    { key: "number", header: "Report", render: (row) => <span className="font-medium text-ink dark:text-white">{row.report_number}</span> },
    { key: "status", header: "Status", render: (row) => <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-mint-600 dark:bg-emerald-500/10">{row.status}</span> },
    { key: "created", header: "Created", render: (row) => date(row.created_at) },
    { key: "export", header: "", render: () => <Button size="sm" variant="secondary" icon={<Download className="h-4 w-4" />}>Export PDF</Button> }
  ];

  return (
    <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr] animate-fade-in">
      <Card className="p-6">
        <div className="flex items-start justify-between gap-5">
          <div>
            <p className="text-sm text-slate-500">{company?.name ?? "Aurora Textiles"}</p>
            <h2 className="mt-1 text-2xl font-semibold text-ink dark:text-white">Credit Readiness Report</h2>
            <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">A lender-ready summary with business overview, financial summary, health score, risk factors, and recommendations.</p>
          </div>
          <FileText className="h-8 w-8 text-brand-600" />
        </div>
        <div className="mt-6 rounded-lg border border-line bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Health score</span>
            <RiskBadge level={score?.risk_level ?? "Low Risk"} />
          </div>
          <p className="mt-4 text-5xl font-semibold text-ink dark:text-white">{score?.score ?? 87}</p>
          <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">{score?.summary}</p>
        </div>
        <div className="mt-6 grid gap-3 text-sm text-slate-600 dark:text-slate-300">
          {["Business overview", "Financial summary", "Health score", "Risk factors", "Improvement recommendations", "Lender-ready summary"].map((item) => (
            <div key={item} className="flex items-center justify-between rounded-lg border border-line px-4 py-3 dark:border-slate-800">
              <span>{item}</span>
              <span className="text-mint-600">Ready</span>
            </div>
          ))}
        </div>
        <Button className="mt-6 w-full" onClick={create} icon={<Plus className="h-4 w-4" />}>Generate report</Button>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink dark:text-white">Reports</h2>
          <Button size="sm" variant="secondary" icon={<Download className="h-4 w-4" />}>Bulk export</Button>
        </div>
        <DataTable columns={columns} rows={reports} />
      </div>
    </div>
  );
}
