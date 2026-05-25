import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "../services/api";
import type { Role, Tokens, User } from "../types";

type AuthContextValue = {
  user: User | null;
  tokens: Tokens | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { email: string; password: string; full_name: string; role: Role; company_name?: string }) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = "smehs.tokens";
const USER_KEY = "smehs.user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  });
  const [tokens, setTokens] = useState<Tokens | null>(() => {
    const raw = localStorage.getItem(TOKEN_KEY);
    return raw ? (JSON.parse(raw) as Tokens) : null;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!tokens) return;
    void api.me(tokens.access_token).then(setUser).catch(() => undefined);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      tokens,
      loading,
      async login(email, password) {
        setLoading(true);
        try {
          const response = await api.login(email, password);
          setUser(response.user);
          setTokens(response.tokens);
          localStorage.setItem(USER_KEY, JSON.stringify(response.user));
          localStorage.setItem(TOKEN_KEY, JSON.stringify(response.tokens));
        } finally {
          setLoading(false);
        }
      },
      async register(input) {
        setLoading(true);
        try {
          const response = await api.register(input);
          setUser(response.user);
          setTokens(response.tokens);
          localStorage.setItem(USER_KEY, JSON.stringify(response.user));
          localStorage.setItem(TOKEN_KEY, JSON.stringify(response.tokens));
        } finally {
          setLoading(false);
        }
      },
      logout() {
        setUser(null);
        setTokens(null);
        localStorage.removeItem(USER_KEY);
        localStorage.removeItem(TOKEN_KEY);
      }
    }),
    [user, tokens, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
