import { useState } from "react";
import { ArrowRight, Building2, Landmark, ShieldCheck, UploadCloud } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { UploadDropzone } from "../../components/ui/UploadDropzone";
import { useAuth } from "../../stores/auth";

const roles = [
  { key: "sme", label: "SME", icon: Building2, body: "Track score, upload data, and prepare credit reports." },
  { key: "lender", label: "Lender", icon: Landmark, body: "Review SME applications, risk signals, and decisions." },
  { key: "admin", label: "Admin", icon: ShieldCheck, body: "Manage users, configs, audit logs, and API usage." }
] as const;

export function OnboardingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState(user?.role ?? "sme");
  const [uploaded, setUploaded] = useState(false);

  return (
    <div className="min-h-screen bg-surface px-5 py-8 text-ink dark:bg-slate-950 dark:text-white">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-brand-700 dark:text-brand-100">Onboarding</p>
            <h1 className="mt-2 text-3xl font-semibold">Set up your financial health workspace</h1>
          </div>
          <Button onClick={() => navigate("/app/dashboard")} icon={<ArrowRight className="h-4 w-4" />}>Enter dashboard</Button>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          {roles.map((item) => (
            <button
              key={item.key}
              onClick={() => setRole(item.key)}
              className={`rounded-lg border p-5 text-left transition hover:-translate-y-1 ${role === item.key ? "border-brand-500 bg-cyan-50 shadow-glow dark:bg-cyan-500/10" : "border-line bg-white shadow-soft dark:border-slate-800 dark:bg-slate-900"}`}
            >
              <item.icon className="h-6 w-6 text-brand-600" />
              <h2 className="mt-4 text-lg font-semibold">{item.label}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{item.body}</p>
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <Card className="p-5">
            <h2 className="text-lg font-semibold">Company profile</h2>
            <div className="mt-5 grid gap-4">
              {[
                ["Company name", "Aurora Textiles"],
                ["Industry", "Manufacturing"],
                ["Company size", "42 employees"],
                ["Estimated annual revenue", "$1.84M"]
              ].map(([label, value]) => (
                <label key={label} className="block">
                  <span className="text-sm font-medium text-slate-600 dark:text-slate-300">{label}</span>
                  <input className="mt-2 h-11 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-brand-500 dark:border-slate-800 dark:bg-slate-950" defaultValue={value} />
                </label>
              ))}
            </div>
          </Card>

          <div>
            <UploadDropzone
              onFile={() => {
                setUploaded(true);
              }}
            />
            <div className="mt-4 rounded-lg border border-line bg-white p-4 text-sm text-slate-600 shadow-soft dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <div className="flex items-center gap-2 font-medium text-ink dark:text-white">
                <UploadCloud className="h-4 w-4 text-brand-600" />
                {uploaded ? "Demo file connected" : "Upload a CSV/XLSX/PDF or continue with seeded demo data"}
              </div>
              <p className="mt-2">The workspace includes 12 months of transactions, score history, reports, and lender applications.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
