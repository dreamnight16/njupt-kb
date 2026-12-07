import math
import threading
import time
from collections import deque

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.user import User
from app.schemas.user import UserRegister, UserLogin, UserOut, UserUpdate
from app.core.security import (
    hash_password,
    verify_password,
    password_needs_rehash,
    create_access_token,
    get_current_user,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])

LOGIN_MAX_FAILURES = 5
LOGIN_WINDOW_SECONDS = 15 * 60

# In-process only: each worker has its own table and a restart clears it. See
# the README limitation before relying on this behind multiple instances.
_login_failures: dict[tuple[str, str], deque[float]] = {}
_login_failures_lock = threading.Lock()


def _login_rate_limit_key(request: Request, email: str) -> tuple[str, str]:
    client_host = request.client.host if request.client else "unknown"
    return client_host, email.strip().lower()


def _check_login_rate_limit(key: tuple[str, str]) -> None:
    now = time.monotonic()
    with _login_failures_lock:
        attempts = _login_failures.get(key)
        if not attempts:
            return

        cutoff = now - LOGIN_WINDOW_SECONDS
        while attempts and attempts[0] <= cutoff:
            attempts.popleft()
        if not attempts:
            _login_failures.pop(key, None)
            return

        if len(attempts) >= LOGIN_MAX_FAILURES:
            retry_after = max(1, math.ceil(attempts[0] + LOGIN_WINDOW_SECONDS - now))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many login attempts. Try again later.",
                headers={"Retry-After": str(retry_after)},
            )


def _record_login_failure(key: tuple[str, str]) -> None:
    now = time.monotonic()
    with _login_failures_lock:
        attempts = _login_failures.setdefault(key, deque())
        attempts.append(now)


def _clear_login_failures(key: tuple[str, str]) -> None:
    with _login_failures_lock:
        _login_failures.pop(key, None)


@router.post("/register", response_model=dict)
async def register(data: UserRegister, db: AsyncSession = Depends(get_db)):
    # Check if email already exists
    result = await db.execute(select(User).where(User.email == data.email))
    existing = result.scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    user = User(
        email=data.email,
        password_hash=hash_password(data.password),
        display_name=data.display_name,
        student_id=data.student_id,
        points=100,
    )
    db.add(user)
    await db.flush()
    await db.refresh(user)

    token = create_access_token(user.id)
    return {
        "token": token,
        "user": UserOut.model_validate(user),
    }


@router.post("/login", response_model=dict)
async def login(
    data: UserLogin,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    key = _login_rate_limit_key(request, data.email)
    _check_login_rate_limit(key)

    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()
    if not user or not verify_password(data.password, user.password_hash):
        _record_login_failure(key)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    _clear_login_failures(key)

    # Upstream stored unsalted SHA-256 (and earlier scrypt parameters may age
    # out). Re-hash only after the password has been verified, then let the
    # request-scoped transaction persist it.
    if password_needs_rehash(user.password_hash):
        user.password_hash = hash_password(data.password)
        await db.flush()

    token = create_access_token(user.id)
    return {
        "token": token,
        "user": UserOut.model_validate(user),
    }


@router.get("/me", response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)


@router.patch("/me", response_model=UserOut)
async def update_me(
    data: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(current_user, key, value)
    await db.flush()
    await db.refresh(current_user)
    return UserOut.model_validate(current_user)
