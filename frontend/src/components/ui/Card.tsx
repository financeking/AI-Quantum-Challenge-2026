import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-lg border border-line bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900", className)} {...props} />;
}

export function CardHeader({ title, eyebrow, action }: { title: string; eyebrow?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 dark:border-slate-800">
      <div>
        {eyebrow ? <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-100">{eyebrow}</p> : null}
        <h2 className="text-base font-semibold text-ink dark:text-white">{title}</h2>
      </div>
      {action}
    </div>
  );
}
