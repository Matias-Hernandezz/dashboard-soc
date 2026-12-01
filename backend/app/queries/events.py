from app.queries.filters import real_events

SQL_EVENTS_BY_HOUR = f"""
SELECT
    date_trunc('hour', e.wazuh_timestamp) AS hour,
    COUNT(*)::bigint AS event_count
FROM soc_events e
WHERE {real_events()}
  AND ($1::timestamptz IS NULL OR e.wazuh_timestamp >= $1)
  AND ($2::timestamptz IS NULL OR e.wazuh_timestamp <= $2)
GROUP BY 1
ORDER BY 1
"""

SQL_EVENTS_BY_LEVEL = f"""
SELECT
    e.rule_level,
    COUNT(*)::bigint AS event_count
FROM soc_events e
WHERE {real_events()}
  AND e.rule_level IS NOT NULL
  AND ($1::timestamptz IS NULL OR e.wazuh_timestamp >= $1)
  AND ($2::timestamptz IS NULL OR e.wazuh_timestamp <= $2)
GROUP BY e.rule_level
ORDER BY e.rule_level DESC
"""

SQL_TOP_RULES = f"""
SELECT
    e.rule_id,
    MAX(e.rule_description) AS rule_description,
    MAX(e.rule_level) AS rule_level,
    COUNT(*)::bigint AS event_count
FROM soc_events e
WHERE {real_events()}
  AND e.rule_id IS NOT NULL
  AND ($1::timestamptz IS NULL OR e.wazuh_timestamp >= $1)
  AND ($2::timestamptz IS NULL OR e.wazuh_timestamp <= $2)
GROUP BY e.rule_id
ORDER BY event_count DESC
LIMIT 20
"""

SQL_TOP_IPS = f"""
SELECT
    host(e.src_ip) AS src_ip,
    COUNT(*)::bigint AS event_count,
    MAX(e.ip_country) AS ip_country,
    MAX(e.ip_reputation) AS ip_reputation
FROM soc_events e
WHERE {real_events()}
  AND e.src_ip IS NOT NULL
  AND ($1::timestamptz IS NULL OR e.wazuh_timestamp >= $1)
  AND ($2::timestamptz IS NULL OR e.wazuh_timestamp <= $2)
GROUP BY e.src_ip
ORDER BY event_count DESC
LIMIT 20
"""

SQL_COUNTRIES = f"""
SELECT
    e.ip_country AS country,
    COUNT(*)::bigint AS event_count,
    COUNT(DISTINCT e.src_ip)::bigint AS unique_ips
FROM soc_events e
WHERE {real_events()}
  AND e.ip_country IS NOT NULL
  AND ($1::timestamptz IS NULL OR e.wazuh_timestamp >= $1)
  AND ($2::timestamptz IS NULL OR e.wazuh_timestamp <= $2)
GROUP BY e.ip_country
ORDER BY event_count DESC
"""

SQL_REPUTATION_DISTRIBUTION = f"""
SELECT
    CASE
        WHEN e.ip_reputation IS NULL THEN 'sin_dato'
        WHEN e.ip_reputation = 0 THEN '0'
        WHEN e.ip_reputation BETWEEN 1 AND 25 THEN '1-25'
        WHEN e.ip_reputation BETWEEN 26 AND 50 THEN '26-50'
        WHEN e.ip_reputation BETWEEN 51 AND 75 THEN '51-75'
        ELSE '76-100'
    END AS bucket,
    COUNT(*)::bigint AS event_count
FROM soc_events e
WHERE {real_events()}
  AND ($1::timestamptz IS NULL OR e.wazuh_timestamp >= $1)
  AND ($2::timestamptz IS NULL OR e.wazuh_timestamp <= $2)
GROUP BY 1
ORDER BY 1
"""
