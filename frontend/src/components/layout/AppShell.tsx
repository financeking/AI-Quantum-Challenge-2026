import { Outlet } from "react-router-dom";
import { CommandMenu } from "./CommandMenu";
import { MobileNav, Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell() {
  return (
    <div className="min-h-screen bg-surface text-ink dark:bg-slate-950 dark:text-slate-100">
      <Sidebar />
      <div className="lg:pl-72">
        <Topbar />
        <main className="px-4 pb-24 pt-5 lg:px-8">
          <Outlet />
        </main>
      </div>
      <MobileNav />
      <CommandMenu />
    </div>
  );
}
