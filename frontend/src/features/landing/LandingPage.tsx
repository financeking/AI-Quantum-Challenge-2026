import { ArrowRight, BadgeCheck, Banknote, BarChart3, CheckCircle2, LockKeyhole, ShieldCheck, Sparkles, UploadCloud } from "lucide-react";
import { Link } from "react-router-dom";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { Button } from "../../components/ui/Button";
import { RiskBadge } from "../../components/ui/RiskBadge";
import { ScoreGauge } from "../../components/ui/ScoreGauge";
import { revenueTrend } from "../../services/demoData";

const sections = [
  ["Pain points", "SMEs apply for credit with scattered statements, weak visibility, and no early warning system."],
  ["How it works", "Connect data, classify transactions, calculate explainable score, and produce lender-ready reports."],
  ["For SMEs", "Know risk before lenders do and improve cashflow readiness before applying."],
  ["For lenders", "Review score, signals, forecasts, notes, and decision history in one operating portal."],
  ["Security", "JWT auth, role controls, audit logs, API keys, rate limits, and company-level authorization."]
];

const heroMetrics = [
  { label: "Cash runway", value: "92 days", icon: ShieldCheck },
  { label: "Debt pressure", value: "18%", icon: BarChart3 },
  { label: "Data imported", value: "286 rows", icon: UploadCloud }
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-[#f6f8fb] text-ink dark:bg-slate-950 dark:text-white">
      <header className="fixed left-0 right-0 top-0 z-30 border-b border-white/40 bg-white/70 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/70">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink text-white dark:bg-white dark:text-slate-950">
              <Banknote className="h-4 w-4" />
            </span>
            SME Health Score
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-slate-600 dark:text-slate-300 md:flex">
            <a href="#pricing">Pricing</a>
            <a href="#security">Security</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login">
              <Button variant="ghost">Login</Button>
            </Link>
            <Link to="/register">
              <Button icon={<ArrowRight className="h-4 w-4" />}>Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden pt-24">
        <div className="absolute inset-0 opacity-70" aria-hidden>
          <div className="absolute left-1/2 top-20 h-[520px] w-[980px] -translate-x-1/2 rounded-[48px] bg-white shadow-glow dark:bg-slate-900" />
          <div className="absolute inset-x-0 top-0 h-[760px] bg-[radial-gradient(circle_at_50%_15%,rgba(6,182,212,0.16),transparent_34%),linear-gradient(180deg,rgba(16,185,129,0.08),transparent_72%)]" />
        </div>
        <div className="relative mx-auto grid min-h-[760px] max-w-7xl grid-cols-1 items-center gap-10 px-5 pb-24 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="max-w-3xl animate-slide-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-200 bg-white/80 px-3 py-1 text-xs font-semibold text-brand-700 shadow-sm dark:border-cyan-500/20 dark:bg-slate-900 dark:text-brand-100">
              <Sparkles className="h-3.5 w-3.5" />
              Fintech risk intelligence for growing SMEs
            </span>
            <h1 className="mt-6 max-w-4xl text-5xl font-semibold leading-[1.02] text-ink dark:text-white md:text-7xl">
              Know your SME’s financial health before lenders do.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600 dark:text-slate-300">
              Score cashflow resilience, detect early warning signals, and generate lender-ready credit reports from transaction data.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register">
                <Button size="lg" icon={<ArrowRight className="h-4 w-4" />}>Get started</Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="secondary">Request demo</Button>
              </Link>
            </div>
          </div>

          <div className="animate-fade-in rounded-lg border border-white/70 bg-white/80 p-4 shadow-glow backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/80">
            <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
              <div className="rounded-lg border border-line bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
                <ScoreGauge score={87} />
                <div className="mt-4 flex items-center justify-between">
                  <RiskBadge level="Low Risk" />
                  <span className="text-xs font-medium text-mint-600">+6.4%</span>
                </div>
              </div>
              <div className="rounded-lg border border-line bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">Revenue and cashflow</p>
                    <p className="text-xs text-slate-500">12-month operating view</p>
                  </div>
                  <BadgeCheck className="h-5 w-5 text-mint-600" />
                </div>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenueTrend}>
                      <defs>
                        <linearGradient id="landingRevenue" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <Area type="monotone" dataKey="revenue" stroke="#06b6d4" fill="url(#landingRevenue)" strokeWidth={3} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {heroMetrics.map(({ label, value, icon: Icon }) => (
                <div key={label} className="rounded-lg border border-line bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
                  <Icon className="h-4 w-4 text-brand-600" />
                  <p className="mt-3 text-sm text-slate-500">{label}</p>
                  <p className="text-xl font-semibold">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <main className="relative mx-auto max-w-7xl px-5 pb-20">
        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {sections.map(([title, body]) => (
            <div key={title} className="rounded-lg border border-line bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
              <CheckCircle2 className="h-5 w-5 text-mint-600" />
              <h2 className="mt-4 text-base font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{body}</p>
            </div>
          ))}
        </section>

        <section className="mt-16 grid gap-6 lg:grid-cols-3">
          {[
            ["Health Score explanation", "Weighted score across revenue stability, cashflow strength, debt burden, payment discipline, growth quality, and customer concentration."],
            ["Pricing", "Starter for SMEs, Growth for accounting firms, and Risk API for banks and fintech lending teams."],
            ["FAQ", "Use demo accounts, upload mock data, calculate score, generate report, and review SME applications end to end."]
          ].map(([title, body]) => (
            <div id={title === "Pricing" ? "pricing" : title === "FAQ" ? "faq" : undefined} key={title} className="rounded-lg border border-line bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-semibold">{title}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{body}</p>
            </div>
          ))}
        </section>

        <section id="security" className="mt-16 rounded-lg border border-line bg-ink p-8 text-white shadow-soft dark:border-slate-800">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-semibold">Security and governance ready for fintech pilots.</h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">JWT rotation, role controls, company authorization, audit logs, rate limiting, API keys, and a clean path to model governance.</p>
            </div>
            <Link to="/register">
              <Button variant="secondary" icon={<ArrowRight className="h-4 w-4" />}>Start demo</Button>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
