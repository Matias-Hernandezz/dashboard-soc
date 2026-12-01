from app.queries.filters import real_events

SQL_PIPELINE_SNAPSHOT = """
SELECT
    MAX(wazuh_timestamp) AS last_wazuh_timestamp,
    MAX(created_at) AS last_event_created_at,
    EXTRACT(EPOCH FROM (NOW() AT TIME ZONE 'UTC' - MAX(wazuh_timestamp))) AS ingest_lag_seconds,
    COUNT(*) FILTER (
        WHERE wazuh_timestamp >= NOW() - INTERVAL '24 hours'
    )::bigint AS events_last_24h
FROM soc_events
"""

SQL_EVENTS_LAST_24H = """
SELECT
    date_trunc('hour', wazuh_timestamp) AS hour,
    COUNT(*)::bigint AS event_count
FROM soc_events
WHERE wazuh_timestamp >= NOW() - INTERVAL '24 hours'
GROUP BY 1
ORDER BY 1
"""

SQL_ERROR_LOGS_SUMMARY = """
SELECT
    COUNT(*)::bigint AS error_count_24h,
    MAX(created_at) AS last_error_at
FROM soc_error_logs
WHERE created_at >= NOW() - INTERVAL '24 hours'
"""

SQL_MITRE_COUNTS = f"""
SELECT e.rule_id, COUNT(*)::bigint AS trigger_count
FROM soc_events e
WHERE {real_events()}
  AND e.wazuh_timestamp >= COALESCE($1::timestamptz, '-infinity'::timestamptz)
  AND e.wazuh_timestamp <= COALESCE($2::timestamptz, 'infinity'::timestamptz)
  AND e.rule_id = ANY($3::bigint[])
GROUP BY e.rule_id
"""

SQL_GEO_WORLD = f"""
SELECT
    e.ip_country AS country,
    COUNT(*)::bigint AS event_count,
    ROUND(AVG(e.ip_lat)::numeric, 4) AS lat,
    ROUND(AVG(e.ip_lon)::numeric, 4) AS lon
FROM soc_events e
WHERE {real_events()}
  AND e.ip_country IS NOT NULL
  AND e.ip_lat IS NOT NULL
  AND e.ip_lon IS NOT NULL
  AND e.wazuh_timestamp >= COALESCE($1::timestamptz, '-infinity'::timestamptz)
  AND e.wazuh_timestamp <= COALESCE($2::timestamptz, 'infinity'::timestamptz)
GROUP BY e.ip_country
ORDER BY event_count DESC
"""
