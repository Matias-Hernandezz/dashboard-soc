from datetime import datetime
from typing import Annotated, Any

import psycopg
from fastapi import APIRouter, Depends, Query

from app.db import fetch_all, fetch_one, get_connection
from app.helpers import latency_stats, parse_range, to_float, to_int
from app.masking import mask_ip, mask_text
from app.meta import resolve_git_commit
from app.queries.events import (
    SQL_COUNTRIES,
    SQL_EVENTS_BY_HOUR,
    SQL_EVENTS_BY_LEVEL,
    SQL_REPUTATION_DISTRIBUTION,
    SQL_TOP_IPS,
    SQL_TOP_RULES,
)
from app.queries.incidents import SQL_INCIDENTS_BY_STATUS
from app.queries.kpis import SQL_KPIS
from app.queries.latency import SQL_LATENCY
from app.queries.mtta_mttr import SQL_MTTA_MTTR
from app.schemas import envelope
from app.auth import require_session

router = APIRouter(prefix="/api", dependencies=[Depends(require_session)])

DateFrom = Annotated[datetime | None, Query(alias="from")]
DateTo = Annotated[datetime | None, Query(alias="to")]


def _respond(data: Any, data_from: datetime | None, data_to: datetime | None) -> dict[str, Any]:
    return envelope(data, data_from, data_to, resolve_git_commit())


@router.get("/kpis")
def kpis(
    from_param: DateFrom = None,
    to_param: DateTo = None,
) -> dict[str, Any]:
    data_from, data_to = parse_range(from_param, to_param)
    with get_connection() as conn:
        row = fetch_one(conn, SQL_KPIS, (data_from, data_to)) or {}
    total = to_int(row.get("total_events"))
    data = {
        "total_events": total if total != 0 or row else None,
        "events_level_gte_10": to_int(row.get("events_level_gte_10")),
        "active_incidents": to_int(row.get("active_incidents")),
        "enrichment_rate": to_float(row.get("enrichment_rate")),
        "events_public_ip": to_int(row.get("events_public_ip")),
        "enrichment_rate_public_ip": to_float(row.get("enrichment_rate_public_ip")),
    }
    if total == 0 and not any(v for v in [data["events_level_gte_10"], data["active_incidents"]]):
        data["total_events"] = 0 if row else None
    return _respond(data, data_from, data_to)


@router.get("/events/by-hour")
def events_by_hour(from_param: DateFrom = None, to_param: DateTo = None) -> dict[str, Any]:
    data_from, data_to = parse_range(from_param, to_param)
    with get_connection() as conn:
        rows = fetch_all(conn, SQL_EVENTS_BY_HOUR, (data_from, data_to))
    items = [
        {"hour": r["hour"], "event_count": to_int(r["event_count"])}
        for r in rows
    ]
    return _respond(items if items else None, data_from, data_to)


@router.get("/events/by-level")
def events_by_level(from_param: DateFrom = None, to_param: DateTo = None) -> dict[str, Any]:
    data_from, data_to = parse_range(from_param, to_param)
    with get_connection() as conn:
        rows = fetch_all(conn, SQL_EVENTS_BY_LEVEL, (data_from, data_to))
    items = [
        {"rule_level": to_int(r["rule_level"]), "event_count": to_int(r["event_count"])}
        for r in rows
    ]
    return _respond(items if items else None, data_from, data_to)


@router.get("/rules/top")
def rules_top(from_param: DateFrom = None, to_param: DateTo = None) -> dict[str, Any]:
    data_from, data_to = parse_range(from_param, to_param)
    with get_connection() as conn:
        rows = fetch_all(conn, SQL_TOP_RULES, (data_from, data_to))
    items = [
        {
            "rule_id": to_int(r["rule_id"]),
            "rule_description": mask_text(r["rule_description"]),
            "rule_level": to_int(r["rule_level"]),
            "event_count": to_int(r["event_count"]),
        }
        for r in rows
    ]
    return _respond(items if items else None, data_from, data_to)


