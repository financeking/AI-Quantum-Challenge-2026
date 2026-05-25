import { useMemo, useState } from "react";
import { Edit3, Filter, Search } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { Modal } from "../../components/ui/Modal";
import { date, money } from "../../lib/format";
import type { Transaction } from "../../types";
import { useDashboardData } from "../../hooks/useDashboardData";

const categories = ["all", "revenue", "expense", "debt", "tax", "payroll", "inventory", "receivable", "payable"];

export function TransactionsPage() {
  const { transactions } = useDashboardData();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    return transactions.filter((item) => {
      const matchesQuery = `${item.description} ${item.counterparty}`.toLowerCase().includes(query.toLowerCase());
      const matchesCategory = category === "all" || item.category === category;
      return matchesQuery && matchesCategory;
    });
  }, [transactions, query, category]);

  const pageRows = filtered.slice((page - 1) * 12, page * 12);
  const totalPages = Math.max(1, Math.ceil(filtered.length / 12));

  const columns: Column<Transaction>[] = [
    { key: "date", header: "Date", render: (row) => date(row.posted_at) },
    { key: "description", header: "Description", render: (row) => <div><p className="font-medium text-ink dark:text-white">{row.description}</p><p className="text-xs text-slate-500">{row.counterparty}</p></div> },
    { key: "amount", header: "Amount", render: (row) => <span className={row.direction === "inflow" ? "text-mint-600" : "text-slate-700 dark:text-slate-200"}>{row.direction === "inflow" ? "+" : "-"}{money(row.amount, false)}</span> },
    { key: "category", header: "Category", render: (row) => <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold capitalize dark:bg-slate-800">{row.category}</span> },
    { key: "ai", header: "AI suggested", render: (row) => <span className="capitalize">{row.ai_category} <span className="text-xs text-slate-400">{Math.round(row.confidence * 100)}%</span></span> },
    { key: "action", header: "", render: (row) => <Button variant="ghost" size="icon" onClick={() => setSelected(row)} icon={<Edit3 className="h-4 w-4" />}>Edit</Button> }
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
          <Search className="h-4 w-4 text-slate-400" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} className="w-full bg-transparent text-sm outline-none" placeholder="Search transactions" />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-thin">
          <Filter className="h-4 w-4 text-slate-400" />
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => {
                setCategory(item);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-2 text-sm font-medium capitalize transition ${category === item ? "bg-ink text-white dark:bg-white dark:text-slate-950" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <DataTable columns={columns} rows={pageRows} />
      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>{filtered.length} transactions</span>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
          <span>Page {page} of {totalPages}</span>
          <Button variant="secondary" size="sm" disabled={page === totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button>
        </div>
      </div>

      <Modal open={Boolean(selected)} title="Edit transaction category" onClose={() => setSelected(null)}>
        {selected ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-500">{selected.description}</p>
            <select className="h-11 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950" defaultValue={selected.category}>
              {categories.filter((item) => item !== "all").map((item) => <option key={item}>{item}</option>)}
            </select>
            <Button className="w-full" onClick={() => setSelected(null)}>Save category</Button>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
