export interface DataRange {
  from: string | null;
  to: string | null;
}

export interface ApiEnvelope<T> {
  generated_at: string;
  data_range: DataRange;
  git_commit: string;
  data: T;
}

export interface KpisData {
  total_events: number | null;
  events_level_gte_10: number | null;
  active_incidents: number | null;
  enrichment_rate: number | null;
  events_public_ip: number | null;
  enrichment_rate_public_ip: number | null;
}

export interface EventByHour {
  hour: string;
  event_count: number;
}

export interface EventByLevel {
  rule_level: number;
  event_count: number;
}

export interface TopRule {
  rule_id: number;
  rule_description: string | null;
  rule_level: number | null;
  event_count: number;
}

export interface TopIp {
  src_ip: string;
  event_count: number;
  ip_country: string | null;
  ip_reputation: number | null;
}

export interface CountryRow {
  country: string;
  event_count: number;
  unique_ips: number;
}

export interface ReputationBucket {
  bucket: string;
  event_count: number;
}

export interface IncidentByStatus {
  status: string;
  incident_count: number;
}

export interface LatencyStats {
  median_seconds: number | null;
  p95_seconds: number | null;
  max_seconds: number | null;
  sample_count: number | null;
}

export interface LatencyData {
  ingestion: LatencyStats;
  enrichment: LatencyStats;
}

export interface MttaMttrData {
  incident_count: number | null;
  mtta: LatencyStats;
  mttr: LatencyStats;
}

export interface HealthData {
  status: string;
  database: string;
}

export type DateRangeParams = {
  from?: string;
  to?: string;
};

export interface IncidentListItem {
  incident_id: number;
  title: string;
  status: string;
  severity: string;
  priority: number | null;
  created_at: string;
  resolved_at: string | null;
  assigned_to: string | null;
  event_id: number | null;
  wazuh_alert_id: string | null;
  wazuh_timestamp: string | null;
  rule_id: number | null;
  rule_level: number | null;
  rule_description: string | null;
  src_ip: string | null;
  ip_country: string | null;
  ip_reputation: number | null;
  enriched: boolean | null;
}

export interface IncidentListData {
  items: IncidentListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface IncidentAction {
  id: number;
  action_type: string;
  action_result: string | null;
  target_ip: string | null;
  executed_at: string | null;
  incident_id: number | null;
}

export interface IncidentDetailData {
  incident: {
    id: number;
    title: string;
    description: string | null;
    severity: string;
    status: string;
    priority: number | null;
    assigned_to: string | null;
    assigned_at: string | null;
    created_at: string;
    updated_at: string | null;
    resolved_at: string | null;
  };
  event: {
    id: number | null;
    wazuh_alert_id: string | null;
    wazuh_timestamp: string | null;
    rule_id: number | null;
    rule_level: number | null;
    rule_description: string | null;
    rule_groups: string | null;
    agent_name: string | null;
    src_ip: string | null;
    dst_ip: string | null;
    ip_country: string | null;
    ip_reputation: number | null;
    ip_isp: string | null;
    enriched: boolean | null;
    enriched_at: string | null;
    created_at: string | null;
    triage_status: string | null;
  };
  actions: IncidentAction[] | null;
}

export interface TraceStep {
  key: string;
  label: string;
  timestamp: string | null;
  delta_seconds: number | null;
  since_alert_seconds: number | null;
}

export type TraceCondition = "C1" | "C2" | "C3" | "C4" | "C5";

export interface TraceData {
  event_id: number;
  incident_id: number | null;
  wazuh_alert_id: string | null;
  steps: TraceStep[];
  summary: {
    wazuh_to_incident_seconds: number | null;
    wazuh_to_closure_seconds: number | null;
  };
  view_check: {
    view_event_count: number | null;
    table_event_count: number | null;
  };
  conditions: Record<TraceCondition, boolean>;
}

export type QueryParams = Record<string, string | number | boolean | undefined | null>;

export interface PipelineHealthData {
  last_wazuh_timestamp: string | null;
  last_event_created_at: string | null;
  ingest_lag_seconds: number | null;
  events_last_24h: number | null;
  events_by_hour_last_24h: { hour: string; event_count: number }[] | null;
  errors: {
    available: boolean;
    error_count_24h: number | null;
    last_error_at: string | null;
    message: string | null;
  };
}

export interface MitreTechniqueRow {
  technique_id: string;
  technique_name: string | null;
  tactic: string | null;
  trigger_count: number;
  rules: { rule_id: number; trigger_count: number }[];
}

export interface MitreGridData {
  meta: { status?: string; source?: string } | null;
  techniques: MitreTechniqueRow[];
}

export interface GeoWorldPoint {
  country: string;
  event_count: number;
  lat: number | null;
  lon: number | null;
}

export interface CampaignWindow {
  label: string;
  desde: string;
  hasta: string;
  descripcion?: string;
}

export type CampaignsData = Record<string, CampaignWindow>;

export interface EvidenceCatalogItem {
  query_id: string;
  title: string;
  description: string;
}

export interface EvidenceRunData {
  query_id: string;
  title: string;
  description: string;
  columns: string[];
  rows: Record<string, unknown>[];
  row_count: number;
}
