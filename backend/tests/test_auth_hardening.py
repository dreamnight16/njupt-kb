import hashlib
import os
import subprocess
import sys
import uuid
from pathlib import Path

import pytest

from app.config import Settings, validate_security_settings
from app.core.security import hash_password, verify_password
from app.database import async_session_factory
from app.models.user import User

BACKEND_DIR = Path(__file__).resolve().parents[1]


def _load_password_hash(client, user_id: str) -> str:
    async def fetch() -> str:
        async with async_session_factory() as db:
            user = await db.get(User, uuid.UUID(user_id))
            assert user is not None
            return user.password_hash

    return client.portal.call(fetch)


def _store_password_hash(client, user_id: str, password_hash: str) -> None:
    async def store() -> None:
        async with async_session_factory() as db:
            user = await db.get(User, uuid.UUID(user_id))
            assert user is not None
            user.password_hash = password_hash
            await db.commit()

    client.portal.call(store)


def test_new_password_hashes_are_salted_scrypt():
    first = hash_password("correct horse battery staple")
    second = hash_password("correct horse battery staple")

    assert first.startswith("scrypt$")
    parts = first.split("$")
    assert len(parts) == 4
    assert parts[1] == "n=16384,r=8,p=1"
    assert first != second
    assert verify_password("correct horse battery staple", first)
    assert verify_password("correct horse battery staple", second)
    assert not verify_password("wrong password", first)


def test_legacy_sha256_hash_still_verifies():
    password = "legacy-pass-123"
    legacy = hashlib.sha256(password.encode()).hexdigest()

    assert verify_password(password, legacy)
    assert not verify_password("wrong-password", legacy)


def test_login_upgrades_legacy_sha256_hash(client, register_user):
    account = register_user()
    password = account["password"]
    legacy = hashlib.sha256(password.encode()).hexdigest()
    _store_password_hash(client, account["user"]["id"], legacy)

    response = client.post(
        "/api/auth/login",
        json={"email": account["email"], "password": password},
    )
    assert response.status_code == 200, response.text

    upgraded = _load_password_hash(client, account["user"]["id"])
    assert upgraded.startswith("scrypt$")
    assert verify_password(password, upgraded)

    again = client.post(
        "/api/auth/login",
        json={"email": account["email"], "password": password},
    )
    assert again.status_code == 200, again.text


def test_login_is_rate_limited_after_five_failures(client, register_user):
    account = register_user()
    for _ in range(5):
        response = client.post(
            "/api/auth/login",
            json={"email": account["email"], "password": "wrong-password"},
        )
        assert response.status_code == 401, response.text

    blocked = client.post(
        "/api/auth/login",
        json={"email": account["email"], "password": account["password"]},
    )
    assert blocked.status_code == 429, blocked.text
    assert blocked.json()["detail"] == "Too many login attempts. Try again later."
    assert 1 <= int(blocked.headers["retry-after"]) <= 900


def test_app_refuses_to_start_without_secret_key():
    env = {key: value for key, value in os.environ.items() if key.upper() != "SECRET_KEY"}
    code = (
        "from fastapi.testclient import TestClient\n"
        "from app.main import app\n"
        "with TestClient(app) as client:\n"
        "    print(client.get('/api/health').status_code)\n"
    )
    result = subprocess.run(
        [sys.executable, "-c", code],
        cwd=BACKEND_DIR,
        env=env,
        capture_output=True,
        text=True,
        timeout=60,
    )

    assert result.returncode != 0, result.stdout + result.stderr
    assert "SECRET_KEY" in (result.stdout + result.stderr)


def test_default_cors_origins_are_explicit_localhost():
    default = Settings.model_fields["CORS_ORIGINS"].default

    assert default != ["*"]
    assert default
    assert all(origin.startswith("http://localhost:") for origin in default)

def test_successful_login_before_threshold_clears_failures(client, register_user):
    account = register_user()
    for _ in range(4):
        response = client.post(
            "/api/auth/login",
            json={"email": account["email"], "password": "wrong-password"},
        )
        assert response.status_code == 401, response.text

    success = client.post(
        "/api/auth/login",
        json={"email": account["email"], "password": account["password"]},
    )
    assert success.status_code == 200, success.text

    # The earlier four failures must not combine with these four.
    for _ in range(4):
        response = client.post(
            "/api/auth/login",
            json={"email": account["email"], "password": "wrong-password"},
        )
        assert response.status_code == 401, response.text

    again = client.post(
        "/api/auth/login",
        json={"email": account["email"], "password": account["password"]},
    )
    assert again.status_code == 200, again.text


def test_rate_limit_is_scoped_to_ip_and_email(client, register_user):
    locked = register_user()
    other = register_user()
    for _ in range(5):
        response = client.post(
            "/api/auth/login",
            json={"email": locked["email"], "password": "wrong-password"},
        )
        assert response.status_code == 401, response.text
    assert (
        client.post(
            "/api/auth/login",
            json={"email": locked["email"], "password": locked["password"]},
        ).status_code
        == 429
    )

    # Same client IP, different email: unaffected.
    response = client.post(
        "/api/auth/login",
        json={"email": other["email"], "password": other["password"]},
    )
    assert response.status_code == 200, response.text


def test_rate_limit_applies_to_unknown_email(client):
    email = f"unknown-{uuid.uuid4().hex[:10]}@njupt.edu.cn"
    for _ in range(5):
        response = client.post(
            "/api/auth/login",
            json={"email": email, "password": "wrong-password"},
        )
        assert response.status_code == 401, response.text

    blocked = client.post(
        "/api/auth/login",
        json={"email": email, "password": "wrong-password"},
    )
    assert blocked.status_code == 429, blocked.text


def test_security_settings_reject_missing_secret():
    config = Settings(SECRET_KEY="", CORS_ORIGINS=["http://localhost:3000"])

    with pytest.raises(RuntimeError, match="SECRET_KEY is not configured"):
        validate_security_settings(config)


def test_security_settings_reject_known_dev_placeholder():
    config = Settings(
        SECRET_KEY="njupt-kb-dev-secret-change-in-production",
        CORS_ORIGINS=["http://localhost:3000"],
    )

    with pytest.raises(RuntimeError, match="development placeholder"):
        validate_security_settings(config)


def test_security_settings_reject_wildcard_cors():
    config = Settings(SECRET_KEY="test-only-random-secret", CORS_ORIGINS=["*"])

    with pytest.raises(RuntimeError, match="CORS_ORIGINS"):
        validate_security_settings(config)


def test_security_settings_accepts_valid_secret():
    config = Settings(
        SECRET_KEY="test-only-random-secret",
        CORS_ORIGINS=["http://localhost:3000"],
    )

    validate_security_settings(config)

