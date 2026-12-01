import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { DataCard } from "@/components/DataCard";
import { PageIntro } from "@/components/layout/PageIntro";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useApiMeta } from "@/context/ApiMetaContext";
import { api } from "@/lib/api";
import { formatSeconds, formatUtcLabel } from "@/lib/format";
import type { TraceCondition } from "@/lib/types";
import { cn } from "@/lib/utils";

type Lookup = { eventId?: number; incidentId?: number };

/** Trazas que la tesis usa como evidencia (§ 6.3 y Anexos B.6 y E.8). */
const THESIS_TRACES = [
  { label: "P8 · evento 6469", eventId: 6469 },
  { label: "P7 · evento 2351", eventId: 2351 },
  { label: "P8R R3 · evento 9602", eventId: 9602 },
] as const;

/** Condiciones de la hipótesis, con la redacción del § 1.3 de la tesis. */
const CONDITIONS: { key: TraceCondition; title: string; detail: string }[] = [
  { key: "C1", title: "Detección", detail: "Alerta de Wazuh con marca temporal e IP de origen." },
  { key: "C2", title: "Persistencia y enriquecimiento", detail: "Fila con IP, enriched = true, reputación y país no nulos." },
  { key: "C3", title: "Escalamiento", detail: "Incidente y acción notify vinculados, con creación y cierre." },
  { key: "C4", title: "Visualización", detail: "vw_events_timeline y soc_events coinciden en la hora del evento." },
  { key: "C5", title: "Marcas temporales", detail: "Permiten calcular ingesta, enriquecimiento y cierre." },
];

