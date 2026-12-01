from pathlib import Path
from urllib.parse import urlparse

from pydantic import AliasChoices, Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def _default_repo_root() -> Path:
    """En el repo: dashboard/backend/app/config.py → raíz del git. En Vercel el árbol es más corto."""
    here = Path(__file__).resolve()
    if len(here.parents) > 3:
        return here.parents[3]
    return here.parents[1] if len(here.parents) > 1 else here.parent


def _with_neon_pooler(url: str) -> str:
    """Neon directo (ep-xxx.*) pasa al host pooled (ep-xxx-pooler.*). El resto no se toca."""
    host = urlparse(url).hostname
    if not host or not host.endswith(".neon.tech"):
        return url
    first, dot, rest = host.partition(".")
    if not dot or "-pooler" in first:
        return url
    return url.replace(host, f"{first}-pooler.{rest}", 1)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = Field(..., alias="DATABASE_URL")
    repo_root: Path = Field(default_factory=_default_repo_root, alias="REPO_ROOT")

    allowed_origins: str = Field(
        default="http://localhost:5173,http://127.0.0.1:5173",
        alias="ALLOWED_ORIGINS",
    )
    statement_timeout_ms: int = 10_000
    db_connect_timeout_seconds: int = Field(default=5, alias="DB_CONNECT_TIMEOUT_SECONDS")

    auth_username: str = Field(
        default="soc",
        validation_alias=AliasChoices("AUTH_USER", "AUTH_USERNAME"),
    )
    auth_password_hash: str = Field(..., alias="AUTH_PASSWORD_HASH")
    session_secret: str = Field(..., alias="SESSION_SECRET")
    session_max_age_seconds: int = Field(default=86_400, alias="SESSION_MAX_AGE_SECONDS")
    cookie_secure: bool = Field(default=False, alias="COOKIE_SECURE")
    cookie_samesite: str = Field(default="lax", alias="COOKIE_SAMESITE")
    auth_max_attempts: int = Field(default=5, alias="AUTH_MAX_ATTEMPTS")
    auth_rate_limit_window_seconds: int = Field(default=900, alias="AUTH_RATE_LIMIT_WINDOW_SECONDS")

    @field_validator("database_url", mode="before")
    @classmethod
    def pooled_neon_url(cls, value: object) -> object:
        if isinstance(value, str):
            return _with_neon_pooler(value.strip())
        return value

    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]


settings = Settings()
