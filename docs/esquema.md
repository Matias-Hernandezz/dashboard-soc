# Esquema PostgreSQL — tablas `soc_*` y vistas `vw_*`

Fuente: `sql/Schema_SOC_v4_Real.sql`, `sql/views_grafana.sql` (solo lectura; estado documentado al 2026-05-11 en el schema export).

**Nota:** `ingested_at` no existe en `soc_events` en v4 (solo `created_at` como marca de ingesta). En `vw_error_timeline`, el SQL de Grafana agrupa por `soc_error_logs.created_at`, pero la tabla define la columna `timestamp` (posible desalineación si la vista no fue regenerada en Neon).

---

## Tablas `soc_*` (y relacionadas del pipeline)

### `soc_rules`

| Columna | Tipo |
|---------|------|
| id | BIGINT PK |
| rule_id | BIGINT UNIQUE |
| rule_description | TEXT |
| rule_level | SMALLINT |
| rule_groups | TEXT |
| category | VARCHAR |
| severity_override | VARCHAR (check: low, medium, high, critical) |
| is_active | BOOLEAN DEFAULT true |
| created_at | TIMESTAMPTZ |
| updated_at | TIMESTAMPTZ |

### `soc_events`

| Columna | Tipo |
|---------|------|
| id | BIGINT PK |
| wazuh_alert_id | BIGINT UNIQUE |
| wazuh_timestamp | TIMESTAMPTZ |
| rule_id | BIGINT |
| rule_description | TEXT |
| rule_level | SMALLINT |
| rule_groups | TEXT |
| agent_id | VARCHAR |
| agent_name | VARCHAR |
| src_ip | INET |
| dst_ip | INET |
| dst_port | SMALLINT |
| full_log | JSONB |
| triage_status | VARCHAR (pending, processed, failed) |
| created_at | TIMESTAMPTZ |
| updated_at | TIMESTAMPTZ |
| enriched | BOOLEAN DEFAULT false |
| ip_reputation | INTEGER |
| ip_country | VARCHAR |
| ip_isp | VARCHAR |
| ip_city | VARCHAR |
| ip_lat | DOUBLE PRECISION |
| ip_lon | DOUBLE PRECISION |
| enriched_at | TIMESTAMP (sin TZ) |

### `soc_alerts`

> **Sin uso operativo.** El pipeline no la llena (tesis § 5.6): tiene unas pocas filas antiguas. El dashboard no la consulta.

| Columna | Tipo |
|---------|------|
| id | BIGINT PK |
| event_id | BIGINT → soc_events.id |
| src_ip | INET |
| abuse_confidence | SMALLINT 0–100 |
| abuse_country | VARCHAR |
| abuse_isp | TEXT |
| abuse_total_reports | INTEGER |
| severity | VARCHAR (low, medium, high, critical) |
| response_status | VARCHAR |
| triaged_at | TIMESTAMPTZ |
| created_at | TIMESTAMPTZ |
| updated_at | TIMESTAMPTZ |

### `soc_incidents`

| Columna | Tipo |
|---------|------|
| id | BIGINT PK |
| alert_id | BIGINT: guarda el id de `soc_events` (sin llave foránea en producción; tesis § 5.6 y E.0) |
| title | VARCHAR |
| description | TEXT |
| severity | VARCHAR |
| status | VARCHAR (diseño: DETECTED, TRIAGED, INVESTIGATING, CONTAINED, RESOLVED; el pipeline solo usa DETECTED y RESOLVED) |
| assigned_to | VARCHAR |
| assigned_at | TIMESTAMPTZ |
| priority | SMALLINT 1–5 |
| created_at | TIMESTAMPTZ |
| updated_at | TIMESTAMPTZ |
| resolved_at | TIMESTAMPTZ |

### `soc_actions`

| Columna | Tipo |
|---------|------|
| id | BIGINT PK |
| alert_id | BIGINT → soc_alerts.id (el pipeline envía NULL, DD-10) |
| incident_id | BIGINT → soc_incidents.id (vínculo real de la acción) |
| action_type | VARCHAR |
| target_ip | INET |
| target_port | SMALLINT |
| action_result | VARCHAR |
| details | JSONB |
| executed_at | TIMESTAMPTZ |
| created_at | TIMESTAMPTZ |

