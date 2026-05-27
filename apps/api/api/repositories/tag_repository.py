"""
TagRepository — DB queries for the tags / prompt_tags tables (T-11).
"""
from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from api.models.prompt import PromptTag
from api.models.tag import Tag
from api.schemas.tag import TagCreate, TagUpdate


class TagRepository:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db

    # ------------------------------------------------------------------
    # Reads
    # ------------------------------------------------------------------

    async def list_with_counts(self) -> list[tuple[Tag, int]]:
        """Return all tags ordered by name, with their prompt count."""
        stmt = (
            select(Tag, func.count(PromptTag.prompt_id).label("prompt_count"))
            .outerjoin(PromptTag, Tag.id == PromptTag.tag_id)
            .group_by(Tag.id)
            .order_by(Tag.name)
        )
        rows = (await self._db.execute(stmt)).all()
        return [(row[0], row[1]) for row in rows]

    async def get_by_id(self, tag_id: int) -> Tag | None:
        stmt = select(Tag).where(Tag.id == tag_id)
        return (await self._db.execute(stmt)).scalar_one_or_none()

    async def get_by_name(self, name: str) -> Tag | None:
        """Case-insensitive lookup."""
        stmt = select(Tag).where(func.lower(Tag.name) == name.strip().lower())
        return (await self._db.execute(stmt)).scalar_one_or_none()

    async def get_prompt_count(self, tag_id: int) -> int:
        stmt = select(func.count()).select_from(PromptTag).where(PromptTag.tag_id == tag_id)
        return (await self._db.execute(stmt)).scalar_one()

    # ------------------------------------------------------------------
    # Writes
    # ------------------------------------------------------------------

    async def create(self, payload: TagCreate) -> Tag:
        tag = Tag(name=payload.name.strip(), color=payload.color)
        self._db.add(tag)
        await self._db.flush()
        await self._db.refresh(tag)
        return tag

    async def update(self, tag: Tag, payload: TagUpdate) -> Tag:
        if payload.name is not None:
            tag.name = payload.name.strip()
        if payload.color is not None:
            tag.color = payload.color
        await self._db.flush()
        await self._db.refresh(tag)
        return tag

    async def delete(self, tag: Tag) -> None:
        await self._db.delete(tag)
        await self._db.flush()
