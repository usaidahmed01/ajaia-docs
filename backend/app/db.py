"""Database engine and per-request sessions."""

import ssl
from collections.abc import Iterator
from pathlib import Path

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import DATABASE_URL


# Supabase signs its database certificates with its own root, which operating
# systems do not trust by default. This is their published copy.
SUPABASE_CA = Path(__file__).parent / "certs" / "supabase-ca.pem"


class Base(DeclarativeBase):
    pass


def build_ssl_context() -> ssl.SSLContext:
    """Encrypt the connection and verify that we reached the real database."""
    context = ssl.create_default_context()
    context.load_verify_locations(SUPABASE_CA)
    return context


def build_engine(url: str) -> Engine:
    if url.startswith("sqlite"):
        engine = create_engine(url, connect_args={"check_same_thread": False})

        # SQLite ignores foreign keys unless each connection turns them on.
        @event.listens_for(engine, "connect")
        def enable_foreign_keys(connection, _record):
            connection.execute("PRAGMA foreign_keys=ON")

        return engine

    return create_engine(
        url,
        pool_size=2,
        max_overflow=3,
        pool_pre_ping=True,
        pool_recycle=300,
        connect_args={"ssl_context": build_ssl_context(), "timeout": 15},
    )


engine = build_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    with SessionLocal() as session:
        yield session
