import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { DataCard, KpiCard } from "@/components/DataCard";
import { MttaMttrHelp } from "@/components/MttaMttrHelp";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useSocQuery } from "@/hooks/useApiQuery";
import { api } from "@/lib/api";
import { CHART_COLORS } from "@/lib/chart-theme";
import { formatNumber, formatPercent, formatSeconds, formatUtcLabel } from "@/lib/format";
import { CampaignTimeline } from "@/components/CampaignTimeline";
import { PageIntro } from "@/components/layout/PageIntro";
import { WorldMapCard } from "@/components/WorldMapCard";
import { cn } from "@/lib/utils";

function StatsRow({
  median,
  p95,
  max,
}: {
  median: number | null | undefined;
  p95: number | null | undefined;
  max: number | null | undefined;
}) {
  return (
    <dl className="grid grid-cols-3 gap-2 text-center text-sm">
      <div>
        <dt className="text-xs text-muted-foreground">Mediana</dt>
        <dd className="font-medium tabular-nums">{formatSeconds(median ?? null)}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">P95</dt>
        <dd className="font-medium tabular-nums">{formatSeconds(p95 ?? null)}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted-foreground">Máx</dt>
        <dd className="font-medium tabular-nums">{formatSeconds(max ?? null)}</dd>
      </div>
    </dl>
  );
}

function Block({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn(className)}>{children}</div>;
}

