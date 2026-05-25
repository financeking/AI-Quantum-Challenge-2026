import { ShieldCheck, ShieldAlert, ShieldX } from "lucide-react";
import { cn } from "../../lib/cn";

export function RiskBadge({ level }: { level: string }) {
  const low = level.toLowerCase().includes("low");
  const medium = level.toLowerCase().includes("medium");
  const Icon = low ? ShieldCheck : medium ? ShieldAlert : ShieldX;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
        low && "bg-emerald-50 text-mint-600 dark:bg-emerald-500/10",
        medium && "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
        !low && !medium && "bg-red-50 text-danger dark:bg-red-500/10"
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {level}
    </span>
  );
}
