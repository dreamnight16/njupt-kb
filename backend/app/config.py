from typing import List, Optional

from pydantic_settings import BaseSettings

# Values shipped by upstream or obvious examples. The application refuses to
# start with any of them so a forgotten deployment edit cannot silently sign
# JWTs with a public key.
KNOWN_DEV_SECRET_KEYS = frozenset(
    {
        "njupt-kb-dev-secret",
        "njupt-kb-dev-secret-change-in-production",
        "change-me",
        "changeme",
        "secret",
        "your-secret-key",
        "请修改为随机长字符串",
    }
)


class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite+aiosqlite:///./njupt_kb.db"
    # Required at runtime. Empty is accepted only so import-time configuration
    # can be inspected; validate_security_settings() rejects it at startup.
    SECRET_KEY: str = ""
    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE: int = 50 * 1024 * 1024  # 50MB
    # The middleware enables credentials, so "*" must never be a default.
    CORS_ORIGINS: List[str] = ["http://localhost:3000", "http://localhost:5173"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()


def validate_security_settings(config: Optional[Settings] = None) -> None:
    """Fail fast on secret defaults that would make JWT forging trivial."""
    active = config or settings
    secret = active.SECRET_KEY.strip()

    if not secret:
        raise RuntimeError(
            "SECRET_KEY is not configured. Set a unique random value in backend/.env "
            "or the environment. Generate one with: "
            'python -c "import secrets; print(secrets.token_urlsafe(32))"'
        )
    if secret in KNOWN_DEV_SECRET_KEYS:
        raise RuntimeError(
            "SECRET_KEY is still a known development placeholder. Replace it with a "
            "unique random value before starting the server. Generate one with: "
            'python -c "import secrets; print(secrets.token_urlsafe(32))"'
        )
    if "*" in active.CORS_ORIGINS:
        raise RuntimeError(
            "CORS_ORIGINS must not contain '*' while credentials are enabled. "
            "List explicit origins instead."
        )
