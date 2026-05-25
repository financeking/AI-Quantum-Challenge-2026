import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage } from "./features/auth/AuthPages";
import { OnboardingPage } from "./features/onboarding/OnboardingPage";
import { LandingPage } from "./features/landing/LandingPage";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { ScorePage } from "./features/score/ScorePage";
import { UploadsPage } from "./features/uploads/UploadsPage";
import { TransactionsPage } from "./features/transactions/TransactionsPage";
import { CashflowPage } from "./features/cashflow/CashflowPage";
import { ReportsPage } from "./features/reports/ReportsPage";
import { LenderPage } from "./features/lender/LenderPage";
import { AdminPage } from "./features/admin/AdminPage";
import { SettingsPage } from "./features/settings/SettingsPage";
import { useAuth } from "./stores/auth";

function Protected({ children }: { children: JSX.Element }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/onboarding" element={<Protected><OnboardingPage /></Protected>} />
      <Route path="/app" element={<Protected><AppShell /></Protected>}>
        <Route index element={<Navigate to="/app/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="score" element={<ScorePage />} />
        <Route path="uploads" element={<UploadsPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="cashflow" element={<CashflowPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="lender" element={<LenderPage />} />
        <Route path="admin" element={<AdminPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}
