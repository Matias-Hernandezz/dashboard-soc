import json
from datetime import datetime
from pathlib import Path
from typing import Annotated, Any

import psycopg
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.db import fetch_all, fetch_one, get_connection
from app.evidence.catalog import EVIDENCE_CATALOG
from app.evidence.executor import run_evidence_query
from app.auth import require_session
from app.helpers import parse_range, to_float, to_int
from app.meta import resolve_git_commit
from app.queries.pipeline import (
    SQL_ERROR_LOGS_SUMMARY,
    SQL_EVENTS_LAST_24H,
    SQL_GEO_WORLD,
    SQL_MITRE_COUNTS,
    SQL_PIPELINE_SNAPSHOT,
)
from app.schemas import envelope
from app.services.mitre import load_mitre_map, rules_by_technique
from app.timeutil import to_utc_iso

router = APIRouter(prefix="/api", dependencies=[Depends(require_session)])

DateFrom = Annotated[datetime | None, Query(alias="from")]
DateTo = Annotated[datetime | None, Query(alias="to")]

CAMPAIGNS_PATH = Path(__file__).resolve().parent.parent / "data" / "campaigns.json"


def _respond(data: Any, data_from: datetime | None, data_to: datetime | None) -> dict[str, Any]:
    return envelope(data, data_from, data_to, resolve_git_commit())


@router.get("/pipeline/salud")
def pipeline_health() -> dict[str, Any]:
    with get_connection() as conn:
        snap = fetch_one(conn, SQL_PIPELINE_SNAPSHOT, ()) or {}
        series = fetch_all(conn, SQL_EVENTS_LAST_24H, ())
        errors_row: dict[str, Any] | None = None
        errors_error: str | None = None
        try:
            errors_row = fetch_one(conn, SQL_ERROR_LOGS_SUMMARY, ())
        except psycopg.Error as exc:
            errors_error = str(exc)

    errors_block: dict[str, Any]
    if errors_error:
        errors_block = {
            "available": False,
            "error_count_24h": None,
            "last_error_at": None,
            "message": "soc_error_logs no accesible",
        }
    elif not errors_row or (to_int(errors_row.get("error_count_24h")) or 0) == 0:
        errors_block = {
            "available": True,
            "error_count_24h": to_int(errors_row.get("error_count_24h")) if errors_row else 0,
            "last_error_at": to_utc_iso(errors_row.get("last_error_at")) if errors_row else None,
            "message": None,
        }
    else:
        errors_block = {
            "available": True,
            "error_count_24h": to_int(errors_row.get("error_count_24h")),
            "last_error_at": to_utc_iso(errors_row.get("last_error_at")),
            "message": None,
        }

    data = {
        "last_wazuh_timestamp": to_utc_iso(snap.get("last_wazuh_timestamp")),
        "last_event_created_at": to_utc_iso(snap.get("last_event_created_at")),
        "ingest_lag_seconds": round(to_float(snap.get("ingest_lag_seconds")) or 0, 3)
        if snap.get("ingest_lag_seconds") is not None
        else None,
        "events_last_24h": to_int(snap.get("events_last_24h")),
        "events_by_hour_last_24h": [
            {"hour": to_utc_iso(r["hour"]), "event_count": to_int(r["event_count"])}
            for r in series
        ]
        if series
        else None,
        "errors": errors_block,
    }
    return _respond(data, None, None)


@router.get("/mitre/grid")
def mitre_grid(from_param: DateFrom = None, to_param: DateTo = None) -> dict[str, Any]:
    data_from, data_to = parse_range(from_param, to_param)
    by_rule, catalog_rules = rules_by_technique()
    rule_ids = list(by_rule.keys())
    if not rule_ids:
        return _respond(None, data_from, data_to)

    with get_connection() as conn:
        rows = fetch_all(conn, SQL_MITRE_COUNTS, (data_from, data_to, rule_ids))

    counts: dict[int, int] = {to_int(r["rule_id"]) or 0: to_int(r["trigger_count"]) or 0 for r in rows}
    techniques: dict[str, dict[str, Any]] = {}
    for rule_id, meta in by_rule.items():
        tid = meta["technique_id"]
        bucket = techniques.setdefault(
            tid,
            {
                "technique_id": tid,
                "technique_name": meta.get("technique_name"),
                "tactic": meta.get("tactic"),
                "trigger_count": 0,
                "rules": [],
            },
        )
        c = counts.get(rule_id, 0)
        bucket["trigger_count"] = (bucket["trigger_count"] or 0) + c
        bucket["rules"].append({"rule_id": rule_id, "trigger_count": c})

    data = {
        "meta": load_mitre_map().get("_meta"),
        "techniques": sorted(techniques.values(), key=lambda x: x["technique_id"]),
        "unmapped_rules_in_catalog": catalog_rules,
    }
    return _respond(data, data_from, data_to)


@router.get("/geo/world")
def geo_world(from_param: DateFrom = None, to_param: DateTo = None) -> dict[str, Any]:
    data_from, data_to = parse_range(from_param, to_param)
    with get_connection() as conn:
        rows = fetch_all(conn, SQL_GEO_WORLD, (data_from, data_to))
    items = [
        {
            "country": r["country"],
            "event_count": to_int(r["event_count"]),
            "lat": to_float(r["lat"]),
            "lon": to_float(r["lon"]),
        }
        for r in rows
    ]
    return _respond(items if items else None, data_from, data_to)


@router.get("/campaigns")
def campaigns() -> dict[str, Any]:
    with CAMPAIGNS_PATH.open(encoding="utf-8") as fh:
        data = json.load(fh)
    return _respond(data.get("campanas", data), None, None)


@router.get("/evidence")
def evidence_catalog() -> dict[str, Any]:
    items = [
        {"query_id": q.query_id, "title": q.title, "description": q.description}
        for q in EVIDENCE_CATALOG.values()
    ]
    return _respond(items, None, None)


@router.get("/evidence/{query_id}")
def evidence_run(query_id: str, from_param: DateFrom = None, to_param: DateTo = None) -> dict[str, Any]:
    data_from, data_to = parse_range(from_param, to_param)
    spec = EVIDENCE_CATALOG.get(query_id)
    if not spec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Consulta no permitida")
    with get_connection() as conn:
        result = run_evidence_query(conn, spec.sql, data_from, data_to)
    payload = {
        "query_id": spec.query_id,
        "title": spec.title,
        "description": spec.description,
        **result,
    }
    return _respond(payload if result["row_count"] else None, data_from, data_to)
