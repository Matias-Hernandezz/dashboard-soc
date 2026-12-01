from typing import Any

from fastapi import APIRouter

from app.meta import resolve_git_commit
from app.schemas import envelope

router = APIRouter(prefix="/api", tags=["public"])


@router.get("/health")
def health() -> dict[str, Any]:
    """Listo para el probe de la plataforma. No abre conexión a Neon."""
    return envelope(
        {"status": "ok", "database": "not_checked"},
        None,
        None,
        resolve_git_commit(),
    )