@router.get("/ips/top")
def ips_top(from_param: DateFrom = None, to_param: DateTo = None) -> dict[str, Any]:
    data_from, data_to = parse_range(from_param, to_param)
    with get_connection() as conn:
        rows = fetch_all(conn, SQL_TOP_IPS, (data_from, data_to))
    items = [
        {
            "src_ip": mask_ip(r["src_ip"]),
            "event_count": to_int(r["event_count"]),
            "ip_country": r["ip_country"],
            "ip_reputation": to_int(r["ip_reputation"]),
        }
        for r in rows
    ]
    return _respond(items if items else None, data_from, data_to)


@router.get("/countries")
def countries(from_param: DateFrom = None, to_param: DateTo = None) -> dict[str, Any]:
    data_from, data_to = parse_range(from_param, to_param)
    with get_connection() as conn:
        rows = fetch_all(conn, SQL_COUNTRIES, (data_from, data_to))
    items = [
        {
            "country": r["country"],
            "event_count": to_int(r["event_count"]),
            "unique_ips": to_int(r["unique_ips"]),
        }
        for r in rows
    ]
    return _respond(items if items else None, data_from, data_to)


@router.get("/reputation/distribution")
def reputation_distribution(from_param: DateFrom = None, to_param: DateTo = None) -> dict[str, Any]:
    data_from, data_to = parse_range(from_param, to_param)
    with get_connection() as conn:
        rows = fetch_all(conn, SQL_REPUTATION_DISTRIBUTION, (data_from, data_to))
    items = [
        {"bucket": r["bucket"], "event_count": to_int(r["event_count"])}
        for r in rows
    ]
    return _respond(items if items else None, data_from, data_to)


@router.get("/incidents/by-status")
def incidents_by_status(from_param: DateFrom = None, to_param: DateTo = None) -> dict[str, Any]:
    data_from, data_to = parse_range(from_param, to_param)
    with get_connection() as conn:
        rows = fetch_all(conn, SQL_INCIDENTS_BY_STATUS, (data_from, data_to))
    items = [
        {"status": r["status"], "incident_count": to_int(r["incident_count"])}
        for r in rows
    ]
    return _respond(items if items else None, data_from, data_to)


@router.get("/latency")
def latency(from_param: DateFrom = None, to_param: DateTo = None) -> dict[str, Any]:
    data_from, data_to = parse_range(from_param, to_param)
    with get_connection() as conn:
        row = fetch_one(conn, SQL_LATENCY, (data_from, data_to)) or {}
    n_events = to_int(row.get("n_events")) or 0
    n_enriched = to_int(row.get("n_enriched")) or 0
    data = {
        "ingestion": latency_stats(
            row.get("ingesta_median"),
            row.get("ingesta_p95"),
            row.get("ingesta_max"),
            n_events,
        ),
        "enrichment": latency_stats(
            row.get("enriq_median"),
            row.get("enriq_p95"),
            row.get("enriq_max"),
            n_enriched,
        ),
    }
    if n_events == 0:
        data = {
            "ingestion": latency_stats(None, None, None, 0),
            "enrichment": latency_stats(None, None, None, 0),
        }
    return _respond(data, data_from, data_to)


@router.get("/mtta-mttr")
def mtta_mttr(from_param: DateFrom = None, to_param: DateTo = None) -> dict[str, Any]:
    data_from, data_to = parse_range(from_param, to_param)
    with get_connection() as conn:
        row = fetch_one(conn, SQL_MTTA_MTTR, (data_from, data_to)) or {}
    incident_count = to_int(row.get("incident_count")) or 0
    resolved_count = to_int(row.get("resolved_count")) or 0
    if incident_count == 0:
        data = {
            "incident_count": 0,
            "mtta": latency_stats(None, None, None, 0),
            "mttr": latency_stats(None, None, None, 0),
        }
    else:
        data = {
            "incident_count": incident_count,
            "mtta": latency_stats(
                row.get("mtta_median"),
                row.get("mtta_p95"),
                row.get("mtta_max"),
                incident_count,
            ),
            "mttr": latency_stats(
                row.get("mttr_median"),
                row.get("mttr_p95"),
                row.get("mttr_max"),
                resolved_count,
            ),
        }
        if resolved_count == 0:
            data["mttr"] = latency_stats(None, None, None, 0)
    return _respond(data, data_from, data_to)
