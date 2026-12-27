import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.db import get_db
from app.main import app
from app.seed import create_tables, seed_users


@pytest.fixture
def empty_engine():
    """An in-memory database with no tables."""
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _record):
        connection.execute("PRAGMA foreign_keys=ON")

    def override_db():
        with Session(engine, expire_on_commit=False) as session:
            yield session

    app.dependency_overrides[get_db] = override_db
    yield engine
    app.dependency_overrides.clear()
    engine.dispose()


@pytest.fixture
def engine(empty_engine):
    create_tables(empty_engine)
    with Session(empty_engine) as session:
        seed_users(session)
    return empty_engine


@pytest.fixture
def sign_in(engine):
    """Return a function that gives a separate signed-in client per user."""

    def _sign_in(name: str) -> TestClient:
        client = TestClient(app)
        response = client.post("/api/auth/login", json={"email": f"{name}@example.com"})
        assert response.status_code == 200
        return client

    return _sign_in
