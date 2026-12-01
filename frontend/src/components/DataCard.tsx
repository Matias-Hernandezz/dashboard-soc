import type { ReactNode } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type DataCardProps = {
  title: string;
  description?: string;
  isLoading?: boolean;
  error?: Error | null;
  isEmpty?: boolean;
  headerExtra?: ReactNode;
  className?: string;
  children: ReactNode;
  emptyLabel?: string;
};

export function DataCard({
  title,
  description,
  isLoading,
  error,
  isEmpty,
  headerExtra,
  className,
  children,
  emptyLabel = "sin datos",
}: DataCardProps) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <CardTitle>{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
        {headerExtra}
      </CardHeader>
      <CardContent className="flex min-h-[14rem] flex-1 flex-col justify-center">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Cargando…</p>
        ) : error ? (
          <p className="text-sm text-destructive" role="alert">
            {error.message || "Error al consultar la API"}
          </p>
        ) : isEmpty ? (
          <p className="text-center text-sm text-muted-foreground">{emptyLabel}</p>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}

type KpiCardProps = {
  label: string;
  value: string;
  hint?: string;
  isLoading?: boolean;
  error?: Error | null;
  headerExtra?: ReactNode;
};

export function KpiCard({ label, value, hint, isLoading, error, headerExtra }: KpiCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-1">
        <CardDescription className="text-[0.6875rem] font-medium uppercase tracking-[0.12em]">{label}</CardDescription>
        {headerExtra}
      </CardHeader>
      <CardContent className="pb-5">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">…</p>
        ) : error ? (
          <p className="text-sm text-destructive">Error</p>
        ) : (
          <>
            <p className="text-[1.75rem] font-semibold leading-none tracking-tight tabular-nums text-foreground">
              {value}
            </p>
            {hint ? <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
