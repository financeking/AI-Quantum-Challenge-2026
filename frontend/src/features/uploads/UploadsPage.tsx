import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Plus } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { Toast } from "../../components/ui/Toast";
import { UploadDropzone } from "../../components/ui/UploadDropzone";
import { date } from "../../lib/format";
import { api } from "../../services/api";
import { demoTransactions } from "../../services/demoData";
import type { Transaction, UploadRecord } from "../../types";
import { useDashboardData } from "../../hooks/useDashboardData";

export function UploadsPage() {
  const { token, company } = useDashboardData();
  const [uploads, setUploads] = useState<UploadRecord[]>([]);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!company) return;
    void api.uploads(token, company.id).then(setUploads);
  }, [company?.id, token]);

  async function onFile(file: File) {
    if (!company) return;
    const upload = await api.createUpload(token, company.id, file);
    setUploads((items) => [upload, ...items]);
    setToast(`${file.name} parsed with demo validations`);
    window.setTimeout(() => setToast(""), 2200);
  }

  const columns: Column<UploadRecord>[] = [
    { key: "file", header: "File", render: (row) => <span className="font-medium">{row.file_name}</span> },
    { key: "type", header: "Type", render: (row) => row.file_type.split("/").pop() },
    { key: "rows", header: "Rows", render: (row) => row.parsed_rows },
    { key: "status", header: "Status", render: (row) => <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-mint-600 dark:bg-emerald-500/10">{row.status}</span> },
    { key: "created", header: "Created", render: (row) => date(row.created_at) }
  ];

  const previewColumns: Column<Transaction>[] = [
    { key: "date", header: "Date", render: (row) => date(row.posted_at) },
    { key: "description", header: "Description", render: (row) => row.description },
    { key: "amount", header: "Amount", render: (row) => `$${row.amount.toLocaleString()}` },
    { key: "category", header: "AI category", render: (row) => <span className="capitalize">{row.ai_category}</span> }
  ];

  return (
    <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr] animate-fade-in">
      <div className="space-y-6">
        <UploadDropzone onFile={onFile} />
        <Card className="p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <div>
              <h2 className="text-base font-semibold text-ink dark:text-white">Validation checks</h2>
              <div className="mt-3 grid gap-3 text-sm text-slate-600 dark:text-slate-300">
                <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-mint-600" />Required columns detected</p>
                <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-mint-600" />Amounts and dates normalized</p>
                <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-mint-600" />Duplicate rows flagged before import</p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink dark:text-white">Import history</h2>
          <Button size="sm" variant="secondary" icon={<FileSpreadsheet className="h-4 w-4" />}>CSV template</Button>
        </div>
        <DataTable columns={columns} rows={uploads} />

        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink dark:text-white">Parsed data preview</h2>
          <Button size="sm" icon={<Plus className="h-4 w-4" />}>Import rows</Button>
        </div>
        <DataTable columns={previewColumns} rows={demoTransactions.slice(0, 7)} />
      </div>
      {toast ? <Toast message={toast} /> : null}
    </div>
  );
}
