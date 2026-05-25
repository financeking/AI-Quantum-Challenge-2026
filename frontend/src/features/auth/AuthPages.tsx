import { FormEvent, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, BadgeDollarSign, CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { useAuth } from "../../stores/auth";
import type { Role } from "../../types";

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-surface text-ink dark:bg-slate-950 dark:text-white lg:grid-cols-[0.95fr_1.05fr]">
      <div className="flex flex-col justify-between px-6 py-6 lg:px-12">
        <Link to="/" className="flex items-center gap-2 text-sm font-semibold">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink text-white dark:bg-white dark:text-slate-950">
            <BadgeDollarSign className="h-4 w-4" />
          </span>
          SME Health Score
        </Link>
        <div className="mx-auto w-full max-w-md py-16">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">{subtitle}</p>
          {children}
        </div>
        <p className="text-xs text-slate-500">Demo accounts: admin@example.com, sme@example.com, lender@example.com</p>
      </div>
      <div className="relative hidden overflow-hidden bg-ink p-10 text-white lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(6,182,212,0.28),transparent_34%),radial-gradient(circle_at_75%_50%,rgba(16,185,129,0.18),transparent_30%)]" />
        <div className="relative flex h-full flex-col justify-end">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-cyan-100">
              <ShieldCheck className="h-3.5 w-3.5" />
              Fintech-grade demo workspace
            </p>
            <h2 className="mt-6 text-5xl font-semibold leading-tight">From scattered bank data to an explainable lending file.</h2>
            <div className="mt-8 grid gap-3">
              {["Score every SME with transparent components.", "Forecast 30/60/90-day cash risk scenarios.", "Give lenders one place for review, notes, and decisions."].map((item) => (
                <div key={item} className="flex items-center gap-3 rounded-lg bg-white/10 px-4 py-3">
                  <CheckCircle2 className="h-4 w-4 text-mint-500" />
                  <span className="text-sm text-slate-200">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, type = "text", value, onChange, placeholder }: { label: string; type?: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">{label}</span>
      <input
        className="mt-2 h-11 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 dark:border-slate-800 dark:bg-slate-900"
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}

export function LoginPage() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("sme@example.com");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await login(email, password);
      navigate("/app/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to monitor score, forecast cashflow, and prepare lender-ready evidence.">
      <Card className="mt-8 p-5">
        <form className="space-y-4" onSubmit={submit}>
          <Field label="Email" value={email} onChange={setEmail} />
          <Field label="Password" type="password" value={password} onChange={setPassword} />
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <Button className="w-full" loading={loading} icon={<ArrowRight className="h-4 w-4" />}>Login</Button>
        </form>
        <div className="mt-5 flex items-center justify-between text-sm">
          <Link className="text-brand-700 dark:text-brand-100" to="/forgot-password">Forgot password</Link>
          <Link className="text-slate-500" to="/register">Create account</Link>
        </div>
      </Card>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>("sme");
  const [fullName, setFullName] = useState("Demo Founder");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("password123");
  const [company, setCompany] = useState("New SME Co.");

  async function submit(event: FormEvent) {
    event.preventDefault();
    await register({ email, password, full_name: fullName, role, company_name: company });
    navigate("/onboarding");
  }

  return (
    <AuthShell title="Create your workspace" subtitle="Start with a company profile, then import data and calculate your first score.">
      <Card className="mt-8 p-5">
        <form className="space-y-4" onSubmit={submit}>
          <div className="grid grid-cols-3 gap-2">
            {(["sme", "lender", "admin"] as Role[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setRole(item)}
                className={`rounded-lg border px-3 py-2 text-sm font-medium capitalize transition ${role === item ? "border-brand-500 bg-cyan-50 text-brand-700 dark:bg-cyan-500/10 dark:text-brand-100" : "border-line text-slate-600 dark:border-slate-800 dark:text-slate-300"}`}
              >
                {item}
              </button>
            ))}
          </div>
          <Field label="Full name" value={fullName} onChange={setFullName} />
          <Field label="Work email" value={email} onChange={setEmail} placeholder="you@company.com" />
          <Field label="Password" type="password" value={password} onChange={setPassword} />
          <Field label="Company name" value={company} onChange={setCompany} />
          <Button className="w-full" loading={loading} icon={<ArrowRight className="h-4 w-4" />}>Create workspace</Button>
        </form>
        <p className="mt-5 text-sm text-slate-500">Already have an account? <Link className="text-brand-700 dark:text-brand-100" to="/login">Login</Link></p>
      </Card>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("sme@example.com");
  return (
    <AuthShell title="Reset access" subtitle="Generate a demo reset link and keep the workflow ready for email delivery.">
      <Card className="mt-8 p-5">
        <Field label="Email" value={email} onChange={setEmail} />
        <Link to="/reset-password">
          <Button className="mt-4 w-full" icon={<Mail className="h-4 w-4" />}>Send reset link</Button>
        </Link>
      </Card>
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const [token, setToken] = useState("demo-reset-token");
  const [password, setPassword] = useState("password123");
  return (
    <AuthShell title="Set new password" subtitle="Refresh credentials and return to the secure workspace.">
      <Card className="mt-8 p-5">
        <Field label="Reset token" value={token} onChange={setToken} />
        <Field label="New password" type="password" value={password} onChange={setPassword} />
        <Link to="/login">
          <Button className="mt-4 w-full">Update password</Button>
        </Link>
      </Card>
    </AuthShell>
  );
}

export function VerifyEmailPage() {
  return (
    <AuthShell title="Email verified" subtitle="Your account is ready for company onboarding and financial data import.">
      <Card className="mt-8 p-6 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-mint-600" />
        <p className="mt-4 text-sm text-slate-500">Verification complete for this demo workspace.</p>
        <Link to="/app/dashboard">
          <Button className="mt-5">Continue</Button>
        </Link>
      </Card>
    </AuthShell>
  );
}
