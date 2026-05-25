import { ArrowUpRight, RefreshCw } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { RiskBadge } from "../../components/ui/RiskBadge";
import { ScoreGauge } from "../../components/ui/ScoreGauge";
import { api } from "../../services/api";
import { percent } from "../../lib/format";
import { useDashboardData } from "../../hooks/useDashboardData";

export function ScorePage() {
  const { token, company, score, setScore } = useDashboardData();
  const currentScore = score?.score ?? 87;
  const components = score?.components ?? [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">{company?.name ?? "Aurora Textiles"}</p>
              <h2 className="mt-1 text-xl font-semibold text-ink dark:text-white">Health Score</h2>
            </div>
            {score ? <RiskBadge level={score.risk_level} /> : null}
          </div>
          <div className="mt-6 grid place-items-center">
            <ScoreGauge score={currentScore} />
          </div>
          <p className="mt-5 text-sm leading-6 text-slate-500 dark:text-slate-400">{score?.summary}</p>
          <Button
            className="mt-5 w-full"
            icon={<RefreshCw className="h-4 w-4" />}
            onClick={async () => {
              if (company) setScore(await api.calculateScore(token, company.id));
            }}
          >
            Recalculate
          </Button>
        </Card>

        <div className="grid gap-4 md:grid-cols-2">
          {components.map((component) => (
            <Card key={component.key} className="p-5 transition hover:-translate-y-1 hover:border-brand-500/40">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-slate-500">{percent(component.weight)} weight</p>
                  <h3 className="mt-1 text-lg font-semibold text-ink dark:text-white">{component.label}</h3>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-semibold text-ink dark:text-white">{component.score}</p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold capitalize text-mint-600">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    {component.trend}
                  </span>
                </div>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div className="h-full rounded-full bg-gradient-to-r from-mint-500 via-brand-500 to-amberx transition-all duration-700" style={{ width: `${component.score}%` }} />
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-500 dark:text-slate-400">{component.explanation}</p>
              <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-600 dark:bg-slate-950 dark:text-slate-300">
                {component.recommendation}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
