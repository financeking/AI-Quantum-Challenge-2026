import { Bell, LogOut, Search } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../stores/auth";
import { Button } from "../ui/Button";
import { ThemeToggle } from "./ThemeToggle";
import { Breadcrumb } from "./Breadcrumb";

function pageTitle(pathname: string) {
  const key = pathname.split("/").pop() || "dashboard";
  return key.charAt(0).toUpperCase() + key.slice(1).replace("-", " ");
}

export function Topbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/85 px-4 py-3 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/85 lg:px-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Breadcrumb items={["Workspace", pageTitle(location.pathname)]} />
          <h1 className="mt-1 text-xl font-semibold text-ink dark:text-white">{pageTitle(location.pathname)}</h1>
        </div>
        <div className="hidden min-w-80 items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm text-slate-400 dark:border-slate-800 dark:bg-slate-900 md:flex">
          <Search className="h-4 w-4" />
          <span>Search or press Cmd K</span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" icon={<Bell className="h-4 w-4" />}>
            Notifications
          </Button>
          <ThemeToggle />
          <div className="hidden items-center gap-3 rounded-lg border border-line bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900 sm:flex">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-cyan-50 text-sm font-semibold text-brand-700 dark:bg-cyan-500/10 dark:text-brand-100">
              {user?.full_name?.slice(0, 1) ?? "S"}
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold text-ink dark:text-white">{user?.full_name ?? "Demo User"}</p>
              <p className="text-xs capitalize text-slate-500">{user?.role ?? "sme"}</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={logout} icon={<LogOut className="h-4 w-4" />}>
            Logout
          </Button>
        </div>
      </div>
    </header>
  );
}
