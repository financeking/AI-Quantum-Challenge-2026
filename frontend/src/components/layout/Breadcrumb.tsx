import { ChevronRight } from "lucide-react";

export function Breadcrumb({ items }: { items: string[] }) {
  return (
    <div className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400">
      {items.map((item, index) => (
        <span key={item} className="inline-flex items-center gap-1">
          {index > 0 ? <ChevronRight className="h-3.5 w-3.5" /> : null}
          <span className={index === items.length - 1 ? "font-medium text-ink dark:text-white" : ""}>{item}</span>
        </span>
      ))}
    </div>
  );
}
