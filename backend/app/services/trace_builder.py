from typing import Any

from app.timeutil import delta_seconds, to_utc_iso


def build_trace_payload(row: dict[str, Any] | None) -> dict[str, Any] | None:
    if not row:
        return None

    wazuh_ts = row.get("wazuh_timestamp")
    ingested_ts = row.get("event_created_at")
    enriched = row.get("enriched") is True
    enriched_ts = row.get("enriched_at") if enriched else None
    incident_ts = row.get("incident_created_at")
    notify_ts = row.get("notify_executed_at")
    resolved_ts = row.get("incident_resolved_at")

    step_defs = [
        ("wazuh_alert", "Alerta Wazuh", wazuh_ts),
        ("event_persisted", "Fila en soc_events", ingested_ts),
        ("enrichment", "Enriquecimiento", enriched_ts),
        ("incident", "Incidente creado", incident_ts),
        ("notification", "Notificación", notify_ts),
        ("closure", "Cierre de incidente", resolved_ts),
    ]

    steps: list[dict[str, Any]] = []
    prev_ts: Any = None
    for key, label, ts in step_defs:
        delta = delta_seconds(prev_ts, ts) if prev_ts is not None and ts is not None else None
        if ts is not None:
            prev_ts = ts
        steps.append(
            {
                "key": key,
                "label": label,
                "timestamp": to_utc_iso(ts),
                "delta_seconds": delta,
                "since_alert_seconds": delta_seconds(wazuh_ts, ts),
            },
        )

    summary: dict[str, float | None] = {
        "wazuh_to_incident_seconds": delta_seconds(wazuh_ts, incident_ts),
        "wazuh_to_closure_seconds": delta_seconds(wazuh_ts, resolved_ts),
    }

    view_count = row.get("view_event_count")
    table_count = row.get("table_event_count")

    return {
        "event_id": row.get("event_id"),
        "incident_id": row.get("incident_id"),
        "wazuh_alert_id": row.get("wazuh_alert_id"),
        "steps": steps,
        "summary": summary,
        "view_check": {"view_event_count": view_count, "table_event_count": table_count},
        "conditions": _conditions(row, wazuh_ts, ingested_ts, enriched_ts, incident_ts, notify_ts, resolved_ts),
    }


def _conditions(
    row: dict[str, Any],
    wazuh_ts: Any,
    ingested_ts: Any,
    enriched_ts: Any,
    incident_ts: Any,
    notify_ts: Any,
    resolved_ts: Any,
) -> dict[str, bool]:
    """Condiciones C1 a C5 de la hipótesis, tal como las define la tesis (§ 1.3)."""
    has_ip = row.get("src_ip") is not None
    view_count = row.get("view_event_count")
    table_count = row.get("table_event_count")
    return {
        # C1: alerta con marca temporal e IP de origen.
        "C1": wazuh_ts is not None and has_ip,
        # C2: fila con IP, enriched = true, reputación y país no nulos.
        "C2": has_ip
        and enriched_ts is not None
        and row.get("ip_reputation") is not None
        and row.get("ip_country") is not None,
        # C3: incidente y acción vinculados, con marcas de creación y cierre.
        "C3": row.get("incident_id") is not None
        and notify_ts is not None
        and incident_ts is not None
        and resolved_ts is not None,
        # C4: la vista materializada refleja la hora del evento con el mismo conteo que la tabla.
        "C4": view_count is not None and table_count is not None and int(view_count) == int(table_count),
        # C5: todas las marcas que permiten calcular ingesta, enriquecimiento y cierre.
        "C5": all(ts is not None for ts in (wazuh_ts, ingested_ts, enriched_ts, incident_ts, resolved_ts)),
    }
