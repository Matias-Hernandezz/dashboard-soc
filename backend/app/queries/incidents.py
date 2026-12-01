from app.queries.filters import incident_event_join, real_incidents

SQL_INCIDENTS_BY_STATUS = f"""
SELECT
    status,
    COUNT(*)::bigint AS incident_count
FROM soc_incidents i
WHERE {real_incidents()}
  AND ($1::timestamptz IS NULL OR i.created_at >= $1)
  AND ($2::timestamptz IS NULL OR i.created_at <= $2)
GROUP BY status
ORDER BY status
"""

SQL_INCIDENTS_WHERE = f"""
WHERE {real_incidents()}
  AND ($1::timestamptz IS NULL OR i.created_at >= $1)
  AND ($2::timestamptz IS NULL OR i.created_at <= $2)
  AND ($3::smallint IS NULL OR e.rule_level >= $3)
  AND ($4::bigint IS NULL OR e.rule_id = $4)
  AND ($5::varchar IS NULL OR i.status = $5)
  AND (
    $6::text IS NULL
    OR i.title ILIKE $6
    OR COALESCE(i.description, '') ILIKE $6
    OR COALESCE(e.rule_description, '') ILIKE $6
    OR CAST(e.wazuh_alert_id AS text) ILIKE $6
    OR CAST(e.id AS text) ILIKE $6
    OR CAST(i.id AS text) ILIKE $6
  )
"""

SQL_INCIDENTS_COUNT = f"""
SELECT COUNT(*)::bigint AS total
FROM soc_incidents i
{incident_event_join(kind="LEFT JOIN")}
{SQL_INCIDENTS_WHERE}
"""

SQL_INCIDENTS_LIST = f"""
SELECT
    i.id AS incident_id,
    i.title,
    i.status,
    i.severity,
    i.priority,
    i.created_at,
    i.resolved_at,
    i.assigned_to,
    e.id AS event_id,
    e.wazuh_alert_id,
    e.wazuh_timestamp,
    e.rule_id,
    e.rule_level,
    e.rule_description,
    host(e.src_ip) AS src_ip,
    e.ip_country,
    e.ip_reputation,
    e.enriched
FROM soc_incidents i
{incident_event_join(kind="LEFT JOIN")}
{SQL_INCIDENTS_WHERE}
ORDER BY i.created_at DESC
LIMIT $7 OFFSET $8
"""

SQL_INCIDENT_DETAIL = f"""
SELECT
    i.id AS incident_id,
    i.title,
    i.description,
    i.severity,
    i.status,
    i.priority,
    i.assigned_to,
    i.assigned_at,
    i.created_at,
    i.updated_at,
    i.resolved_at,
    e.id AS event_id,
    e.wazuh_alert_id,
    e.wazuh_timestamp,
    e.rule_id,
    e.rule_level,
    e.rule_description,
    e.rule_groups,
    e.agent_name,
    host(e.src_ip) AS src_ip,
    host(e.dst_ip) AS dst_ip,
    e.ip_country,
    e.ip_reputation,
    e.ip_isp,
    e.enriched,
    e.enriched_at,
    e.created_at AS event_created_at,
    e.triage_status
FROM soc_incidents i
{incident_event_join(kind="LEFT JOIN")}
WHERE i.id = $1
  AND {real_incidents()}
"""

SQL_INCIDENT_ACTIONS = """
SELECT
    id,
    incident_id,
    action_type,
    action_result,
    host(target_ip) AS target_ip,
    executed_at,
    details
FROM soc_actions
WHERE incident_id = $1
ORDER BY executed_at ASC NULLS LAST, id ASC
"""

SQL_EVENT_ID_FOR_INCIDENT = f"""
SELECT e.id AS event_id
FROM soc_incidents i
{incident_event_join()}
WHERE i.id = $1
  AND {real_incidents()}
"""