### `soc_ips_reputation`

| Columna | Tipo |
|---------|------|
| id | BIGINT PK |
| ip_address | INET UNIQUE |
| abuse_confidence_score | SMALLINT 0–100 |
| country_code | VARCHAR |
| country_name | VARCHAR |
| isp | VARCHAR |
| domain | VARCHAR |
| total_reports | INTEGER |
| num_distinct_users | INTEGER |
| last_reported_at | TIMESTAMPTZ |
| is_whitelisted | BOOLEAN |
| queried_at | TIMESTAMPTZ |
| created_at | TIMESTAMPTZ |
| updated_at | TIMESTAMPTZ |

### `soc_metrics`

| Columna | Tipo |
|---------|------|
| id | BIGINT PK |
| metric_name | VARCHAR (enum CHECK en schema) |
| metric_value | NUMERIC |
| metric_unit | VARCHAR |
| period_start | TIMESTAMPTZ |
| period_end | TIMESTAMPTZ |
| calculated_at | TIMESTAMPTZ |
| created_at | TIMESTAMPTZ |

Valores permitidos en CHECK (v4): `alerts_processed`, `alerts_critical`, `alerts_high`, `incidents_created`, `incidents_resolved`, `actions_executed`, `actions_failed`, `avg_triage_time`, `events_ingested`, `events_failed`, `mtta_minutes`, `mttr_minutes`. En producción pueden existir métricas extra (`wf1_executions`, `pipeline_executions`) si el CHECK fue migrado.

### `soc_error_logs`

| Columna | Tipo |
|---------|------|
| id | BIGSERIAL PK |
| workflow_id | VARCHAR(50) |
| error_type | VARCHAR(100) |
| severity | VARCHAR(20) |
| error_msg | TEXT |
| stack_trace | TEXT |
| timestamp | TIMESTAMPTZ |
| resolved_at | TIMESTAMPTZ |

---

## Vistas materializadas `vw_*`

### `vw_events_timeline`

| Columna | Tipo |
|---------|------|
| hour | TIMESTAMPTZ |
| event_count | BIGINT |

### `vw_top_attackers`

| Columna | Tipo |
|---------|------|
| src_ip | INET |
| attack_count | BIGINT |
| last_seen | TIMESTAMPTZ |
| ip_reputation | INT |
| ip_country | VARCHAR |
| ip_isp | VARCHAR |

### `vw_severity_distribution`

| Columna | Tipo |
|---------|------|
| rule_level | SMALLINT |
| rule_description | TEXT |
| event_count | BIGINT |

### `vw_geo_attacks`

| Columna | Tipo |
|---------|------|
| country | VARCHAR |
| attack_count | BIGINT |
| unique_ips | BIGINT |
| avg_reputation | NUMERIC |
| ip_lat | DOUBLE |
| ip_lon | DOUBLE |

### `vw_mtta_mttr` (stub — no usar en dashboard)

| Columna | Tipo |
|---------|------|
| metric_date | DATE |
| mtta_minutes | NUMERIC |
| mttr_minutes | NUMERIC |

Origen: agregados en `soc_metrics`, no cálculo sobre incidentes reales.

### `vw_error_timeline`

| Columna | Tipo (según SQL en repo) |
|---------|---------------------------|
| hour | TIMESTAMPTZ |
| error_count | BIGINT |
| workflow_id | VARCHAR |
| severity | VARCHAR |

Definición en repo usa `created_at` en `soc_error_logs`; la tabla v4 expone `timestamp`.

### `vw_enrichment_rate`

| Columna | Tipo |
|---------|------|
| total_events | BIGINT |
| enriched_events | BIGINT |
| enrichment_pct | NUMERIC |
| calculated_at | TIMESTAMPTZ |

---

## Tablas legacy (fuera del dashboard principal)

`logs_practica`, `actions` — práctica UFW inicial; sin FK al pipeline `soc_*` actual.
