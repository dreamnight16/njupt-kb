import base64
import binascii
import hashlib
import hmac
import re
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings, validate_security_settings
from app.database import get_db

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_DAYS = 7

security_scheme = HTTPBearer(auto_error=False)

# scrypt parameters stored in each hash. n=2**14, r=8 needs ~16 MiB per
# verification; that is deliberate protection against offline guessing without
# making the test suite slow.
_SCRYPT_N = 2**14
_SCRYPT_R = 8
_SCRYPT_P = 1
_SCRYPT_DKLEN = 32
_SCRYPT_SALT_BYTES = 16
_SCRYPT_MAXMEM = 128 * 1024 * 1024
_SCRYPT_PREFIX = "scrypt"
_LEGACY_HASH_RE = re.compile(r"^[0-9a-fA-F]{64}$")


def _b64encode(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).rstrip(b"=").decode("ascii")


def _b64decode(value: str) -> bytes:
    padding = "=" * (-len(value) % 4)
    return base64.urlsafe_b64decode(value + padding)


def _derive_scrypt(password: str, salt: bytes, n: int, r: int, p: int) -> bytes:
    return hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=n,
        r=r,
        p=p,
        dklen=_SCRYPT_DKLEN,
        maxmem=_SCRYPT_MAXMEM,
    )


def _parse_scrypt_hash(encoded: str) -> Optional[tuple[int, int, int, bytes, bytes]]:
    """Return (n, r, p, salt, digest), or None for an unsupported hash format."""
    if not encoded.startswith(_SCRYPT_PREFIX + "$"):
        return None

    parts = encoded.split("$")
    if len(parts) != 4:
        return None
    _, params, salt_text, digest_text = parts

    values: dict[str, int] = {}
    for item in params.split(","):
        name, separator, value = item.partition("=")
        if not separator or name in values:
            return None
        try:
            values[name] = int(value)
        except ValueError:
            return None
    if set(values) != {"n", "r", "p"}:
        return None

    n, r, p = values["n"], values["r"], values["p"]
    # Reject absurd parameters from a corrupted/tampered row before allocating
    # memory. n must be a power of two for scrypt.
    if n < 2**10 or n > 2**20 or n & (n - 1):
        return None
    if r < 1 or r > 32 or p < 1 or p > 16:
        return None
    if n * r > 2**19:
        return None

    try:
        salt = _b64decode(salt_text)
        digest = _b64decode(digest_text)
    except (ValueError, binascii.Error):
        return None
    if len(salt) < 8 or len(digest) != _SCRYPT_DKLEN:
        return None

    return n, r, p, salt, digest


def hash_password(password: str) -> str:
    """Hash a password with salted scrypt and store the parameters in the hash."""
    salt = secrets.token_bytes(_SCRYPT_SALT_BYTES)
    digest = _derive_scrypt(password, salt, _SCRYPT_N, _SCRYPT_R, _SCRYPT_P)
    params = f"n={_SCRYPT_N},r={_SCRYPT_R},p={_SCRYPT_P}"
    return f"{_SCRYPT_PREFIX}${params}${_b64encode(salt)}${_b64encode(digest)}"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    if not hashed_password:
        return False

    if _LEGACY_HASH_RE.fullmatch(hashed_password):
        # Upstream stored an unsalted hex SHA-256 digest. Keep accepting it so
        # existing accounts can log in; login immediately upgrades the row.
        candidate = hashlib.sha256(plain_password.encode("utf-8")).hexdigest()
        return hmac.compare_digest(candidate, hashed_password.lower())

    parsed = _parse_scrypt_hash(hashed_password)
    if parsed is None:
        return False

    n, r, p, salt, expected = parsed
    try:
        candidate = _derive_scrypt(plain_password, salt, n, r, p)
    except (ValueError, MemoryError):
        return False
    return hmac.compare_digest(candidate, expected)


def password_needs_rehash(hashed_password: str) -> bool:
    parsed = _parse_scrypt_hash(hashed_password)
    if parsed is None:
        return True
    return (parsed[0], parsed[1], parsed[2]) != (_SCRYPT_N, _SCRYPT_R, _SCRYPT_P)


def create_access_token(user_id: uuid.UUID) -> str:
    validate_security_settings()
    expire = datetime.now(timezone.utc) + timedelta(days=ACCESS_TOKEN_EXPIRE_DAYS)
    to_encode = {
        "sub": str(user_id),
        "exp": expire,
    }
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme),
    db: AsyncSession = Depends(get_db),
):
    from app.models.user import User

    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = credentials.credentials
    payload = decode_token(token)
    user_id_str = payload.get("sub")
    if user_id_str is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
        )
    try:
        user_id = uuid.UUID(user_id_str)
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token subject",
        )
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    return user
