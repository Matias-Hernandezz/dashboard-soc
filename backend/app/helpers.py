from datetime import datetime
from decimal import Decimal
from typing import Any


def parse_range(from_param: datetime | None, to_param: datetime | None) -> tuple[datetime | None, datetime | None]:
    if from_param and to_param and from_param > to_param:
        return to_param, from_param
    return from_param, to_param


def to_float(value: Any) -> float | None:
    if value is None:
        return None
    if isinstance(value, Decimal):
        return float(value)
    return float(value)


def to_int(value: Any) -> int | None:
    if value is None:
        return None
    return int(value)


def latency_stats(
    median: Any,
    p95: Any,
    max_val: Any,
    sample_count: Any,
) -> dict[str, Any]:
    n = to_int(sample_count)
    if n is not None and n == 0:
        return {
            "median_seconds": None,
            "p95_seconds": None,
            "max_seconds": None,
            "sample_count": 0,
        }
    return {
        "median_seconds": round(to_float(median), 2) if median is not None else None,
        "p95_seconds": round(to_float(p95), 2) if p95 is not None else None,
        "max_seconds": round(to_float(max_val), 2) if max_val is not None else None,
        "sample_count": n,
    }
