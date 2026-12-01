import re
from datetime import datetime
from typing import Any

from app.db import fetch_all
from app.masking import mask_ip, mask_text
from app.timeutil import to_utc_iso

IP_COLUMN_RE = re.compile(r"(^|_)(ip|src_ip|dst_ip|target_ip)($|_)", re.I)


def serialize_cell(key: str, value: Any) -> Any:
    if value is None:
        return None
    if isinstance(value, datetime):
        return to_utc_iso(value)
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return value
    if IP_COLUMN_RE.search(key):
        return mask_ip(str(value))
    if isinstance(value, str):
        return mask_text(value)
    return value


def run_evidence_query(conn: Any, sql: str, data_from: datetime | None, data_to: datetime | None) -> dict[str, Any]:
    rows = fetch_all(conn, sql, (data_from, data_to))
    if not rows:
        return {"columns": [], "rows": [], "row_count": 0}
    columns = list(rows[0].keys())
    serialized = [
        {col: serialize_cell(col, row.get(col)) for col in columns}
        for row in rows
    ]
    return {"columns": columns, "rows": serialized, "row_count": len(serialized)}
