import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

import type { DateRangeParams } from "@/lib/types";

export type DateRangeState = {
  fromUtc: string | undefined;
  toUtc: string | undefined;
};

type DateRangeContextValue = {
  range: DateRangeState;
  setRange: (next: DateRangeState) => void;
  queryParams: DateRangeParams;
};

const DateRangeContext = createContext<DateRangeContextValue | null>(null);

export function DateRangeProvider({ children }: { children: ReactNode }) {
  const [range, setRange] = useState<DateRangeState>({ fromUtc: undefined, toUtc: undefined });

  const queryParams = useMemo<DateRangeParams>(
    () => ({
      from: range.fromUtc,
      to: range.toUtc,
    }),
    [range.fromUtc, range.toUtc],
  );

  const value = useMemo(() => ({ range, setRange, queryParams }), [range, queryParams]);

  return <DateRangeContext.Provider value={value}>{children}</DateRangeContext.Provider>;
}

export function useDateRange() {
  const ctx = useContext(DateRangeContext);
  if (!ctx) throw new Error("useDateRange debe usarse dentro de DateRangeProvider");
  return ctx;
}
