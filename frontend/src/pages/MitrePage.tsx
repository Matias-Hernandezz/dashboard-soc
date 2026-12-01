import { DataCard } from "@/components/DataCard";
import { PageIntro } from "@/components/layout/PageIntro";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useSocQuery } from "@/hooks/useApiQuery";
import { api } from "@/lib/api";
import { formatNumber } from "@/lib/format";

export function MitrePage() {
  const mitre = useSocQuery(["mitre-grid"], api.mitreGrid);

  const data = mitre.data?.data;
  const techniques = data?.techniques ?? [];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageIntro
          title="MITRE ATT&CK"
          description="Conteo de disparos por técnica según mapeo regla→técnica (`mitre_map.json`) en el rango UTC."
        />
        {data?.meta?.status ? <Badge variant="outline">{data.meta.status}</Badge> : null}
      </div>

      <DataCard
        title="Técnicas del laboratorio"
        isLoading={mitre.isLoading}
        error={mitre.error}
        isEmpty={!mitre.isLoading && !mitre.error && techniques.length === 0}
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Técnica</TableHead>
              <TableHead>Táctica</TableHead>
              <TableHead>Reglas</TableHead>
              <TableHead className="text-right">Disparos</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {techniques.map((t) => (
              <TableRow key={t.technique_id}>
                <TableCell>
                  <span className="font-mono text-xs">{t.technique_id}</span>
                  <div className="text-xs text-muted-foreground">{t.technique_name ?? "—"}</div>
                </TableCell>
                <TableCell>{t.tactic ?? "sin datos"}</TableCell>
                <TableCell className="text-xs">
                  {t.rules.map((r) => `${r.rule_id} (${formatNumber(r.trigger_count)})`).join(", ")}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(t.trigger_count)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataCard>
    </div>
  );
}
