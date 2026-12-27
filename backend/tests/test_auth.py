from fastapi.testclient import TestClient

from app.auth import COOKIE_NAME
from app.main import app


def test_sign_in_and_out(sign_in):
    sara = sign_in("sara")
    assert sara.get("/api/auth/me").json()["name"] == "Sara Khan"

    assert sara.post("/api/auth/logout").status_code == 204
    assert sara.get("/api/auth/me").status_code == 401


def test_session_cookie_is_hidden_from_scripts(engine):
    response = TestClient(app).post(
        "/api/auth/login", json={"email": "sara@example.com"}
    )
    assert "httponly" in response.headers["set-cookie"].lower()


def test_unknown_user_cannot_sign_in(engine):
    response = TestClient(app).post(
        "/api/auth/login", json={"email": "nobody@example.com"}
    )
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "unknown_user"


def test_changed_cookie_is_rejected(sign_in):
    sara = sign_in("sara")
    token = sara.cookies[COOKIE_NAME]
    forged = TestClient(app, cookies={COOKIE_NAME: "x" + token[1:]})

    assert forged.get("/api/auth/me").status_code == 401
