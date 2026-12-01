from app.queries.filters import incident_event_join, real_incidents

# MTTA técnico = incidente.created_at − evento.wazuh_timestamp; MTTR técnico = incidente.resolved_at − evento.wazuh_timestamp
# (tesis § 2.9). Población: incidentes reales cuyo evento cae en el rango, como B.5d (en el corpus: 55, 64,62 s y 70,17 s).
SQL_MTTA_MTTR = f"""
SELECT
    COUNT(*)::bigint AS incident_count,
    percentile_cont(0.5) WITHIN GROUP (
        ORDER BY EXTRACT(EPOCH FROM (i.created_at - e.wazuh_timestamp))
    ) AS mtta_median,
    percentile_cont(0.95) WITHIN GROUP (
        ORDER BY EXTRACT(EPOCH FROM (i.created_at - e.wazuh_timestamp))
    ) AS mtta_p95,
    MAX(EXTRACT(EPOCH FROM (i.created_at - e.wazuh_timestamp))) AS mtta_max,
    COUNT(*) FILTER (WHERE i.resolved_at IS NOT NULL)::bigint AS resolved_count,
    percentile_cont(0.5) WITHIN GROUP (
        ORDER BY EXTRACT(EPOCH FROM (i.resolved_at - e.wazuh_timestamp))
    ) FILTER (WHERE i.resolved_at IS NOT NULL) AS mttr_median,
    percentile_cont(0.95) WITHIN GROUP (
        ORDER BY EXTRACT(EPOCH FROM (i.resolved_at - e.wazuh_timestamp))
    ) FILTER (WHERE i.resolved_at IS NOT NULL) AS mttr_p95,
    MAX(EXTRACT(EPOCH FROM (i.resolved_at - e.wazuh_timestamp)))
        FILTER (WHERE i.resolved_at IS NOT NULL) AS mttr_max
FROM soc_incidents i
{incident_event_join()}
WHERE {real_incidents()}
  AND ($1::timestamptz IS NULL OR e.wazuh_timestamp >= $1)
  AND ($2::timestamptz IS NULL OR e.wazuh_timestamp <= $2)
"""
