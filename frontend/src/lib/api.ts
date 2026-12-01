import type {
  ApiEnvelope,
  CountryRow,
  DateRangeParams,
  EventByHour,
  EventByLevel,
  HealthData,
  IncidentByStatus,
  IncidentDetailData,
  IncidentListData,
  KpisData,
  LatencyData,
  MttaMttrData,
  QueryParams,
  ReputationBucket,
  TopIp,
  TopRule,
  TraceData,
} from "@/lib/types";

const baseUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim() ?? "";
const REQUEST_TIMEOUT_MS = 15_000;

function apiOrigin(): string {
  // Mismo origen: Vercel reescribe /api al servicio FastAPI. Sin VITE_* en el bundle.
  // En `pnpm dev`, Vite proxyea /api → :8000.
  if (import.meta.env.DEV || !baseUrl) {
    return "";
  }
  return baseUrl.replace(/\/$/, "");
}

function buildQuery(params?: DateRangeParams | QueryParams): string {
  if (!params) return "";
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    sp.set(key, String(value));
  }
  const q = sp.toString();
  return q ? `?${q}` : "";
}

async function request<T>(
  path: string,
  init?: RequestInit,
  params?: DateRangeParams | QueryParams,
): Promise<T> {
  const url = `${apiOrigin()}${path}${buildQuery(params)}`;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(url, {
      credentials: "include",
      signal: controller.signal,
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("La API no respondió a tiempo.");
    }
    throw new Error(
      import.meta.env.DEV
        ? "No se pudo conectar con la API. ¿Está el backend levantado (127.0.0.1:8000)?"
        : "No se pudo conectar con la API.",
    );
  } finally {
    window.clearTimeout(timeout);
  }
  if (!res.ok) {
    const detail = await res.text();
    if (res.status === 401) {
      const authPaths = ["/api/auth/login", "/api/auth/session"];
      if (authPaths.some((p) => path.startsWith(p)) && path !== "/api/auth/session") {
        let msg = "Credenciales inválidas";
        try {
          const j = JSON.parse(detail) as { detail?: string };
          if (j.detail) msg = j.detail;
        } catch {
          /* ignore */
        }
        throw new Error(msg);
      }
      throw new Error("NO_AUTH");
    }
    throw new Error(detail || `HTTP ${res.status}`);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

async function getJson<T>(path: string, params?: DateRangeParams | QueryParams): Promise<ApiEnvelope<T>> {
  return request<ApiEnvelope<T>>(path, { method: "GET" }, params);
}

export const api = {
  checkSession: () => request<{ authenticated: boolean }>("/api/auth/session"),
  login: (username: string, password: string) =>
    request<{ status: string }>("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    }),
  logout: () => request<{ status: string }>("/api/auth/logout", { method: "POST" }),
  health: (params?: DateRangeParams) => getJson<HealthData>("/api/health", params),
  pipelineSalud: () => getJson<import("@/lib/types").PipelineHealthData>("/api/pipeline/salud"),
  mitreGrid: (params?: DateRangeParams) => getJson<import("@/lib/types").MitreGridData>("/api/mitre/grid", params),
  campaigns: () => getJson<import("@/lib/types").CampaignsData>("/api/campaigns"),
  geoWorld: (params?: DateRangeParams) => getJson<import("@/lib/types").GeoWorldPoint[] | null>("/api/geo/world", params),
  evidenceCatalog: () => getJson<import("@/lib/types").EvidenceCatalogItem[]>("/api/evidence"),
  evidenceRun: (queryId: string, params?: DateRangeParams) =>
    getJson<import("@/lib/types").EvidenceRunData | null>(`/api/evidence/${encodeURIComponent(queryId)}`, params),
  kpis: (params?: DateRangeParams) => getJson<KpisData>("/api/kpis", params),
  eventsByHour: (params?: DateRangeParams) => getJson<EventByHour[] | null>("/api/events/by-hour", params),
  eventsByLevel: (params?: DateRangeParams) => getJson<EventByLevel[] | null>("/api/events/by-level", params),
  rulesTop: (params?: DateRangeParams) => getJson<TopRule[] | null>("/api/rules/top", params),
  ipsTop: (params?: DateRangeParams) => getJson<TopIp[] | null>("/api/ips/top", params),
  countries: (params?: DateRangeParams) => getJson<CountryRow[] | null>("/api/countries", params),
  reputationDistribution: (params?: DateRangeParams) =>
    getJson<ReputationBucket[] | null>("/api/reputation/distribution", params),
  incidentsByStatus: (params?: DateRangeParams) =>
    getJson<IncidentByStatus[] | null>("/api/incidents/by-status", params),
  latency: (params?: DateRangeParams) => getJson<LatencyData>("/api/latency", params),
  mttaMttr: (params?: DateRangeParams) => getJson<MttaMttrData>("/api/mtta-mttr", params),
  incidents: (params?: QueryParams) => getJson<IncidentListData>("/api/incidents", params),
  incident: (id: number) => getJson<IncidentDetailData>(`/api/incidents/${id}`),
  trace: (eventId: number) => getJson<TraceData>(`/api/trace/${eventId}`),
  traceByIncident: (incidentId: number) => getJson<TraceData>(`/api/trace/by-incident/${incidentId}`),
};
