import { CheckCircle2 } from "lucide-react";

export function Toast({ message }: { message: string }) {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-3 text-sm font-medium text-ink shadow-soft dark:border-slate-800 dark:bg-slate-900 dark:text-white">
      <CheckCircle2 className="h-4 w-4 text-mint-600" />
      {message}
    </div>
  );
}
