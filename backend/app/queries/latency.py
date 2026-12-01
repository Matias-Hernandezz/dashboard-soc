from app.queries.filters import real_events

# enriched_at es TIMESTAMP sin zona; la sesión de Neon opera en GMT (tesis § 5.6 y E.5).
SQL_LATENCY = f"""
SELECT
    COUNT(*)::bigint AS n_events,
    percentile_cont(0.5) WITHIN GROUP (
        ORDER BY EXTRACT(EPOCH FROM (e.created_at - e.wazuh_timestamp))
    ) AS ingesta_median,
    percentile_cont(0.95) WITHIN GROUP (
        ORDER BY EXTRACT(EPOCH FROM (e.created_at - e.wazuh_timestamp))
    ) AS ingesta_p95,
    MAX(EXTRACT(EPOCH FROM (e.created_at - e.wazuh_timestamp))) AS ingesta_max,
    COUNT(e.enriched_at) AS n_enriched,
    percentile_cont(0.5) WITHIN GROUP (
        ORDER BY EXTRACT(EPOCH FROM (
            e.enriched_at - (e.created_at AT TIME ZONE 'UTC')
        ))
    ) FILTER (WHERE e.enriched_at IS NOT NULL) AS enriq_median,
    percentile_cont(0.95) WITHIN GROUP (
        ORDER BY EXTRACT(EPOCH FROM (
            e.enriched_at - (e.created_at AT TIME ZONE 'UTC')
        ))
    ) FILTER (WHERE e.enriched_at IS NOT NULL) AS enriq_p95,
    MAX(EXTRACT(EPOCH FROM (
        e.enriched_at - (e.created_at AT TIME ZONE 'UTC')
    ))) FILTER (WHERE e.enriched_at IS NOT NULL) AS enriq_max
FROM soc_events e
WHERE {real_events()}
  AND ($1::timestamptz IS NULL OR e.wazuh_timestamp >= $1)
  AND ($2::timestamptz IS NULL OR e.wazuh_timestamp <= $2)
"""
