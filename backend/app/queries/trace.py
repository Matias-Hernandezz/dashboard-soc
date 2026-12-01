from app.queries.filters import real_events, real_incidents

# Traza C1 a C5 de un evento, con el mismo criterio que la consulta E.8 de la tesis
# (`sql/evidencia_p8r.sql`): incidente por `soc_incidents.alert_id = soc_events.id`
# y C4 como igualdad entre `vw_events_timeline` y `soc_events` en la hora del evento.
SQL_TRACE_EVENT = f"""
SELECT
    e.id AS event_id,
    e.wazuh_alert_id,
    e.wazuh_timestamp,
    e.created_at AS event_created_at,
    e.enriched,
    e.enriched_at,
    e.ip_country,
    e.ip_reputation,
    host(e.src_ip) AS src_ip,
    i.id AS incident_id,
    i.created_at AS incident_created_at,
    i.resolved_at AS incident_resolved_at,
    i.status AS incident_status,
    (
        SELECT sa.executed_at
        FROM soc_actions sa
        WHERE sa.incident_id = i.id
          AND sa.action_type = 'notify'
        ORDER BY sa.executed_at ASC NULLS LAST, sa.id ASC
        LIMIT 1
    ) AS notify_executed_at,
    (
        SELECT v.event_count
        FROM vw_events_timeline v
        WHERE v.hour = date_trunc('hour', e.wazuh_timestamp)
    ) AS view_event_count,
    (
        SELECT COUNT(*)::bigint
        FROM soc_events x
        WHERE date_trunc('hour', x.wazuh_timestamp) = date_trunc('hour', e.wazuh_timestamp)
    ) AS table_event_count
FROM soc_events e
LEFT JOIN LATERAL (
    SELECT si.*
    FROM soc_incidents si
    WHERE si.alert_id = e.id
      AND {real_incidents('si')}
    ORDER BY si.created_at ASC, si.id ASC
    LIMIT 1
) i ON TRUE
WHERE e.id = %s
  AND {real_events()}
"""
