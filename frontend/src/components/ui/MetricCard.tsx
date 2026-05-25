import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Card } from "./Card";
import { cn } from "../../lib/cn";

export function MetricCard({
  label,
  value,
  detail,
  trend,
  icon,
  tone = "neutral"
}: {
  label: string;
  value: string;
  detail?: string;
  trend?: number;
  icon?: ReactNode;
  tone?: "neutral" | "good" | "warn" | "bad";
}) {
  return (
    <Card className="p-4 transition hover:-translate-y-1 hover:border-brand-500/40">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 truncate text-2xl font-semibold text-ink dark:text-white">{value}</p>
        </div>
        <div
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-lg",
            tone === "good" && "bg-emerald-50 text-mint-600 dark:bg-emerald-500/10",
            tone === "warn" && "bg-amber-50 text-amber-600 dark:bg-amber-500/10",
            tone === "bad" && "bg-red-50 text-danger dark:bg-red-500/10",
            tone === "neutral" && "bg-cyan-50 text-brand-600 dark:bg-cyan-500/10"
          )}
        >
          {icon}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 text-sm">
        <span className="text-slate-500 dark:text-slate-400">{detail}</span>
        {typeof trend === "number" ? (
          <span className={cn("inline-flex items-center gap-1 font-medium", trend >= 0 ? "text-mint-600" : "text-danger")}>
            {trend >= 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
            {Math.abs(trend)}%
          </span>
        ) : null}
      </div>
    </Card>
  );
}
