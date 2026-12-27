import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from app.config import resolve_database_url
from app.db import get_db
from app.main import app
from app.seed import create_tables, seed_users


@pytest.fixture
def engine():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    yield engine
    engine.dispose()


@pytest.fixture
def client(engine):
    def override_db():
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_db] = override_db
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_health_and_seeded_users(client, engine):
    create_tables(engine)
    with Session(engine) as session:
        seed_users(session)
        seed_users(session)  # Seeding twice must not duplicate anyone.

    assert client.get("/api/health").json() == {"status": "ok", "database": "sqlite"}
    names = [user["name"] for user in client.get("/api/auth/demo-users").json()]
    assert names == ["Ben Carter", "Lina Torres", "Omar Malik", "Sara Khan"]


def test_database_failure_returns_a_safe_message(client):
    # No tables were created, so the query fails.
    response = client.get("/api/auth/demo-users")

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "database_unavailable"
    assert "SELECT" not in response.text


def test_deployed_app_refuses_to_fall_back_to_sqlite():
    with pytest.raises(RuntimeError):
        resolve_database_url("", is_deployed=True)


@pytest.mark.parametrize("scheme", ["postgres", "postgresql"])
def test_postgres_urls_use_the_installed_driver(scheme):
    url = resolve_database_url(f"{scheme}://u:p@host:6543/postgres", is_deployed=True)
    assert url == "postgresql+psycopg://u:p@host:6543/postgres"
