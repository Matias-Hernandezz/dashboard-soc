import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";

import { api } from "@/lib/api";

type AuthContextValue = {
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const session = useQuery({
    queryKey: ["auth", "session"],
    queryFn: () => api.checkSession(),
    retry: false,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

  const login = useCallback(
    async (username: string, password: string) => {
      await api.login(username, password);
      queryClient.setQueryData(["auth", "session"], { authenticated: true });
      void queryClient.invalidateQueries({ queryKey: ["auth", "session"] });
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    await api.logout();
    queryClient.setQueryData(["auth", "session"], { authenticated: false });
  }, [queryClient]);

  const value = useMemo(
    () => ({
      isAuthenticated: session.data?.authenticated === true,
      isLoading: session.isLoading,
      login,
      logout,
    }),
    [session.data, session.isLoading, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth requiere AuthProvider");
  return ctx;
}