export function ResumenPage() {
  const kpis = useSocQuery(["kpis"], api.kpis);
  const mtta = useSocQuery(["mtta-mttr"], api.mttaMttr);
  const byHour = useSocQuery(["events-by-hour"], api.eventsByHour);
  const byLevel = useSocQuery(["events-by-level"], api.eventsByLevel);
  const rules = useSocQuery(["rules-top"], api.rulesTop);
  const ips = useSocQuery(["ips-top"], api.ipsTop);
  const countries = useSocQuery(["countries"], api.countries);
  const reputation = useSocQuery(["reputation"], api.reputationDistribution);
  const incidents = useSocQuery(["incidents-status"], api.incidentsByStatus);
  const latency = useSocQuery(["latency"], api.latency);

  const k = kpis.data?.data;
  const m = mtta.data?.data;

  const hourSeries =
    byHour.data?.data?.map((row) => ({
      label: formatUtcLabel(row.hour, row.hour).replace(" UTC", ""),
      event_count: row.event_count,
    })) ?? [];

  const levelSeries = byLevel.data?.data ?? [];
  const ruleSeries =
    rules.data?.data?.map((r) => ({
      name: r.rule_id ? `Regla ${r.rule_id}` : "—",
      event_count: r.event_count,
      description: r.rule_description ?? "",
    })) ?? [];
  const countrySeries = countries.data?.data ?? [];
  const repSeries = reputation.data?.data ?? [];
  const incSeries = incidents.data?.data ?? [];
  const lat = latency.data?.data;

  const gridStroke = "hsl(220 14% 18%)";

  return (
    <div className="flex flex-col gap-8">
      <PageIntro
        title="Resumen operativo"
        description="Métricas del pipeline en el rango UTC seleccionado."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Indicadores principales">
        <KpiCard
          label="Eventos totales"
          value={k?.total_events === null || k?.total_events === undefined ? "sin datos" : formatNumber(k.total_events)}
          isLoading={kpis.isLoading}
          error={kpis.error}
        />
        <KpiCard
          label="Nivel ≥ 10"
          value={
            k?.events_level_gte_10 === null || k?.events_level_gte_10 === undefined
              ? "sin datos"
              : formatNumber(k.events_level_gte_10)
          }
          isLoading={kpis.isLoading}
          error={kpis.error}
        />
        <KpiCard
          label="Incidentes activos"
          value={
            k?.active_incidents === null || k?.active_incidents === undefined
              ? "sin datos"
              : formatNumber(k.active_incidents)
          }
          isLoading={kpis.isLoading}
          error={kpis.error}
        />
        <KpiCard
          label="Enriquecimiento (IP pública)"
          value={formatPercent(k?.enrichment_rate_public_ip ?? null)}
          hint={`Sobre el total de eventos: ${formatPercent(k?.enrichment_rate ?? null)}. Los eventos sin IP de origen no se enriquecen.`}
          isLoading={kpis.isLoading}
          error={kpis.error}
        />
        <KpiCard
          label="MTTA (mediana)"
          value={formatSeconds(m?.mtta?.median_seconds ?? null)}
          headerExtra={<MttaMttrHelp variant="mtta" />}
          isLoading={mtta.isLoading}
          error={mtta.error}
        />
        <KpiCard
          label="MTTR (mediana)"
          value={formatSeconds(m?.mttr?.median_seconds ?? null)}
          headerExtra={<MttaMttrHelp variant="mttr" />}
          isLoading={mtta.isLoading}
          error={mtta.error}
        />
      </section>

      <Tabs defaultValue="operacion" className="w-full space-y-6">
        <TabsList className="grid w-full max-w-lg grid-cols-2">
          <TabsTrigger value="operacion">Operación</TabsTrigger>
          <TabsTrigger value="riesgo">Origen y riesgo</TabsTrigger>
        </TabsList>

        <TabsContent value="operacion" className="mt-0 space-y-5">
          <Block className="grid gap-5 lg:grid-cols-2">
        <DataCard
          title="MTTA / MTTR"
          description="Tiempos técnicos desde la alerta Wazuh hasta el incidente."
          isLoading={mtta.isLoading}
          error={mtta.error}
          isEmpty={!m || (m.incident_count ?? 0) === 0}
          headerExtra={<MttaMttrHelp variant="mtta" />}
        >
          {m ? (
            <div className="flex flex-col gap-6">
              <Block>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-medium">MTTA</p>
                  <Badge variant="secondary">{formatNumber(m.incident_count)} incidentes</Badge>
                </div>
                <StatsRow median={m.mtta.median_seconds} p95={m.mtta.p95_seconds} max={m.mtta.max_seconds} />
              </Block>
              <Block>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-medium">MTTR</p>
                  <Badge variant="outline">{formatNumber(m.mttr.sample_count)} resueltos</Badge>
                </div>
                <StatsRow median={m.mttr.median_seconds} p95={m.mttr.p95_seconds} max={m.mttr.max_seconds} />
              </Block>
            </div>
          ) : null}
        </DataCard>

        <DataCard
          title="Latencias de ingesta y enriquecimiento"
          description="Ingesta: created_at − wazuh_timestamp. Enriquecimiento: enriched_at − created_at (UTC)."
          isLoading={latency.isLoading}
          error={latency.error}
          isEmpty={!lat || (lat.ingestion.sample_count ?? 0) === 0}
        >
          {lat ? (
            <div className="flex flex-col gap-6">
              <Block>
                <p className="mb-2 text-sm font-medium">Ingesta</p>
                <StatsRow
                  median={lat.ingestion.median_seconds}
                  p95={lat.ingestion.p95_seconds}
                  max={lat.ingestion.max_seconds}
                />
              </Block>
              <Block>
                <p className="mb-2 text-sm font-medium">Enriquecimiento</p>
                <StatsRow
                  median={lat.enrichment.median_seconds}
                  p95={lat.enrichment.p95_seconds}
                  max={lat.enrichment.max_seconds}
                />
              </Block>
            </div>
          ) : null}
        </DataCard>
          </Block>

          <Block className="grid gap-5 lg:grid-cols-2">
        <DataCard
          title="Eventos por hora"
          isLoading={byHour.isLoading}
          error={byHour.error}
          isEmpty={byHour.data?.data === null || hourSeries.length === 0}
        >
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={hourSeries}>
              <CartesianGrid strokeDasharray="4 8" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "hsl(215 14% 58%)" }} interval="preserveStartEnd" />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(215 14% 58%)" }} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid hsl(220 14% 20%)" }} />
              <Line type="monotone" dataKey="event_count" stroke={CHART_COLORS[0]} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </DataCard>

        <DataCard
          title="Eventos por nivel"
          isLoading={byLevel.isLoading}
          error={byLevel.error}
          isEmpty={byLevel.data?.data === null || levelSeries.length === 0}
        >
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={levelSeries}>
              <CartesianGrid strokeDasharray="4 8" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="rule_level" tick={{ fontSize: 11, fill: "hsl(215 14% 58%)" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(215 14% 58%)" }} />
              <Tooltip />
              <Bar dataKey="event_count" fill={CHART_COLORS[1]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </DataCard>

        <DataCard
          title="Top reglas"
          isLoading={rules.isLoading}
          error={rules.error}
          isEmpty={rules.data?.data === null || ruleSeries.length === 0}
          className="lg:col-span-2"
        >
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={ruleSeries} layout="vertical" margin={{ left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 16%)" />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
              <YAxis type="category" dataKey="name" width={88} tick={{ fontSize: 10 }} />
              <Tooltip
                formatter={(v) => [v, "Eventos"]}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.description || ""}
              />
              <Bar dataKey="event_count" fill={CHART_COLORS[2]} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </DataCard>
          </Block>
        </TabsContent>

        <TabsContent value="riesgo" className="mt-0 space-y-5">
          <Block className="grid gap-5 lg:grid-cols-2">
        <DataCard
          title="Top IPs (enmascaradas)"
          isLoading={ips.isLoading}
          error={ips.error}
          isEmpty={ips.data?.data === null || (ips.data?.data?.length ?? 0) === 0}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>IP</TableHead>
                <TableHead>País</TableHead>
                <TableHead className="text-right">Eventos</TableHead>
                <TableHead className="text-right">Reputación</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(ips.data?.data ?? []).map((row) => (
                <TableRow key={row.src_ip}>
                  <TableCell className="font-mono text-xs">{row.src_ip}</TableCell>
                  <TableCell>{row.ip_country ?? "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(row.event_count)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {row.ip_reputation === null || row.ip_reputation === undefined
                      ? "sin datos"
                      : row.ip_reputation}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataCard>

        <DataCard
          title="Países de origen"
          isLoading={countries.isLoading}
          error={countries.error}
          isEmpty={countries.data?.data === null || countrySeries.length === 0}
        >
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={countrySeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 16%)" />
              <XAxis dataKey="country" tick={{ fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={70} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="event_count" fill={CHART_COLORS[3]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </DataCard>

        <DataCard
          title="Reputación AbuseIPDB"
          description="Distribución de ip_reputation en eventos del rango."
          isLoading={reputation.isLoading}
          error={reputation.error}
          isEmpty={reputation.data?.data === null || repSeries.length === 0}
        >
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={repSeries}
                dataKey="event_count"
                nameKey="bucket"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
              >
                {repSeries.map((entry) => (
                  <Cell key={entry.bucket} fill={CHART_COLORS[repSeries.indexOf(entry) % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </DataCard>

        <DataCard
          title="Incidentes por estado"
          isLoading={incidents.isLoading}
          error={incidents.error}
          isEmpty={incidents.data?.data === null || incSeries.length === 0}
        >
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={incSeries}
                dataKey="incident_count"
                nameKey="status"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
              >
                {incSeries.map((entry) => (
                  <Cell key={entry.status} fill={CHART_COLORS[incSeries.indexOf(entry) % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </DataCard>
          </Block>
        </TabsContent>
      </Tabs>

      <Block className="grid items-stretch gap-5 lg:grid-cols-3">
        <div className="min-h-0 lg:col-span-2">
          <WorldMapCard />
        </div>
        <CampaignTimeline />
      </Block>
    </div>
  );
}
