import { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import { cn } from "../../lib/cn";

export function UploadDropzone({ onFile }: { onFile: (file: File) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  return (
    <button
      type="button"
      onClick={() => inputRef.current?.click()}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file) onFile(file);
      }}
      className={cn(
        "flex min-h-64 w-full flex-col items-center justify-center rounded-lg border border-dashed border-line bg-white p-8 text-center transition dark:border-slate-800 dark:bg-slate-900",
        dragging && "border-brand-500 bg-cyan-50 dark:bg-cyan-500/10"
      )}
    >
      <input ref={inputRef} className="hidden" type="file" accept=".csv,.xlsx,.xls,.pdf" onChange={(event) => event.target.files?.[0] && onFile(event.target.files[0])} />
      <span className="grid h-14 w-14 place-items-center rounded-lg bg-cyan-50 text-brand-600 dark:bg-cyan-500/10">
        <UploadCloud className="h-7 w-7" />
      </span>
      <span className="mt-5 text-base font-semibold text-ink dark:text-white">Upload financial data</span>
      <span className="mt-2 text-sm text-slate-500 dark:text-slate-400">CSV, XLSX, or PDF bank statements and invoices</span>
    </button>
  );
}
