import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { DataCard } from "@/components/DataCard";
import { PageIntro } from "@/components/layout/PageIntro";
import { Badge } from "@/components/ui/badge";
import { useSocQuery } from "@/hooks/useApiQuery";
import { api } from "@/lib/api";
import { CHART_COLORS } from "@/lib/chart-theme";
import { formatNumber, formatSeconds, formatUtcLabel } from "@/lib/format";
import type { ReactNode } from "react";

export function SaludPage() {
  const health = useSocQuery(["health-public"], api.health);
  const pipe = useSocQuery(["pipeline-salud"], () => api.pipelineSalud());

  const basic = health.data?.data;
  const p = pipe.data?.data;
  const series = p?.events_by_hour_last_24h?.map((row) => ({
    label: formatUtcLabel(row.hour).replace(" UTC", ""),
    event_count: row.event_count,
  }));

  const errorLabel =
    !p?.errors.available && p?.errors.message
      ? p.errors.message
      : (p?.errors.error_count_24h ?? 0) === 0
        ? "sin datos"
        : formatNumber(p!.errors.error_count_24h);

  return (
    <div className="flex flex-col gap-8">
      <PageIntro
        title="Salud del pipeline"
        description="Señales operativas de ingesta y errores de workflows."
      />

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        <DataCard title="API / DB" isLoading={health.isLoading} error={health.error} isEmpty={!basic}>
          {basic ? (
            <div className="flex flex-col gap-2 text-sm">
              <Row label="API" value={<Badge>{basic.status}</Badge>} />
              <Row
                label="PostgreSQL"
                value={
                  <Badge variant="secondary">
                    {basic.database === "not_checked" ? "no consultada" : basic.database}
                  </Badge>
                }
              />
            </div>
          ) : null}
        </DataCard>

        <DataCard title="Último evento (Wazuh)" isLoading={pipe.isLoading} error={pipe.error} isEmpty={!p?.last_wazuh_timestamp}>
          <p className="text-sm tabular-nums">{formatUtcLabel(p?.last_wazuh_timestamp)}</p>
        </DataCard>

        <DataCard title="Lag de ingesta" isLoading={pipe.isLoading} error={pipe.error} isEmpty={p?.ingest_lag_seconds == null}>
          <p className="text-2xl font-semibold tabular-nums">{formatSeconds(p?.ingest_lag_seconds ?? null)}</p>
          <p className="text-xs text-muted-foreground">now − último wazuh_timestamp</p>
        </DataCard>

        <DataCard title="Eventos (24 h)" isLoading={pipe.isLoading} error={pipe.error} isEmpty={p?.events_last_24h == null}>
          <p className="text-2xl font-semibold tabular-nums">{formatNumber(p?.events_last_24h ?? null)}</p>
        </DataCard>
      </div>

      <DataCard
        title="Errores de workflow (24 h)"
        description="soc_error_logs — siempre visible"
        isLoading={pipe.isLoading}
        error={pipe.error}
        isEmpty={false}
      >
        <div className="flex flex-col gap-2 text-sm">
          <p className="text-2xl font-semibold text-foreground">{errorLabel}</p>
          {p?.errors.last_error_at ? (
            <p className="text-xs text-muted-foreground">Último: {formatUtcLabel(p.errors.last_error_at)}</p>
          ) : (
            <p className="text-xs text-muted-foreground">sin datos</p>
          )}
        </div>
      </DataCard>

      <DataCard
        title="Eventos por hora (últimas 24 h)"
        isLoading={pipe.isLoading}
        error={pipe.error}
        isEmpty={!series?.length}
      >
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={series ?? []}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 16%)" />
            <XAxis dataKey="label" tick={{ fontSize: 9 }} interval="preserveStartEnd" />
            <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
            <Tooltip />
            <Bar dataKey="event_count" fill={CHART_COLORS[4]} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </DataCard>
    </div>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted-foreground">{label}</span>
      {value}
    </div>
  );
}
