"""Consultas de evidencia (whitelist). Solo SELECT parametrizado por rango."""

from dataclasses import dataclass


@dataclass(frozen=True)
class EvidenceQuery:
    query_id: str
    title: str
    description: str
    sql: str


EVIDENCE_CATALOG: dict[str, EvidenceQuery] = {
    "B.0": EvidenceQuery(
        "B.0",
        "Ejecuciones WF1 / pipeline en el rango",
        "Inspirado en B.0 de evidencia_tesis.sql (ventana por period_start).",
        """
        SELECT
            CASE metric_name
                WHEN 'wf1_executions' THEN 'arquitectura anterior (WF1)'
                ELSE 'pipeline unificado'
            END AS arquitectura,
            (period_start AT TIME ZONE 'UTC')::date AS dia_utc,
            COUNT(*)::bigint AS ejecuciones,
            MIN(period_start) AS primera,
            MAX(period_start) AS ultima
        FROM soc_metrics
        WHERE metric_name IN ('wf1_executions', 'pipeline_executions')
          AND period_start >= COALESCE($1::timestamptz, '-infinity'::timestamptz)
          AND period_start <= COALESCE($2::timestamptz, 'infinity'::timestamptz)
        GROUP BY 1, 2
        ORDER BY 2, 1
        """,
    ),
    "B.4": EvidenceQuery(
        "B.4",
        "Completitud de enriquecimiento (población del rango)",
        "Versión simplificada de B.4 sin segmentación por corte.",
        """
        SELECT
            COUNT(*)::bigint AS total,
            COUNT(*) FILTER (WHERE src_ip IS NULL)::bigint AS sin_ip,
            COUNT(*) FILTER (WHERE enriched)::bigint AS enriquecidos,
            COUNT(*) FILTER (WHERE enriched AND ip_country IS NOT NULL)::bigint AS con_pais,
            COUNT(*) FILTER (WHERE enriched AND ip_city IS NOT NULL)::bigint AS con_ciudad,
            COUNT(*) FILTER (WHERE enriched AND ip_reputation IS NULL)::bigint AS reputacion_nula,
            COUNT(*) FILTER (WHERE enriched AND ip_reputation = 0)::bigint AS reputacion_cero
        FROM soc_events e
        WHERE e.id NOT BETWEEN 61 AND 99
          AND e.wazuh_timestamp >= COALESCE($1::timestamptz, '-infinity'::timestamptz)
          AND e.wazuh_timestamp <= COALESCE($2::timestamptz, 'infinity'::timestamptz)
        """,
    ),
    "B.5": EvidenceQuery(
        "B.5",
        "Incidentes en el rango",
        "Conteos por status con vínculo evento/acción (simplificado).",
        """
        SELECT
            i.status,
            COUNT(*)::bigint AS incidentes,
            COUNT(e.id)::bigint AS con_evento,
            COUNT(*) FILTER (
                WHERE EXISTS (SELECT 1 FROM soc_actions a WHERE a.incident_id = i.id)
            )::bigint AS con_accion,
            COUNT(*) FILTER (WHERE i.resolved_at IS NOT NULL)::bigint AS cerrados
        FROM soc_incidents i
        LEFT JOIN soc_events e ON e.id = i.alert_id
        WHERE i.id NOT BETWEEN 1001 AND 1005
          AND i.created_at >= COALESCE($1::timestamptz, '-infinity'::timestamptz)
          AND i.created_at <= COALESCE($2::timestamptz, 'infinity'::timestamptz)
        GROUP BY i.status
        ORDER BY incidentes DESC
        """,
    ),
    "B.5d": EvidenceQuery(
        "B.5d",
        "MTTA / MTTR técnicos en el rango",
        "incident.created_at − wazuh_timestamp; MTTR con resolved_at.",
        """
        SELECT
            COUNT(*)::bigint AS incidentes,
            round(percentile_cont(0.5) WITHIN GROUP (
                ORDER BY EXTRACT(EPOCH FROM (i.created_at - e.wazuh_timestamp))
            )::numeric, 2) AS mtta_mediana_s,
            round(percentile_cont(0.95) WITHIN GROUP (
                ORDER BY EXTRACT(EPOCH FROM (i.created_at - e.wazuh_timestamp))
            )::numeric, 2) AS mtta_p95_s,
            round(MAX(EXTRACT(EPOCH FROM (i.created_at - e.wazuh_timestamp)))::numeric, 2) AS mtta_max_s,
            round(percentile_cont(0.5) WITHIN GROUP (
                ORDER BY EXTRACT(EPOCH FROM (i.resolved_at - e.wazuh_timestamp))
            ) FILTER (WHERE i.resolved_at IS NOT NULL)::numeric, 2) AS mttr_mediana_s
        FROM soc_incidents i
        JOIN soc_events e ON e.id = i.alert_id
        WHERE i.id NOT BETWEEN 1001 AND 1005
          AND e.wazuh_timestamp >= COALESCE($1::timestamptz, '-infinity'::timestamptz)
          AND e.wazuh_timestamp <= COALESCE($2::timestamptz, 'infinity'::timestamptz)
        """,
    ),
    "B.7": EvidenceQuery(
        "B.7",
        "Población eventos vs última hora con actividad",
        "Reflejo simplificado de B.7.",
        """
        SELECT
            COUNT(*)::bigint AS eventos_en_tabla,
            MAX(wazuh_timestamp) AS ultimo_wazuh_timestamp,
            MAX(created_at) AS ultimo_insertado,
            date_trunc('hour', MAX(wazuh_timestamp)) AS ultima_hora_con_evento
        FROM soc_events
        WHERE id NOT BETWEEN 61 AND 99
          AND wazuh_timestamp >= COALESCE($1::timestamptz, '-infinity'::timestamptz)
          AND wazuh_timestamp <= COALESCE($2::timestamptz, 'infinity'::timestamptz)
        """,
    ),
    "B.12": EvidenceQuery(
        "B.12",
        "Eventos con/sin IP por regla (nivel ≥ 5)",
        "Pipeline unificado: presencia de IP de origen.",
        """
        SELECT
            rule_id,
            MAX(rule_description) AS rule_description,
            COUNT(*)::bigint AS total,
            COUNT(*) FILTER (WHERE src_ip IS NOT NULL)::bigint AS con_ip,
            COUNT(*) FILTER (WHERE src_ip IS NULL)::bigint AS sin_ip
        FROM soc_events
        WHERE id NOT BETWEEN 61 AND 99
          AND rule_level >= 5
          AND wazuh_timestamp >= COALESCE($1::timestamptz, '-infinity'::timestamptz)
          AND wazuh_timestamp <= COALESCE($2::timestamptz, 'infinity'::timestamptz)
        GROUP BY rule_id
        ORDER BY total DESC
        LIMIT 25
        """,
    ),
    "B.13": EvidenceQuery(
        "B.13",
        "Escalamiento reglas nivel ≥ 10",
        "Inspirado en B.13 (conteo incidentes por rule_id).",
        """
        SELECT
            e.rule_id,
            MAX(e.rule_level) AS rule_level,
            COUNT(DISTINCT e.id)::bigint AS eventos,
            COUNT(DISTINCT i.id)::bigint AS incidentes,
            COUNT(DISTINCT i.id) FILTER (WHERE i.resolved_at IS NOT NULL)::bigint AS cerrados
        FROM soc_events e
        LEFT JOIN soc_incidents i ON i.alert_id = e.id AND i.id NOT BETWEEN 1001 AND 1005
        WHERE e.id NOT BETWEEN 61 AND 99
          AND e.rule_level >= 10
          AND e.wazuh_timestamp >= COALESCE($1::timestamptz, '-infinity'::timestamptz)
          AND e.wazuh_timestamp <= COALESCE($2::timestamptz, 'infinity'::timestamptz)
        GROUP BY e.rule_id
        ORDER BY eventos DESC
        """,
    ),
}