export function TrazasPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [eventInput, setEventInput] = useState(searchParams.get("event_id") ?? "");
  const [incidentInput, setIncidentInput] = useState(searchParams.get("incident_id") ?? "");
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const { registerMeta } = useApiMeta();

  useEffect(() => {
    const e = searchParams.get("event_id");
    if (e && !lookup) {
      const id = Number(e);
      if (!Number.isNaN(id)) setLookup({ eventId: id });
    }
  }, [searchParams, lookup]);

  const traceQuery = useQuery({
    queryKey: ["trace", lookup],
    queryFn: async () => {
      if (!lookup) throw new Error("Sin búsqueda");
      if (lookup.incidentId) return api.traceByIncident(lookup.incidentId);
      if (lookup.eventId) return api.trace(lookup.eventId);
      throw new Error("Indicá event_id o incident_id");
    },
    enabled: lookup !== null,
    retry: false,
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (traceQuery.data) {
      registerMeta({
        generated_at: traceQuery.data.generated_at,
        data_range: traceQuery.data.data_range,
        git_commit: traceQuery.data.git_commit,
      });
    }
  }, [traceQuery.data, registerMeta]);

  const trace = traceQuery.data?.data;
  const summaryLabel = useMemo(() => {
    const s = trace?.summary.wazuh_to_incident_seconds;
    return s === null || s === undefined ? "sin datos" : formatSeconds(s);
  }, [trace]);

  const openEvent = (eventId: number) => {
    setEventInput(String(eventId));
    setIncidentInput("");
    setLookup({ eventId });
    setSearchParams({ event_id: String(eventId) });
  };

  const onSearch = () => {
    const eventId = eventInput.trim() ? Number(eventInput.trim()) : undefined;
    const incidentId = incidentInput.trim() ? Number(incidentInput.trim()) : undefined;
    if (!eventId && !incidentId) {
      setLookup(null);
      return;
    }
    if (incidentId && !Number.isNaN(incidentId)) {
      setLookup({ incidentId });
      setSearchParams({ incident_id: String(incidentId) });
      return;
    }
    if (eventId && !Number.isNaN(eventId)) {
      setLookup({ eventId });
      setSearchParams({ event_id: String(eventId) });
    }
  };

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageIntro
        title="Trazas"
        description="Recorrido de un evento por el pipeline, con sus marcas temporales reales y las condiciones C1 a C5 de la hipótesis."
      />

      <Card>
        <CardContent className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-end">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            event_id
            <Input
              inputMode="numeric"
              value={eventInput}
              onChange={(e) => setEventInput(e.target.value)}
              placeholder="ej. 6469"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            incident_id
            <Input
              inputMode="numeric"
              value={incidentInput}
              onChange={(e) => setIncidentInput(e.target.value)}
              placeholder="ej. 877"
            />
          </label>
          <Button type="button" onClick={onSearch}>
            Buscar traza
          </Button>
        </CardContent>
        <CardContent className="flex flex-wrap items-center gap-2 pt-0 text-xs text-muted-foreground">
          Trazas de la tesis:
          {THESIS_TRACES.map((t) => (
            <Button key={t.eventId} type="button" variant="outline" size="sm" onClick={() => openEvent(t.eventId)}>
              {t.label}
            </Button>
          ))}
        </CardContent>
      </Card>

      <DataCard
        title="Condiciones de la hipótesis (C1 a C5)"
        description="Se evalúan sobre este evento con los criterios del § 1.3 de la tesis."
        isLoading={traceQuery.isLoading}
        error={traceQuery.error}
        isEmpty={!trace}
      >
        {trace ? (
          <ul className="flex flex-col gap-2 text-sm">
            {CONDITIONS.map((c) => {
              const ok = trace.conditions[c.key];
              return (
                <li key={c.key} className="flex items-start gap-3">
                  <Badge variant={ok ? "default" : "outline"} className="min-w-[3.25rem] justify-center font-mono">
                    {c.key} {ok ? "✓" : "✗"}
                  </Badge>
                  <div>
                    <p className="font-medium">{c.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.detail}
                      {c.key === "C4"
                        ? ` Vista: ${trace.view_check.view_event_count ?? "sin datos"} · tabla: ${
                            trace.view_check.table_event_count ?? "sin datos"
                          }.`
                        : ""}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </DataCard>

      <DataCard
        title="Resumen alerta → incidente"
        isLoading={traceQuery.isLoading}
        error={traceQuery.error}
        isEmpty={!traceQuery.isLoading && !traceQuery.error && !trace}
        className="max-w-md"
      >
        {trace ? (
          <div className="flex flex-col gap-2 text-sm">
            <p>
              Alerta → incidente <span className="font-semibold text-primary">{summaryLabel}</span>
            </p>
            <p>
              Alerta → cierre{" "}
              <span className="font-semibold text-primary">
                {trace.summary.wazuh_to_closure_seconds === null || trace.summary.wazuh_to_closure_seconds === undefined
                  ? "sin datos"
                  : formatSeconds(trace.summary.wazuh_to_closure_seconds)}
              </span>
            </p>
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              <span>event_id: {trace.event_id}</span>
              {trace.incident_id ? <span>incident_id: {trace.incident_id}</span> : <span>incidente: sin datos</span>}
              {trace.wazuh_alert_id ? <span>wazuh_alert_id: {trace.wazuh_alert_id}</span> : null}
            </div>
          </div>
        ) : null}
      </DataCard>

      <DataCard
        title="Línea de tiempo"
        isLoading={traceQuery.isLoading}
        error={traceQuery.error}
        isEmpty={!trace}
      >
        {trace ? (
          <ol className="relative flex flex-col gap-0 border-l border-border pl-6">
            {trace.steps.map((step, index) => (
              <li key={step.key} className="pb-8 last:pb-0">
                <span
                  className={cn(
                    "absolute -left-[0.4rem] mt-1 size-3 rounded-full border-2 border-background",
                    step.timestamp ? "bg-primary" : "bg-muted",
                  )}
                />
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">{step.label}</p>
                    {index > 0 ? (
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {step.since_alert_seconds === null || step.since_alert_seconds === undefined
                          ? "sin datos"
                          : `a ${formatSeconds(step.since_alert_seconds)} de la alerta`}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {step.timestamp ? formatUtcLabel(step.timestamp) : "sin datos"}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        ) : null}
      </DataCard>
    </div>
  );
}
