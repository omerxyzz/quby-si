import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "../lib/api";
import { track, identifyUser } from "../lib/analytics";
import type { AuthConfig, User } from "../lib/types";

interface AuthState {
  user: User | null;
  loading: boolean;
  config: AuthConfig | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<string>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  updateUser: (patch: Partial<User>) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<AuthConfig | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await api.get<{ user: User }>("/auth/me");
      setUser(data.user);
      identifyUser(data.user?.id ?? null);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await refresh();
      try {
        setConfig(await api.get<AuthConfig>("/auth/config"));
      } catch {
        setConfig({ googleEnabled: false, smtpConfigured: false });
      }
      setLoading(false);
    })();
  }, [refresh]);

  // Tercih edilen temayı uygula (girişte sunucudan gelir).
  useEffect(() => {
    const theme = user?.prefs.theme;
    const root = document.documentElement;
    if (theme === "koyu") root.dataset.theme = "dark";
    else if (theme === "sistem") {
      const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (dark) root.dataset.theme = "dark";
      else delete root.dataset.theme;
    } else {
      delete root.dataset.theme;
    }
  }, [user?.prefs.theme]);

  const login = useCallback(async (email: string, password: string) => {
    await api.post("/auth/login", { email, password });
    track("login_success");
    await refresh();
  }, [refresh]);

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await api.post<{ message: string }>("/auth/register", {
        name,
        email,
        password,
      });
      return res.message;
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      setUser(null);
    }
  }, []);

  const updateUser = useCallback((patch: Partial<User>) => {
    setUser((current) => (current ? { ...current, ...patch } : current));
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, config, login, register, logout, refresh, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth, AuthProvider içinde kullanılmalı");
  return ctx;
}
