from datetime import date, datetime, timezone
from typing import Any


def to_utc_iso(value: Any) -> str | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc).isoformat()
        return value.astimezone(timezone.utc).isoformat()
    if isinstance(value, date):
        return datetime.combine(value, datetime.min.time(), tzinfo=timezone.utc).isoformat()
    return str(value)


def to_utc_datetime(value: Any) -> datetime | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)
    return None


def delta_seconds(from_ts: Any, to_ts: Any) -> float | None:
    start = to_utc_datetime(from_ts)
    end = to_utc_datetime(to_ts)
    if start is None or end is None:
        return None
    return round((end - start).total_seconds(), 3)
