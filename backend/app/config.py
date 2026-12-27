"""Settings read from environment variables."""

import os
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BACKEND_DIR / ".env")

# Vercel sets VERCEL=1 in every deployment.
IS_DEPLOYED = os.getenv("VERCEL") == "1"


def resolve_database_url(raw_url: str | None, is_deployed: bool) -> str:
    """Return a SQLAlchemy URL, using SQLite only for local development."""
    url = (raw_url or "").strip()

    if not url:
        if is_deployed:
            # A deployed SQLite file would silently lose every document.
            raise RuntimeError("DATABASE_URL must be set in a deployed environment.")
        return f"sqlite:///{(BACKEND_DIR / 'local.db').as_posix()}"

    # Supabase gives a plain Postgres URL; SQLAlchemy also needs the driver name.
    for prefix in ("postgresql://", "postgres://"):
        if url.startswith(prefix):
            return "postgresql+pg8000://" + url.removeprefix(prefix)
    return url


DATABASE_URL = resolve_database_url(os.getenv("DATABASE_URL"), IS_DEPLOYED)


def resolve_session_secret(raw_secret: str | None, is_deployed: bool) -> str:
    """Return the key that signs session cookies."""
    secret = (raw_secret or "").strip()
    if secret:
        return secret
    if is_deployed:
        # A known default would let anyone forge a session.
        raise RuntimeError("SESSION_SECRET must be set in a deployed environment.")
    return "local-development-only"


SESSION_SECRET = resolve_session_secret(os.getenv("SESSION_SECRET"), IS_DEPLOYED)
