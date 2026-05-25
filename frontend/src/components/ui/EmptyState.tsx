import type { ReactNode } from "react";
import { FileSearch } from "lucide-react";
import { Button } from "./Button";

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="grid place-items-center rounded-lg border border-dashed border-line bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
      <FileSearch className="h-10 w-10 text-brand-600" />
      <h3 className="mt-4 text-base font-semibold text-ink dark:text-white">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">{body}</p>
      {action ? <div className="mt-5">{action}</div> : <Button className="mt-5">Create item</Button>}
    </div>
  );
}
