from app.queries.filters import OPEN_INCIDENT, public_ip, real_events, real_incidents

SQL_KPIS = f"""
SELECT
    COUNT(*)::bigint AS total_events,
    COUNT(*) FILTER (WHERE e.rule_level >= 10)::bigint AS events_level_gte_10,
    (
        SELECT COUNT(*)::bigint
        FROM soc_incidents i
        WHERE {OPEN_INCIDENT}
          AND {real_incidents()}
          AND ($1::timestamptz IS NULL OR i.created_at >= $1)
          AND ($2::timestamptz IS NULL OR i.created_at <= $2)
    ) AS active_incidents,
    CASE
        WHEN COUNT(*) = 0 THEN NULL
        ELSE ROUND(
            (COUNT(*) FILTER (WHERE e.enriched = true)::numeric / COUNT(*)::numeric) * 100.0,
            2
        )
    END AS enrichment_rate,
    COUNT(*) FILTER (WHERE {public_ip()})::bigint AS events_public_ip,
    CASE
        WHEN COUNT(*) FILTER (WHERE {public_ip()}) = 0 THEN NULL
        ELSE ROUND(
            (
                COUNT(*) FILTER (WHERE {public_ip()} AND e.enriched = true AND e.ip_country IS NOT NULL)::numeric
                / COUNT(*) FILTER (WHERE {public_ip()})::numeric
            ) * 100.0,
            2
        )
    END AS enrichment_rate_public_ip
FROM soc_events e
WHERE {real_events()}
  AND ($1::timestamptz IS NULL OR e.wazuh_timestamp >= $1)
  AND ($2::timestamptz IS NULL OR e.wazuh_timestamp <= $2)
"""
