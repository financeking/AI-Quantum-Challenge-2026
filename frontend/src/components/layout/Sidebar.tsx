import {
  Activity,
  BadgeDollarSign,
  Building2,
  FileBarChart2,
  Gauge,
  Home,
  KeyRound,
  Landmark,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Upload,
  WalletCards
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "../../lib/cn";

const nav = [
  { label: "Dashboard", path: "/app/dashboard", icon: LayoutDashboard },
  { label: "Health Score", path: "/app/score", icon: Gauge },
  { label: "Upload Data", path: "/app/uploads", icon: Upload },
  { label: "Transactions", path: "/app/transactions", icon: WalletCards },
  { label: "Cashflow", path: "/app/cashflow", icon: Activity },
  { label: "Reports", path: "/app/reports", icon: FileBarChart2 },
  { label: "Lender", path: "/app/lender", icon: Landmark },
  { label: "Admin", path: "/app/admin", icon: ShieldCheck },
  { label: "Settings", path: "/app/settings", icon: Settings }
];

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-line bg-white/90 px-4 py-5 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90 lg:block">
      <NavLink to="/" className="flex items-center gap-3 px-2">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-ink text-white dark:bg-white dark:text-slate-950">
          <BadgeDollarSign className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-semibold text-ink dark:text-white">SME Health Score</p>
          <p className="text-xs text-slate-500">Financial risk OS</p>
        </div>
      </NavLink>

      <nav className="mt-8 space-y-1">
        {nav.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
                isActive ? "bg-cyan-50 text-brand-700 dark:bg-cyan-500/10 dark:text-brand-100" : "text-slate-600 hover:bg-slate-100 hover:text-ink dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white"
              )
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="absolute bottom-5 left-4 right-4 rounded-lg border border-line bg-surface p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink dark:text-white">
          <Building2 className="h-4 w-4 text-brand-600" />
          Partner API
        </div>
        <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">Bank and fintech integrations are ready with scoped API keys.</p>
        <NavLink to="/app/settings" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 dark:text-brand-100">
          <KeyRound className="h-3.5 w-3.5" />
          Manage keys
        </NavLink>
      </div>
    </aside>
  );
}

export function MobileNav() {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-line bg-white/95 px-2 py-2 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/95 lg:hidden">
      {nav.slice(0, 5).map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          className={({ isActive }) => cn("grid place-items-center gap-1 rounded-lg py-2 text-[11px]", isActive ? "text-brand-700 dark:text-brand-100" : "text-slate-500")}
        >
          <item.icon className="h-4 w-4" />
          {item.label.split(" ")[0]}
        </NavLink>
      ))}
    </div>
  );
}
