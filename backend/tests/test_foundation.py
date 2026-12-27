import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.config import resolve_database_url, resolve_session_secret
from app.main import app
from app.seed import seed_users


def test_health_and_seeded_users(engine):
    with Session(engine) as session:
        seed_users(session)  # Seeding again must not duplicate anyone.
    client = TestClient(app)

    assert client.get("/api/health").json() == {"status": "ok", "database": "sqlite"}
    names = [user["name"] for user in client.get("/api/auth/demo-users").json()]
    assert names == ["Ben Carter", "Lina Torres", "Omar Malik", "Sara Khan"]


def test_database_failure_returns_a_safe_message(empty_engine):
    # There are no tables, so the query fails.
    response = TestClient(app).get("/api/auth/demo-users")

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "database_unavailable"
    assert "SELECT" not in response.text


def test_deployed_app_refuses_unsafe_defaults():
    with pytest.raises(RuntimeError):
        resolve_database_url("", is_deployed=True)
    with pytest.raises(RuntimeError):
        resolve_session_secret("", is_deployed=True)


@pytest.mark.parametrize("scheme", ["postgres", "postgresql"])
def test_postgres_urls_use_the_installed_driver(scheme):
    url = resolve_database_url(f"{scheme}://u:p@host:6543/postgres", is_deployed=True)
    assert url == "postgresql+pg8000://u:p@host:6543/postgres"
