import { Copy, KeyRound, Lock, Plus, Shield, Users } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Toast } from "../../components/ui/Toast";
import { useAuth } from "../../stores/auth";

const settingNav = [
  { label: "Profile", icon: Users },
  { label: "Company settings", icon: Shield },
  { label: "Billing mock", icon: Copy },
  { label: "API keys", icon: KeyRound },
  { label: "Security", icon: Lock }
];

export function SettingsPage() {
  const { user } = useAuth();
  const [toast, setToast] = useState("");
  const [keys, setKeys] = useState([{ id: "key-1", name: "Lender sandbox", prefix: "smehs_nP91xK", created: "Today" }]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[320px_1fr] animate-fade-in">
      <div className="space-y-4">
        {settingNav.map(({ label, icon: Icon }) => (
          <button key={label} className="flex w-full items-center gap-3 rounded-lg border border-line bg-white px-4 py-3 text-left text-sm font-medium shadow-soft transition hover:border-brand-500/40 dark:border-slate-800 dark:bg-slate-900">
            <Icon className="h-4 w-4 text-brand-600" />
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        <Card className="p-5">
          <h2 className="text-lg font-semibold text-ink dark:text-white">Profile</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="text-sm text-slate-500">Full name</span>
              <input className="mt-2 h-11 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950" defaultValue={user?.full_name} />
            </label>
            <label className="block">
              <span className="text-sm text-slate-500">Email</span>
              <input className="mt-2 h-11 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none dark:border-slate-800 dark:bg-slate-950" defaultValue={user?.email} />
            </label>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-ink dark:text-white">Team members</h2>
              <p className="mt-1 text-sm text-slate-500">Invite finance operators, advisors, and lending partners.</p>
            </div>
            <Button size="sm" icon={<Plus className="h-4 w-4" />}>Invite</Button>
          </div>
          <div className="mt-5 grid gap-3">
            {["Linh Tran - Owner", "Maya Patel - Lender reviewer", "Avery Nguyen - Admin"].map((item) => (
              <div key={item} className="flex items-center justify-between rounded-lg border border-line px-4 py-3 text-sm dark:border-slate-800">
                <span>{item}</span>
                <span className="text-slate-400">Active</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-ink dark:text-white">API keys</h2>
              <p className="mt-1 text-sm text-slate-500">Scoped partner keys for bank and fintech integrations.</p>
            </div>
            <Button
              size="sm"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setKeys((items) => [{ id: crypto.randomUUID(), name: "Partner integration", prefix: "smehs_newKey", created: "Just now" }, ...items]);
                notify("API key created");
              }}
            >
              New key
            </Button>
          </div>
          <div className="mt-5 grid gap-3">
            {keys.map((key) => (
              <div key={key.id} className="flex items-center justify-between rounded-lg border border-line px-4 py-3 text-sm dark:border-slate-800">
                <div>
                  <p className="font-medium text-ink dark:text-white">{key.name}</p>
                  <p className="text-xs text-slate-500">{key.prefix}... created {key.created}</p>
                </div>
                <Button variant="ghost" size="icon" icon={<Copy className="h-4 w-4" />} onClick={() => notify("Key prefix copied")}>Copy</Button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-lg font-semibold text-ink dark:text-white">Security</h2>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {["Refresh token rotation", "Company-level authorization", "Audit log retention", "Rate limiting"].map((item) => (
              <div key={item} className="rounded-lg bg-slate-50 p-4 text-sm dark:bg-slate-950">
                <Shield className="h-4 w-4 text-mint-600" />
                <p className="mt-2 font-medium">{item}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
      {toast ? <Toast message={toast} /> : null}
    </div>
  );
}
