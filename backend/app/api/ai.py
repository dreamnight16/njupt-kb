import re

from fastapi import APIRouter, Depends, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.ai import AIChatHistory, AIStudyPlan
from app.models.baoyan import BaoyanExperience
from app.models.course import Course
from app.models.resource import Resource
from app.models.user import User
from app.schemas.ai import (
    AIChatRequest,
    AIChatResponse,
    AIChatSource,
    AIStudyPlanCreate,
    AIStudyPlanOut,
)
from app.core.security import get_current_user

router = APIRouter(prefix="/api/ai", tags=["ai"])

MAX_SOURCES = 5
_SPLIT = re.compile(r"[\s,，。.!?;:；：、!！?？()（）\[\]【】\"'“”]+")
_CJK = re.compile(r"[\u4e00-\u9fff]")
_STOP_TERMS = {
    "我想", "想找", "帮我", "请问", "一下", "有没有", "相关", "资料",
    "关于", "怎么", "如何", "什么", "可以", "推荐", "一些", "我的", "我是",
}


def _terms(message: str) -> list[str]:
    """Bound the search to a few literal substrings; this is not a tokenizer."""
    candidates: list[str] = []
    for chunk in _SPLIT.split(message.strip()):
        chunk = chunk.strip()
        if len(chunk) < 2:
            continue
        if len(chunk) <= 12:
            candidates.append(chunk)
            continue
        head = chunk[:12]
        candidates.append(head)
        # Long CJK sentences have no spaces; add CJK bigrams from the head.
        # ASCII/hex runs are not split, otherwise short fragments match unrelated rows.
        candidates.extend(
            head[i : i + 2]
            for i in range(len(head) - 1)
            if _CJK.match(head[i]) and _CJK.match(head[i + 1])
        )

    terms: list[str] = []
    for term in candidates:
        if term in _STOP_TERMS or term in terms:
            continue
        terms.append(term)
        if len(terms) >= 6:
            break
    return terms


async def _search_resources(db: AsyncSession, terms: list[str]) -> list[AIChatSource]:
    conditions = [
        or_(Resource.title.contains(term), Resource.description.contains(term))
        for term in terms
    ]
    stmt = (
        select(Resource, Course.name)
        .join(Course, Course.id == Resource.course_id)
        .where(Resource.status == "active", or_(*conditions))
        .order_by(Resource.download_count.desc(), Resource.created_at.desc())
        .limit(MAX_SOURCES)
    )
    rows = (await db.execute(stmt)).all()
    return [
        AIChatSource(
            kind="resource",
            id=resource.id,
            title=resource.title,
            subtitle=course_name,
        )
        for resource, course_name in rows
    ]


async def _search_experiences(db: AsyncSession, terms: list[str]) -> list[AIChatSource]:
    conditions = [
        or_(
            BaoyanExperience.target_university.contains(term),
            BaoyanExperience.target_major.contains(term),
            BaoyanExperience.advice.contains(term),
        )
        for term in terms
    ]
    stmt = (
        select(BaoyanExperience)
        .where(BaoyanExperience.status == "active", or_(*conditions))
        .order_by(BaoyanExperience.helpful_count.desc(), BaoyanExperience.created_at.desc())
        .limit(MAX_SOURCES)
    )
    experiences = (await db.execute(stmt)).scalars().all()
    return [
        AIChatSource(
            kind="experience",
            id=experience.id,
            title=f"{experience.target_university} {experience.target_major or ''}".strip(),
            subtitle=f"保研经验 · {experience.year}",
        )
        for experience in experiences
    ]


def _render_response(message: str, sources: list[AIChatSource]) -> str:
    if not sources:
        excerpt = message.strip()[:40]
        return (
            f"没有找到与「{excerpt}」匹配的库内记录。\n\n"
            "说明：这是本地关键词检索，不会生成答案。可以尝试更短的关键词，"
            "或先上传/分享相关资料。"
        )

    lines = ["本地检索结果（关键词匹配，未调用大模型）："]
    for index, source in enumerate(sources, start=1):
        label = "资源" if source.kind == "resource" else "保研经验"
        suffix = f" — {source.subtitle}" if source.subtitle else ""
        lines.append(f"{index}. [{label}] {source.title}{suffix}")
    lines.append("")
    lines.append(
        "说明：以上是库内已有记录，检索只匹配标题、描述、目标院校/专业与经验建议，"
        "不生成新内容。"
    )
    return "\n".join(lines)


@router.post("/chat", response_model=AIChatResponse)
async def chat(
    data: AIChatRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    terms = _terms(data.message)
    if not terms:
        sources: list[AIChatSource] = []
    else:
        mode = data.session_type or "all"
        sources = []
        if mode in {"resources", "summary", "search", "all", "general"}:
            sources.extend(await _search_resources(db, terms))
        if mode in {"experiences", "plan", "all", "general"}:
            sources.extend(await _search_experiences(db, terms))
        sources = sources[:MAX_SOURCES]

    response_text = _render_response(data.message, sources)
    model_used = "local-keyword-retrieval"

    chat_record = AIChatHistory(
        user_id=current_user.id,
        session_type=data.session_type or "all",
        user_message=data.message,
        ai_response=response_text,
        model_used=model_used,
        tokens_used=0,
    )
    db.add(chat_record)
    await db.flush()

    return AIChatResponse(
        response=response_text,
        model_used=model_used,
        tokens_used=0,
        sources=sources,
    )


@router.get("/plans")
async def list_plans(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(AIStudyPlan)
        .where(AIStudyPlan.user_id == current_user.id)
        .order_by(AIStudyPlan.created_at.desc())
    )
    plans = result.scalars().all()
    return [AIStudyPlanOut.model_validate(p) for p in plans]


@router.post("/plans", status_code=status.HTTP_201_CREATED)
async def save_plan(
    data: AIStudyPlanCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    plan = AIStudyPlan(
        user_id=current_user.id,
        plan_type=data.plan_type,
        input_params=data.input_params,
        plan_content=data.plan_content,
    )
    db.add(plan)
    await db.flush()
    await db.refresh(plan)

    return AIStudyPlanOut.model_validate(plan)
