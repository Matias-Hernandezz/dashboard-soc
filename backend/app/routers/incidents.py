from datetime import datetime
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.db import fetch_all, fetch_one, get_connection
from app.helpers import parse_range, to_int
from app.masking import mask_ip, mask_text
from app.meta import resolve_git_commit
from app.queries.incidents import (
    SQL_EVENT_ID_FOR_INCIDENT,
    SQL_INCIDENT_ACTIONS,
    SQL_INCIDENT_DETAIL,
    SQL_INCIDENTS_COUNT,
    SQL_INCIDENTS_LIST,
)
from app.queries.trace import SQL_TRACE_EVENT
from app.schemas import envelope
from app.auth import require_session
from app.services.trace_builder import build_trace_payload
from app.timeutil import to_utc_iso

router = APIRouter(prefix="/api", dependencies=[Depends(require_session)])

DateFrom = Annotated[datetime | None, Query(alias="from")]
DateTo = Annotated[datetime | None, Query(alias="to")]


def _respond(data: Any, data_from: datetime | None, data_to: datetime | None) -> dict[str, Any]:
    return envelope(data, data_from, data_to, resolve_git_commit())


def _search_pattern(q: str | None) -> str | None:
    if not q or not q.strip():
        return None
    escaped = q.strip().replace("%", r"\%").replace("_", r"\_")
    return f"%{escaped}%"


def _as_text(value: Any) -> str | None:
    """`soc_events.wazuh_alert_id` es varchar con decimales (id del indexador): no se convierte a entero."""
    return None if value is None else str(value)


def _serialize_incident_row(r: dict[str, Any]) -> dict[str, Any]:
    return {
        "incident_id": to_int(r.get("incident_id")),
        "title": mask_text(r.get("title")),
        "status": r.get("status"),
        "severity": r.get("severity"),
        "priority": to_int(r.get("priority")),
        "created_at": to_utc_iso(r.get("created_at")),
        "resolved_at": to_utc_iso(r.get("resolved_at")),
        "assigned_to": r.get("assigned_to"),
        "event_id": to_int(r.get("event_id")),
        "wazuh_alert_id": _as_text(r.get("wazuh_alert_id")),
        "wazuh_timestamp": to_utc_iso(r.get("wazuh_timestamp")),
        "rule_id": to_int(r.get("rule_id")),
        "rule_level": to_int(r.get("rule_level")),
        "rule_description": mask_text(r.get("rule_description")),
        "src_ip": mask_ip(r.get("src_ip")),
        "ip_country": r.get("ip_country"),
        "ip_reputation": to_int(r.get("ip_reputation")),
        "enriched": r.get("enriched"),
    }


@router.get("/incidents")
def list_incidents(
    from_param: DateFrom = None,
    to_param: DateTo = None,
    nivel: Annotated[int | None, Query(description="rule_level mínimo")] = None,
    regla: Annotated[int | None, Query(alias="regla")] = None,
    estado: Annotated[str | None, Query()] = None,
    q: Annotated[str | None, Query(description="búsqueda en título, regla, ids")] = None,
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20,
) -> dict[str, Any]:
    data_from, data_to = parse_range(from_param, to_param)
    offset = (page - 1) * page_size
    pattern = _search_pattern(q)

    base_params = (data_from, data_to, nivel, regla, estado, pattern)

    with get_connection() as conn:
        count_row = fetch_one(conn, SQL_INCIDENTS_COUNT, base_params) or {}
        rows = fetch_all(conn, SQL_INCIDENTS_LIST, (*base_params, page_size, offset))

    total = to_int(count_row.get("total")) or 0
    items = [_serialize_incident_row(r) for r in rows]

    data = {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }
    return _respond(data if items or total > 0 else {**data, "items": items}, data_from, data_to)


@router.get("/incidents/{incident_id}")
def get_incident(incident_id: int) -> dict[str, Any]:
    with get_connection() as conn:
        row = fetch_one(conn, SQL_INCIDENT_DETAIL, (incident_id,))
        if not row:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incidente no encontrado")
        actions = fetch_all(conn, SQL_INCIDENT_ACTIONS, (incident_id,))

    incident = {
        "id": to_int(row.get("incident_id")),
        "title": mask_text(row.get("title")),
        "description": mask_text(row.get("description")),
        "severity": row.get("severity"),
        "status": row.get("status"),
        "priority": to_int(row.get("priority")),
        "assigned_to": row.get("assigned_to"),
        "assigned_at": to_utc_iso(row.get("assigned_at")),
        "created_at": to_utc_iso(row.get("created_at")),
        "updated_at": to_utc_iso(row.get("updated_at")),
        "resolved_at": to_utc_iso(row.get("resolved_at")),
    }

    event = {
        "id": to_int(row.get("event_id")),
        "wazuh_alert_id": _as_text(row.get("wazuh_alert_id")),
        "wazuh_timestamp": to_utc_iso(row.get("wazuh_timestamp")),
        "rule_id": to_int(row.get("rule_id")),
        "rule_level": to_int(row.get("rule_level")),
        "rule_description": mask_text(row.get("rule_description")),
        "rule_groups": row.get("rule_groups"),
        "agent_name": row.get("agent_name"),
        "src_ip": mask_ip(row.get("src_ip")),
        "dst_ip": mask_ip(row.get("dst_ip")),
        "ip_country": row.get("ip_country"),
        "ip_reputation": to_int(row.get("ip_reputation")),
        "ip_isp": row.get("ip_isp"),
        "enriched": row.get("enriched"),
        "enriched_at": to_utc_iso(row.get("enriched_at")),
        "created_at": to_utc_iso(row.get("event_created_at")),
        "triage_status": row.get("triage_status"),
    }

    action_items = [
        {
            "id": to_int(a.get("id")),
            "action_type": a.get("action_type"),
            "action_result": a.get("action_result"),
            "target_ip": mask_ip(a.get("target_ip")),
            "executed_at": to_utc_iso(a.get("executed_at")),
            "incident_id": to_int(a.get("incident_id")),
        }
        for a in actions
    ]

    data = {
        "incident": incident,
        "event": event,
        "actions": action_items if action_items else None,
    }
    return _respond(data, None, None)


@router.get("/trace/{event_id}")
def trace_event(event_id: int) -> dict[str, Any]:
    with get_connection() as conn:
        row = fetch_one(conn, SQL_TRACE_EVENT, (event_id,))
        if not row:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evento no encontrado")
    payload = build_trace_payload(row)
    return _respond(payload, None, None)


@router.get("/trace/by-incident/{incident_id}")
def trace_by_incident(incident_id: int) -> dict[str, Any]:
    """Resuelve event_id desde incident_id y reutiliza la traza del evento."""
    with get_connection() as conn:
        link = fetch_one(conn, SQL_EVENT_ID_FOR_INCIDENT, (incident_id,))
        if not link:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incidente sin evento vinculado")
        event_id = to_int(link.get("event_id"))
        if event_id is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Incidente sin evento vinculado")
        row = fetch_one(conn, SQL_TRACE_EVENT, (event_id,))
        if not row:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Evento no encontrado")
    payload = build_trace_payload(row)
    return _respond(payload, None, None)
