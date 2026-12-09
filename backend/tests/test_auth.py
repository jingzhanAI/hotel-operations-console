from datetime import timedelta

import jwt
import pytest

from app.auth import SESSION_COOKIE
from app.security import create_access_token, decode_access_token, hash_password, verify_password
from tests.conftest import PASSWORD

DATA_ENDPOINTS = [
    "/api/rooms",
    "/api/rooms/summary",
    "/api/reservations/arrivals?day=2026-12-08",
    "/api/reservations/arrivals/count?day=2026-12-08",
    "/api/reservations/departures/count?day=2026-12-08",
    "/api/guests",
    "/api/housekeeping-tasks",
]


# --- Passwords and tokens -------------------------------------------------------


def test_password_hash_is_not_the_password():
    hashed = hash_password(PASSWORD)
    assert PASSWORD not in hashed
    assert hashed.startswith("$argon2")
    assert verify_password(PASSWORD, hashed)
    assert not verify_password("wrong-password", hashed)
    assert not verify_password(PASSWORD, None)


def test_token_round_trip_and_rejections():
    token = create_access_token(42)
    assert decode_access_token(token) == 42
    assert decode_access_token(create_access_token(42, timedelta(seconds=-1))) is None  # expired
    assert decode_access_token(token[:-2] + "xx") is None  # tampered signature
    forged = jwt.encode({"sub": "42", "exp": 9999999999, "iat": 0}, "other-secret", "HS256")
    assert decode_access_token(forged) is None  # signed with another key
    unsigned = jwt.encode({"sub": "42", "exp": 9999999999, "iat": 0}, None, "none")
    assert decode_access_token(unsigned) is None  # "alg: none" attack


# --- Login and session ---------------------------------------------------------


def test_login_sets_httponly_cookie_and_returns_user(anon_client, make_user):
    make_user("ada", "front_desk")
    response = anon_client.post("/api/auth/login", json={"username": "ada", "password": PASSWORD})
    assert response.status_code == 200
    assert response.json() == {"userId": 1, "username": "ada", "fullName": "Ada", "role": "front_desk"}
    cookie = response.headers["set-cookie"]
    assert cookie.startswith(f"{SESSION_COOKIE}=")
    assert "HttpOnly" in cookie
    assert "SameSite=lax" in cookie
    assert "Path=/api" in cookie
    assert anon_client.get("/api/auth/me").json()["username"] == "ada"


@pytest.mark.parametrize(
    ("username", "password"), [("ada", "wrong-password"), ("nobody", PASSWORD)]
)
def test_bad_credentials_get_the_same_answer(anon_client, make_user, username, password):
    make_user("ada", "manager")
    response = anon_client.post(
        "/api/auth/login", json={"username": username, "password": password}
    )
    assert response.status_code == 401
    assert response.json() == {"detail": "Incorrect username or password"}
    assert "set-cookie" not in response.headers


def test_inactive_user_cannot_log_in_or_use_old_session(anon_client, login, make_user, db):
    user = make_user("ada", "manager")
    signed_in = login("ada")
    user.is_active = False
    db.commit()
    assert signed_in.get("/api/rooms").status_code == 401
    response = anon_client.post("/api/auth/login", json={"username": "ada", "password": PASSWORD})
    assert response.status_code == 401


def test_logout_clears_cookie(client):
    assert client.get("/api/auth/me").status_code == 200
    response = client.post("/api/auth/logout")
    assert response.status_code == 204
    assert f'{SESSION_COOKIE}=""' in response.headers["set-cookie"]
    assert client.get("/api/auth/me").status_code == 401


def test_bearer_token_flow_for_docs_and_scripts(anon_client, make_user):
    make_user("ada", "manager")
    response = anon_client.post("/api/auth/token", data={"username": "ada", "password": PASSWORD})
    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    headers = {"Authorization": f"Bearer {body['access_token']}"}
    assert anon_client.get("/api/rooms", headers=headers).status_code == 200


# --- Authorization ----------------------------------------------------------------


@pytest.mark.parametrize("path", DATA_ENDPOINTS)
def test_data_requires_sign_in(anon_client, path):
    assert anon_client.get(path).status_code == 401


def test_health_is_public(anon_client):
    assert anon_client.get("/api/health").status_code == 200


def test_housekeeping_cannot_read_guest_data(make_user, login):
    make_user("hk", "housekeeping")
    housekeeping = login("hk")
    assert housekeeping.get("/api/guests").status_code == 403
    assert housekeeping.get("/api/rooms").status_code == 200
    assert housekeeping.get("/api/housekeeping-tasks").status_code == 200


def test_front_desk_can_read_guest_data(make_user, login):
    make_user("fd", "front_desk")
    assert login("fd").get("/api/guests").status_code == 200


def test_user_response_never_contains_password_hash(client):
    assert "password" not in client.get("/api/auth/me").text.lower()
