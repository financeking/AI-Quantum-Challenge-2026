import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useNavigate } from "react-router-dom";

const commands = [
  { label: "SME Dashboard", path: "/app/dashboard" },
  { label: "Health Score Detail", path: "/app/score" },
  { label: "Upload Financial Data", path: "/app/uploads" },
  { label: "Transactions", path: "/app/transactions" },
  { label: "Cashflow Forecast", path: "/app/cashflow" },
  { label: "Credit Readiness Report", path: "/app/reports" },
  { label: "Lender Portal", path: "/app/lender" },
  { label: "Admin Dashboard", path: "/app/admin" },
  { label: "Settings", path: "/app/settings" }
];

export function CommandMenu() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const filtered = useMemo(() => commands.filter((item) => item.label.toLowerCase().includes(query.toLowerCase())), [query]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/35 p-4 backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div className="mx-auto mt-24 max-w-xl overflow-hidden rounded-lg border border-line bg-white shadow-glow dark:border-slate-800 dark:bg-slate-900" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-line px-4 py-3 dark:border-slate-800">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 dark:text-white"
            placeholder="Search pages and actions"
          />
        </div>
        <div className="max-h-80 overflow-y-auto p-2 scrollbar-thin">
          {filtered.map((item) => (
            <button
              key={item.path}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-cyan-50 dark:text-slate-200 dark:hover:bg-slate-800"
              onClick={() => {
                navigate(item.path);
                setOpen(false);
              }}
            >
              {item.label}
              <span className="text-xs text-slate-400">Open</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
