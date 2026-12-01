import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { DataCard } from "@/components/DataCard";
import { PageIntro } from "@/components/layout/PageIntro";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApiMeta } from "@/context/ApiMetaContext";
import { useDateRange } from "@/context/DateRangeContext";
import { api } from "@/lib/api";
import type { EvidenceRunData } from "@/lib/types";
import { formatUtcLabel } from "@/lib/format";

function toCsv(columns: string[], rows: Record<string, unknown>[]): string {
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    if (/[",\n]/.test(s)) return `"${s.replaceAll('"', '""')}"`;
    return s;
  };
  const header = columns.map(esc).join(",");
  const body = rows.map((row) => columns.map((c) => esc(row[c])).join(",")).join("\n");
  return `${header}\n${body}`;
}

export function EvidenciaPage() {
  const { queryParams } = useDateRange();
  const { registerMeta } = useApiMeta();
  const catalog = useQuery({ queryKey: ["evidence-catalog"], queryFn: () => api.evidenceCatalog() });
  const [selectedId, setSelectedId] = useState<string>("B.4");

  const run = useQuery({
    queryKey: ["evidence-run", selectedId, queryParams],
    queryFn: () => api.evidenceRun(selectedId, queryParams),
    enabled: Boolean(selectedId),
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (run.data) {
      registerMeta({
        generated_at: run.data.generated_at,
        data_range: run.data.data_range,
        git_commit: run.data.git_commit,
      });
    }
  }, [run.data, registerMeta]);

  const items = catalog.data?.data ?? [];
  const payload: EvidenceRunData | null = run.data?.data ?? null;

  const metaLine = useMemo(() => {
    if (!run.data) return null;
    return `Ejecutado ${formatUtcLabel(run.data.generated_at)} · commit ${run.data.git_commit}`;
  }, [run.data]);

  const onExport = () => {
    if (!payload?.columns?.length) return;
    const csv = toCsv(payload.columns, payload.rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `evidencia-${payload.query_id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="space-y-2">
        <PageIntro
          title="Evidencia (consultas B.*)"
          description="Whitelist de solo lectura. Sin SQL libre."
        />
        {metaLine ? <p className="text-xs text-muted-foreground">{metaLine}</p> : null}
      </div>

      <div className="flex flex-col gap-4 lg:flex-row">
        <ul className="flex w-full flex-col gap-1 lg:w-64">
          {items.map((item) => (
            <li key={item.query_id}>
              <Button
                type="button"
                variant={selectedId === item.query_id ? "default" : "outline"}
                size="sm"
                className="w-full justify-start text-left"
                onClick={() => setSelectedId(item.query_id)}
              >
                <span className="font-mono text-xs">{item.query_id}</span>
                <span className="ml-2 truncate">{item.title}</span>
              </Button>
            </li>
          ))}
        </ul>

        <DataCard
          title={payload?.title ?? "Resultado"}
          description={payload?.description}
          isLoading={run.isLoading}
          error={run.error}
          isEmpty={!run.isLoading && !run.error && !payload}
          className="min-w-0 flex-1"
          headerExtra={
            payload?.row_count ? (
              <Button type="button" size="sm" variant="outline" onClick={onExport}>
                <Download className="size-4" />
                CSV
              </Button>
            ) : undefined
          }
        >
          {payload ? (
            <Table>
              <TableHeader>
                <TableRow>
                  {payload.columns.map((col) => (
                    <TableHead key={col}>{col}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {payload.rows.map((row, i) => (
                  <TableRow key={i}>
                    {payload.columns.map((col) => (
                      <TableCell key={col} className="text-xs">
                        {row[col] === null || row[col] === undefined ? "sin datos" : String(row[col])}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : null}
        </DataCard>
      </div>
    </div>
  );
}
