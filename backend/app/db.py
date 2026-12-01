import re
from collections.abc import Generator
from contextlib import contextmanager
from typing import Any

import psycopg
from psycopg.rows import dict_row

from app.config import settings


def _adapt_query(sql: str, params: tuple[Any, ...]) -> tuple[str, tuple[Any, ...]]:
    """Queries usan $1..$n (réplicas permitidas); psycopg3 usa %s (un valor por placeholder)."""
    if not params or ("%" in sql and "%s" in sql) or "$" not in sql:
        return sql, params
    if "%s" in sql and "$" not in sql:
        return sql, params

    slots = re.findall(r"\$(\d+)", sql)
    if not slots:
        return sql, params

    psycopg_sql = re.sub(r"\$\d+", "%s", sql)
    expanded = tuple(params[int(i) - 1] for i in slots)
    return psycopg_sql, expanded


@contextmanager
def get_connection() -> Generator[psycopg.Connection[Any], None, None]:
    """Una conexión corta por request. Sin pool en el proceso: Fluid reutiliza la instancia.

    El host de Neon es el pooled (-pooler, PgBouncer en modo transacción):
    prepared statements desactivados y SET LOCAL dentro de la transacción,
    porque un SET de sesión no sobrevive al pooler.
    """
    timeout_ms = int(settings.statement_timeout_ms)
    with psycopg.connect(
        settings.database_url,
        row_factory=dict_row,
        autocommit=True,
        connect_timeout=settings.db_connect_timeout_seconds,
        prepare_threshold=None,
    ) as conn:
        with conn.transaction():
            with conn.cursor() as cur:
                # SET no admite placeholders; timeout_ms es un entero de configuración.
                cur.execute(f"SET LOCAL statement_timeout = {timeout_ms}")
                cur.execute("SET LOCAL transaction_read_only = on")
            yield conn


def fetch_one(conn: psycopg.Connection[Any], sql: str, params: tuple[Any, ...]) -> dict[str, Any] | None:
    with conn.cursor() as cur:
        q, p = _adapt_query(sql, params)
        cur.execute(q, p)
        return cur.fetchone()


def fetch_all(conn: psycopg.Connection[Any], sql: str, params: tuple[Any, ...]) -> list[dict[str, Any]]:
    with conn.cursor() as cur:
        q, p = _adapt_query(sql, params)
        cur.execute(q, p)
        return list(cur.fetchall())
