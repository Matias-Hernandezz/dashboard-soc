import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { DataCard } from "@/components/DataCard";
import { PageIntro } from "@/components/layout/PageIntro";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApiMeta } from "@/context/ApiMetaContext";
import { useSocQueryParams } from "@/hooks/useApiQuery";
import { api } from "@/lib/api";
import { formatNumber, formatUtcLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = ["", "open", "in_progress", "resolved", "closed"] as const;

function statusLabel(s: string) {
  const map: Record<string, string> = {
    open: "Abierto",
    in_progress: "En progreso",
    resolved: "Resuelto",
    closed: "Cerrado",
  };
  return map[s] ?? s;
}

export function IncidentesPage() {
  const [nivel, setNivel] = useState("");
  const [regla, setRegla] = useState("");
  const [estado, setEstado] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const listParams = useMemo(
    () => ({
      page,
      page_size: 15,
      nivel: nivel ? Number(nivel) : undefined,
      regla: regla ? Number(regla) : undefined,
      estado: estado || undefined,
      q: search.trim() || undefined,
    }),
    [page, nivel, regla, estado, search],
  );

  const list = useSocQueryParams(["incidents"], api.incidents, listParams);
  const { registerMeta } = useApiMeta();

  const detail = useQuery({
    queryKey: ["incident-detail", selectedId],
    queryFn: () => api.incident(selectedId!),
    enabled: selectedId !== null,
    staleTime: 10_000,
  });

  useEffect(() => {
    if (detail.data) {
      registerMeta({
        generated_at: detail.data.generated_at,
        data_range: detail.data.data_range,
        git_commit: detail.data.git_commit,
      });
    }
  }, [detail.data, registerMeta]);

  const rows = list.data?.data.items ?? [];
  const totalPages = list.data?.data.total_pages ?? 0;
  const d = detail.data?.data;

  return (
    <div className="flex flex-col gap-8">
      <PageIntro
        title="Incidentes"
        description="Listado paginado con filtros locales y rango UTC global del encabezado."
      />

      <Card>
        <CardContent className="flex flex-col gap-3 pt-6 md:flex-row md:flex-wrap md:items-end">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Nivel mínimo
            <Input type="number" min={0} max={15} value={nivel} onChange={(e) => { setPage(1); setNivel(e.target.value); }} className="w-28" />
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Regla (rule_id)
            <Input type="number" value={regla} onChange={(e) => { setPage(1); setRegla(e.target.value); }} className="w-36" />
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            Estado
            <select
              className="flex h-9 w-40 rounded-md border border-input bg-background px-2 text-sm"
              value={estado}
              onChange={(e) => {
                setPage(1);
                setEstado(e.target.value);
              }}
            >
              <option value="">Todos</option>
              {STATUS_OPTIONS.filter(Boolean).map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-w-[12rem] flex-1 flex-col gap-1 text-xs text-muted-foreground">
            Búsqueda
            <Input
              placeholder="título, regla, IDs…"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
            />
          </label>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4 lg:flex-row">
        <DataCard
          title={`Resultados (${formatNumber(list.data?.data.total ?? 0)})`}
          isLoading={list.isLoading}
          error={list.error}
          isEmpty={!list.isLoading && !list.error && rows.length === 0}
          className="min-w-0 flex-1"
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Título</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Nivel</TableHead>
                <TableHead>IP</TableHead>
                <TableHead>Creado (UTC)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow
                  key={row.incident_id}
                  className={cn("cursor-pointer", selectedId === row.incident_id && "bg-muted/60")}
                  onClick={() => setSelectedId(row.incident_id)}
                >
                  <TableCell className="font-mono text-xs">{row.incident_id}</TableCell>
                  <TableCell className="max-w-[14rem] truncate">{row.title}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{statusLabel(row.status)}</Badge>
                  </TableCell>
                  <TableCell>{row.rule_level ?? "sin datos"}</TableCell>
                  <TableCell className="font-mono text-xs">{row.src_ip ?? "sin datos"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{formatUtcLabel(row.created_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="mt-4 flex items-center justify-between">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="size-4" />
              Anterior
            </Button>
            <span className="text-xs text-muted-foreground">
              Página {page}
              {totalPages > 0 ? ` / ${totalPages}` : ""}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={totalPages > 0 ? page >= totalPages : rows.length < 15}
              onClick={() => setPage((p) => p + 1)}
            >
              Siguiente
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </DataCard>

        <aside className="w-full shrink-0 lg:w-[22rem]">
          {!selectedId ? (
            <Card className="border-dashed">
              <CardHeader>
                <CardTitle className="text-base">Detalle</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Seleccioná un incidente en la tabla.</p>
              </CardContent>
            </Card>
          ) : detail.isLoading ? (
            <Card>
              <CardContent className="py-8 text-sm text-muted-foreground">Cargando detalle…</CardContent>
            </Card>
          ) : detail.error ? (
            <Card>
              <CardContent className="py-8 text-sm text-destructive">{detail.error.message}</CardContent>
            </Card>
          ) : d ? (
            <Card className="sticky top-4 max-h-[calc(100vh-8rem)] overflow-y-auto">
              <CardHeader>
                <CardTitle className="text-base">Incidente #{d.incident.id}</CardTitle>
                <div className="flex flex-wrap gap-2">
                  <Badge>{statusLabel(d.incident.status)}</Badge>
                  <Badge variant="secondary">{d.incident.severity}</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 text-sm">
                <div>
                  <p className="font-medium">{d.incident.title}</p>
                  <p className="text-xs text-muted-foreground">{d.incident.description ?? "sin datos"}</p>
                </div>
                <dl className="grid gap-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Alerta Wazuh</dt>
                    <dd className="font-mono">{d.event.wazuh_alert_id ?? "sin datos"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Regla / nivel</dt>
                    <dd>
                      {d.event.rule_id ?? "—"} / {d.event.rule_level ?? "sin datos"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Descripción regla</dt>
                    <dd className="max-w-[12rem] truncate text-right">{d.event.rule_description ?? "sin datos"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">IP origen</dt>
                    <dd className="font-mono">{d.event.src_ip ?? "sin datos"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">País</dt>
                    <dd>{d.event.ip_country ?? "sin datos"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Reputación</dt>
                    <dd>
                      {d.event.ip_reputation === null || d.event.ip_reputation === undefined
                        ? "sin datos"
                        : d.event.ip_reputation}
                    </dd>
                  </div>
                </dl>
                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Acciones</p>
                  {!d.actions?.length ? (
                    <p className="text-xs text-muted-foreground">sin datos</p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {d.actions.map((a) => (
                        <li key={a.id} className="rounded-md border border-border/60 px-2 py-1.5 text-xs">
                          <span className="font-medium">{a.action_type}</span>
                          <span className="text-muted-foreground"> · {a.action_result ?? "sin datos"}</span>
                          <div className="text-muted-foreground">{formatUtcLabel(a.executed_at)}</div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {d.event.id ? (
                  <Button asChild size="sm" variant="outline" className="w-full">
                    <Link to={`/trazas?event_id=${d.event.id}`}>Ver traza del evento</Link>
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-8 text-sm text-muted-foreground">sin datos</CardContent>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
