"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import api from "@/lib/api";
import { tokenStore } from "@/lib/tokens";
import { isOfflineError, setOfflineMode } from "@/lib/services";
import { hasPermission as checkPermission } from "@/lib/permissions";
import type { LoginResponse, Permission, User } from "@/types";

/** Every permission in the system — granted to the offline demo admin. */
const ALL_PERMISSIONS: Permission[] = [
  "users:read", "users:write", "users:delete",
  "contacts:read", "contacts:write", "contacts:delete",
  "deals:read", "deals:write", "deals:delete",
  "reports:read", "analytics:read", "audit:read",
  "hr:read", "hr:write", "hr:delete",
  "inventory:read", "inventory:write", "inventory:delete",
  "finance:read", "finance:write", "finance:delete",
];

const DEMO_TOKEN = "offline-demo-token";

function buildDemoUser(): User {
  return {
    id: "demo-admin",
    name: "Demo Admin",
    email: "demo@novacrm.io",
    role: "ADMIN",
    permissions: ALL_PERMISSIONS,
  };
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  hasPermission: (perm: Permission | Permission[]) => boolean;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    const { data } = await api.get<{ user: User }>("/auth/me");
    setUser(data.user);
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      await fetchMe();
    } catch (err) {
      // Tolerate an unreachable backend: keep whoever is signed in (demo or
      // last-known user) rather than logging out on a transient outage.
      if (isOfflineError(err)) {
        setOfflineMode(true);
        return;
      }
      setUser(null);
    }
  }, [fetchMe]);

  // Bootstrap session from stored token on mount.
  useEffect(() => {
    let active = true;
    async function bootstrap() {
      if (!tokenStore.getAccess()) {
        if (active) setLoading(false);
        return;
      }
      try {
        await fetchMe();
      } catch (err) {
        // Only bootstrap into demo mode when a token already exists (checked
        // above) AND the failure is a backend-unreachable error. A real auth
        // failure clears the session as usual.
        if (isOfflineError(err)) {
          setOfflineMode(true);
          if (active) setUser(buildDemoUser());
        } else {
          tokenStore.clear();
          if (active) setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, [fetchMe]);

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const { data } = await api.post<LoginResponse>("/auth/login", {
          email,
          password,
        });
        tokenStore.set(data.accessToken, data.refreshToken);
        setUser(data.user);
        return data.user;
      } catch (err) {
        // Backend down → drop into a fully-permissioned demo admin so the app
        // stays explorable. A real 401 (invalid credentials) still surfaces.
        if (isOfflineError(err)) {
          setOfflineMode(true);
          const demo = buildDemoUser();
          tokenStore.set(DEMO_TOKEN, DEMO_TOKEN);
          setUser(demo);
          return demo;
        }
        throw err;
      }
    },
    []
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      await api.post("/auth/register", { name, email, password });
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // ignore network/logout errors — clear locally regardless
    } finally {
      tokenStore.clear();
      setUser(null);
    }
  }, []);

  const hasPermission = useCallback(
    (perm: Permission | Permission[]) => {
      if (!user) return false;
      return checkPermission(user.permissions, perm);
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      refreshMe,
      hasPermission,
    }),
    [user, loading, login, register, logout, refreshMe, hasPermission]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
