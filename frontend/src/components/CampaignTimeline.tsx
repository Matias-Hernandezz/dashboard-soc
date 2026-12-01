import { useQuery } from "@tanstack/react-query";

import { DataCard } from "@/components/DataCard";
import { api } from "@/lib/api";
import type { CampaignsData, CampaignWindow } from "@/lib/types";
import { formatUtcLabel } from "@/lib/format";

const DAY_MS = 24 * 60 * 60 * 1000;

type Track = { start: number; end: number };

/** Rango de la pista: del primer al último día con campañas, con un día de margen a cada lado. */
function trackFor(data: CampaignsData): Track {
  const times = Object.values(data)
    .flatMap((c) => [new Date(c.desde).getTime(), new Date(c.hasta).getTime()])
    .filter((t) => !Number.isNaN(t));
  if (times.length === 0) return { start: 0, end: 1 };
  return { start: Math.min(...times) - DAY_MS, end: Math.max(...times) + DAY_MS };
}

function pct(timeIso: string, track: Track) {
  const t = new Date(timeIso).getTime();
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.min(100, ((t - track.start) / (track.end - track.start)) * 100));
}

function trackLabel(track: Track) {
  const fmt = (t: number) => new Date(t).toISOString().slice(0, 10);
  return `${fmt(track.start + DAY_MS)} a ${fmt(track.end - DAY_MS)} (UTC)`;
}

export function CampaignTimeline() {
  const q = useQuery({ queryKey: ["campaigns"], queryFn: () => api.campaigns(), staleTime: 60_000 });
  const data = q.data?.data as CampaignsData | undefined;
  const track = data ? trackFor(data) : null;

  return (
    <DataCard
      title="Campañas de prueba"
      description="Ventanas UTC de las pruebas de la tesis (backend/app/data/campaigns.json)"
      isLoading={q.isLoading}
      error={q.error}
      isEmpty={!data}
    >
      {data && track ? (
        <div className="flex flex-col gap-4">
          <div className="relative h-16 rounded-md border border-border bg-muted/30">
            {Object.entries(data).map(([key, camp], index) => (
              <CampaignBar key={key} id={key} camp={camp} index={index} track={track} />
            ))}
            <span className="absolute bottom-1 left-2 text-[10px] text-muted-foreground">{trackLabel(track)}</span>
          </div>
          <ul className="flex flex-col gap-2 text-xs text-muted-foreground">
            {Object.entries(data).map(([key, camp]) => (
              <li key={key}>
                <span className="font-medium text-foreground">{camp.label ?? key}</span>:{" "}
                {formatUtcLabel(camp.desde)} → {formatUtcLabel(camp.hasta)}
                {camp.descripcion ? ` — ${camp.descripcion}` : ""}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </DataCard>
  );
}

function CampaignBar({ id, camp, index, track }: { id: string; camp: CampaignWindow; index: number; track: Track }) {
  const left = pct(camp.desde, track);
  const right = pct(camp.hasta, track);
  const width = Math.max(right - left, 1);
  const colors = ["hsl(187 85% 43%)", "hsl(142 76% 36%)", "hsl(38 92% 50%)", "hsl(262 83% 58%)", "hsl(0 84% 60%)"];
  return (
    <div
      className="absolute top-3 h-6 rounded-sm opacity-90"
      style={{
        left: `${left}%`,
        width: `${width}%`,
        background: colors[index % colors.length],
      }}
      title={`${id}: ${camp.desde} – ${camp.hasta}`}
    />
  );
}
