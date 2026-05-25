import { useEffect, useMemo, useState } from "react";
import { api } from "../services/api";
import { revenueTrend } from "../services/demoData";
import type { Company, Forecast, HealthScore, RiskSignal, Transaction } from "../types";
import { useAuth } from "../stores/auth";

export function useDashboardData() {
  const { tokens } = useAuth();
  const token = tokens?.access_token ?? "";
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");
  const [score, setScore] = useState<HealthScore | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [signals, setSignals] = useState<RiskSignal[]>([]);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api.companies(token).then((items) => {
      if (!mounted) return;
      setCompanies(items);
      setSelectedCompanyId((current) => current || items[0]?.id || "");
    }).finally(() => setLoading(false));
    return () => {
      mounted = false;
    };
  }, [token]);

  useEffect(() => {
    if (!selectedCompanyId) return;
    let mounted = true;
    setLoading(true);
    Promise.all([
      api.latestScore(token, selectedCompanyId),
      api.transactions(token, selectedCompanyId),
      api.riskSignals(token, selectedCompanyId),
      api.forecast(token, selectedCompanyId)
    ])
      .then(([nextScore, nextTransactions, nextSignals, nextForecast]) => {
        if (!mounted) return;
        setScore(nextScore);
        setTransactions(nextTransactions);
        setSignals(nextSignals);
        setForecast(nextForecast);
      })
      .finally(() => setLoading(false));
    return () => {
      mounted = false;
    };
  }, [selectedCompanyId, token]);

  const company = useMemo(() => companies.find((item) => item.id === selectedCompanyId) ?? companies[0], [companies, selectedCompanyId]);

  return {
    token,
    loading,
    companies,
    company,
    selectedCompanyId,
    setSelectedCompanyId,
    score,
    setScore,
    transactions,
    signals,
    forecast,
    revenueTrend
  };
}
