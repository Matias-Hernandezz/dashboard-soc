import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import type { DataRange } from "@/lib/types";

export type ApiMeta = {
  generated_at: string;
  data_range: DataRange;
  git_commit: string;
};

type ApiMetaContextValue = {
  meta: ApiMeta | null;
  registerMeta: (meta: ApiMeta) => void;
};

const ApiMetaContext = createContext<ApiMetaContextValue | null>(null);

export function ApiMetaProvider({ children }: { children: ReactNode }) {
  const [meta, setMeta] = useState<ApiMeta | null>(null);

  const registerMeta = useCallback((next: ApiMeta) => {
    setMeta((prev) => {
      if (!prev) return next;
      const prevTs = new Date(prev.generated_at).getTime();
      const nextTs = new Date(next.generated_at).getTime();
      return nextTs >= prevTs ? next : prev;
    });
  }, []);

  const value = useMemo(() => ({ meta, registerMeta }), [meta, registerMeta]);

  return <ApiMetaContext.Provider value={value}>{children}</ApiMetaContext.Provider>;
}

export function useApiMeta() {
  const ctx = useContext(ApiMetaContext);
  if (!ctx) throw new Error("useApiMeta debe usarse dentro de ApiMetaProvider");
  return ctx;
}
