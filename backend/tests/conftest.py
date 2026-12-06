import os
import tempfile
import uuid
from pathlib import Path

_TMP = Path(tempfile.mkdtemp(prefix="njupt-kb-tests-"))
os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{(_TMP / 'test.db').as_posix()}"
os.environ["SECRET_KEY"] = "njupt-kb-test-secret-key"
os.environ["UPLOAD_DIR"] = str(_TMP / "uploads")
os.environ["CORS_ORIGINS"] = '["http://localhost:3000"]'

import pytest
from fastapi.testclient import TestClient

from app.database import async_session_factory
from app.main import app
from app.models.baoyan import BaoyanExperience
from app.models.college import College
from app.models.course import Course
from app.models.major import Major
from app.models.user import User


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="session")
def reference_data(client):
    async def seed():
        async with async_session_factory() as db:
            college = College(name="测试学院", short_name="测试")
            db.add(college)
            await db.flush()
            major = Major(college_id=college.id, name="测试专业")
            db.add(major)
            await db.flush()
            course = Course(major_id=major.id, name="数据结构")
            db.add(course)
            await db.flush()
            await db.commit()
            return {
                "college_id": str(college.id),
                "major_id": str(major.id),
                "course_id": str(course.id),
            }

    return client.portal.call(seed)


@pytest.fixture
def register_user(client):
    def register(prefix="student", password="test-pass-123"):
        suffix = uuid.uuid4().hex[:10]
        email = f"{prefix}-{suffix}@njupt.edu.cn"
        payload = {
            "email": email,
            "password": password,
            "display_name": "测试用户",
            "student_id": f"B{suffix}",
        }
        response = client.post("/api/auth/register", json=payload)
        body = response.json() if response.status_code == 200 else None
        token = body["token"] if body else None
        headers = {"Authorization": f"Bearer {token}"} if token else {}
        return {
            "email": email,
            "password": password,
            "payload": payload,
            "response": response,
            "body": body,
            "token": token,
            "user": body["user"] if body else None,
            "headers": headers,
        }

    return register


@pytest.fixture
def update_user(client):
    def update(user_id, points=None, role=None):
        async def apply():
            async with async_session_factory() as db:
                user = await db.get(User, uuid.UUID(user_id))
                if user is None:
                    raise AssertionError(f"user {user_id} not found")
                if points is not None:
                    user.points = points
                if role is not None:
                    user.role = role
                await db.commit()

        client.portal.call(apply)

    return update


@pytest.fixture
def experience_factory(client, reference_data):
    def create(author_id, target_university, year=2025):
        async def seed():
            async with async_session_factory() as db:
                experience = BaoyanExperience(
                    author_id=uuid.UUID(author_id),
                    college_id=uuid.UUID(reference_data["college_id"]),
                    major_id=uuid.UUID(reference_data["major_id"]),
                    target_university=target_university,
                    target_major="计算机科学与技术",
                    advice="提前准备材料，关注夏令营时间。",
                    year=year,
                    status="active",
                )
                db.add(experience)
                await db.commit()
                await db.refresh(experience)
                return str(experience.id)

        return client.portal.call(seed)

    return create
