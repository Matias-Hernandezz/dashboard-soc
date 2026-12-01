export function formatUtcLabel(iso: string | null | undefined, fallback = "—"): string {
  if (!iso) return fallback;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, " UTC");
}

export function formatRange(from: string | null | undefined, to: string | null | undefined): string {
  if (!from && !to) return "todo el histórico";
  return `${formatUtcLabel(from, "inicio")} – ${formatUtcLabel(to, "ahora")}`;
}

export function formatNumber(n: number | null | undefined): string {
  if (n === null || n === undefined) return "sin datos";
  return new Intl.NumberFormat("es-AR").format(n);
}

export function formatSeconds(s: number | null | undefined): string {
  if (s === null || s === undefined) return "sin datos";
  if (s < 60) return `${s.toFixed(1)} s`;
  if (s < 3600) return `${(s / 60).toFixed(1)} min`;
  if (s < 86400) return `${(s / 3600).toFixed(1)} h`;
  return `${(s / 86400).toFixed(1)} d`;
}

export function formatPercent(v: number | null | undefined): string {
  if (v === null || v === undefined) return "sin datos";
  return `${v.toFixed(1)}%`;
}

/** Valor `datetime-local` interpretado como reloj UTC → ISO 8601. */
export function utcLocalInputToIso(value: string): string | undefined {
  if (!value.trim()) return undefined;
  const [datePart, timePart] = value.split("T");
  if (!datePart || !timePart) return undefined;
  const [y, m, d] = datePart.split("-").map(Number);
  const [hh, mm] = timePart.split(":").map(Number);
  if ([y, m, d, hh, mm].some((n) => Number.isNaN(n))) return undefined;
  return new Date(Date.UTC(y, m - 1, d, hh, mm)).toISOString();
}

export function isoToUtcLocalInput(iso: string | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
