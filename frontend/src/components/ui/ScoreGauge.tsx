import { cn } from "../../lib/cn";

export function ScoreGauge({ score, size = "lg" }: { score: number; size?: "sm" | "lg" }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  return (
    <div className={cn("relative grid place-items-center", size === "lg" ? "h-44 w-44" : "h-28 w-28")}>
      <svg viewBox="0 0 100 100" className="-rotate-90">
        <circle cx="50" cy="50" r={radius} stroke="currentColor" strokeWidth="9" fill="none" className="text-slate-100 dark:text-slate-800" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          stroke="url(#scoreGradient)"
          strokeWidth="9"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
        <defs>
          <linearGradient id="scoreGradient" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="55%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <p className={cn("font-semibold text-ink dark:text-white", size === "lg" ? "text-5xl" : "text-3xl")}>{score}</p>
        <p className="text-xs font-medium uppercase tracking-widest text-slate-500">Score</p>
      </div>
    </div>
  );
}
