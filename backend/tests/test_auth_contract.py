import uuid
from datetime import datetime, timedelta, timezone

from jose import jwt

from app.config import settings
from app.core.security import ALGORITHM


def _token_for_subject(subject: str) -> str:
    payload = {
        "sub": subject,
        "exp": datetime.now(timezone.utc) + timedelta(hours=1),
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=ALGORITHM)


def test_register_contract_returns_token_and_user(client, register_user):
    account = register_user()
    response = account["response"]
    assert response.status_code == 200, response.text

    body = response.json()
    assert set(body) == {"token", "user"}
    assert isinstance(body["token"], str) and len(body["token"]) > 20

    user = body["user"]
    assert uuid.UUID(user["id"])
    assert user["email"] == account["email"]
    assert user["points"] == 100
    assert user["role"] == "student"
    assert user["is_verified"] is False
    assert "level" not in user
    assert "password" not in user and "password_hash" not in user


def test_login_contract_accepts_json_email_password(client, register_user):
    account = register_user()
    assert account["response"].status_code == 200, account["response"].text

    response = client.post(
        "/api/auth/login",
        json={"email": account["email"], "password": account["password"]},
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == {"token", "user"}
    assert body["user"]["id"] == account["user"]["id"]

    me = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {body['token']}"},
    )
    assert me.status_code == 200
    assert me.json()["id"] == account["user"]["id"]


def test_login_rejects_wrong_password(client, register_user):
    account = register_user()
    response = client.post(
        "/api/auth/login",
        json={"email": account["email"], "password": "wrong-password"},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_login_rejects_unknown_email(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "nobody@njupt.edu.cn", "password": "test-pass-123"},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_legacy_multipart_login_is_not_supported(client, register_user):
    """The pre-fix frontend sent multipart username/password; that contract is rejected."""
    account = register_user()
    response = client.post(
        "/api/auth/login",
        data={"username": account["email"], "password": account["password"]},
    )
    assert response.status_code == 422, response.text
    assert "username" in response.text


def test_me_requires_bearer_token(client):
    response = client.get("/api/auth/me")
    assert response.status_code == 401
    assert response.headers["www-authenticate"].startswith("Bearer")
    assert response.json()["detail"] == "Not authenticated"


def test_me_rejects_garbage_token(client):
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer not-a-jwt"},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid or expired token"


def test_me_rejects_signed_token_with_non_uuid_subject(client):
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {_token_for_subject('not-a-uuid')}"},
    )
    assert response.status_code == 401, response.text
    assert response.json()["detail"] == "Invalid token subject"


def test_me_rejects_token_for_missing_user(client):
    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {_token_for_subject(str(uuid.uuid4()))}"},
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "User not found"


def test_register_rejects_non_njupt_email(client):
    response = client.post(
        "/api/auth/register",
        json={
            "email": "student@example.com",
            "password": "test-pass-123",
            "display_name": "测试用户",
        },
    )
    assert response.status_code == 422


def test_register_rejects_short_password(client):
    response = client.post(
        "/api/auth/register",
        json={
            "email": "short@njupt.edu.cn",
            "password": "123",
            "display_name": "测试用户",
        },
    )
    assert response.status_code == 422


def test_register_rejects_duplicate_email(client, register_user):
    account = register_user()
    response = client.post("/api/auth/register", json=account["payload"])
    assert response.status_code == 400
    assert response.json()["detail"] == "Email already registered"
