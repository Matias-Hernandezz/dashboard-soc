from datetime import datetime, timezone
from typing import Any, Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class DataRange(BaseModel):
    from_: datetime | None = Field(None, alias="from")
    to: datetime | None = None

    model_config = {"populate_by_name": True}


class ApiEnvelope(BaseModel, Generic[T]):
    generated_at: datetime
    data_range: DataRange
    git_commit: str
    data: T


class HealthData(BaseModel):
    status: str
    database: str


class KpisData(BaseModel):
    total_events: int | None
    events_level_gte_10: int | None
    active_incidents: int | None
    enrichment_rate: float | None


class LatencyStats(BaseModel):
    median_seconds: float | None
    p95_seconds: float | None
    max_seconds: float | None
    sample_count: int | None


class MttaMttrData(BaseModel):
    incident_count: int | None
    mtta: LatencyStats
    mttr: LatencyStats


def envelope(data: Any, data_from: datetime | None, data_to: datetime | None, git_commit: str) -> dict[str, Any]:
    return {
        "generated_at": datetime.now(timezone.utc),
        "data_range": {"from": data_from, "to": data_to},
        "git_commit": git_commit,
        "data": data,
    }
