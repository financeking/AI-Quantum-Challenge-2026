import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, MessageSquare, Search, XCircle } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { Modal } from "../../components/ui/Modal";
import { RiskBadge } from "../../components/ui/RiskBadge";
import { date, money } from "../../lib/format";
import { api } from "../../services/api";
import type { LenderApplication } from "../../types";
import { useAuth } from "../../stores/auth";

export function LenderPage() {
  const { tokens } = useAuth();
  const [applications, setApplications] = useState<LenderApplication[]>([]);
  const [query, setQuery] = useState("");
  const [risk, setRisk] = useState("all");
  const [selected, setSelected] = useState<LenderApplication | null>(null);

  useEffect(() => {
    void api.applications(tokens?.access_token ?? "").then(setApplications);
  }, [tokens?.access_token]);

  const filtered = useMemo(() => applications.filter((item) => {
    const matchesQuery = `${item.company_name} ${item.industry} ${item.purpose}`.toLowerCase().includes(query.toLowerCase());
    const matchesRisk = risk === "all" || item.risk_level === risk;
    return matchesQuery && matchesRisk;
  }), [applications, query, risk]);

  const columns: Column<LenderApplication>[] = [
    { key: "company", header: "SME", render: (row) => <button onClick={() => setSelected(row)} className="text-left"><p className="font-semibold text-ink dark:text-white">{row.company_name}</p><p className="text-xs text-slate-500">{row.industry}</p></button> },
    { key: "score", header: "Score", render: (row) => <span className="text-lg font-semibold">{row.score}</span> },
    { key: "risk", header: "Risk", render: (row) => <RiskBadge level={row.risk_level} /> },
    { key: "loan", header: "Loan amount", render: (row) => money(row.loan_amount, false) },
    { key: "status", header: "Status", render: (row) => <span className="capitalize">{row.status}</span> },
    { key: "submitted", header: "Submitted", render: (row) => date(row.submitted_at) }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5"><p className="text-sm text-slate-500">Applications</p><p className="mt-2 text-3xl font-semibold">{applications.length}</p></Card>
        <Card className="p-5"><p className="text-sm text-slate-500">Average score</p><p className="mt-2 text-3xl font-semibold">77</p></Card>
        <Card className="p-5"><p className="text-sm text-slate-500">Review queue</p><p className="mt-2 text-3xl font-semibold">2</p></Card>
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
          <Search className="h-4 w-4 text-slate-400" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} className="w-full bg-transparent text-sm outline-none" placeholder="Search company, industry, loan purpose" />
        </div>
        <select value={risk} onChange={(event) => setRisk(event.target.value)} className="h-10 rounded-lg border border-line bg-white px-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950">
          <option value="all">All risk levels</option>
          <option value="Low Risk">Low Risk</option>
          <option value="Medium Risk">Medium Risk</option>
          <option value="High Risk">High Risk</option>
        </select>
      </div>

      <DataTable columns={columns} rows={filtered} />

      <Modal open={Boolean(selected)} title="SME application detail" onClose={() => setSelected(null)}>
        {selected ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-ink dark:text-white">{selected.company_name}</h3>
                <p className="text-sm text-slate-500">{selected.purpose}</p>
              </div>
              <RiskBadge level={selected.risk_level} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950"><p className="text-xs text-slate-500">Score</p><p className="text-2xl font-semibold">{selected.score}</p></div>
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950"><p className="text-xs text-slate-500">Amount</p><p className="text-2xl font-semibold">{money(selected.loan_amount)}</p></div>
            </div>
            <textarea className="h-24 w-full rounded-lg border border-line bg-white p-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950" placeholder="Add review note" />
            <div className="grid grid-cols-3 gap-2">
              <Button variant="secondary" icon={<MessageSquare className="h-4 w-4" />}>Request</Button>
              <Button variant="danger" icon={<XCircle className="h-4 w-4" />}>Reject</Button>
              <Button icon={<CheckCircle2 className="h-4 w-4" />}>Approve</Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
