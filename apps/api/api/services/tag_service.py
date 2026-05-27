"""
TagService — business logic for tag CRUD (T-11).
"""
from __future__ import annotations

from api.repositories.tag_repository import TagRepository
from api.schemas.tag import TagCreate, TagResponse, TagUpdate

# ---------------------------------------------------------------------------
# Custom exceptions
# ---------------------------------------------------------------------------

class TagNotFoundError(Exception):
    pass


class TagDuplicateError(Exception):
    def __init__(self, name: str) -> None:
        super().__init__(f"Tag '{name}' already exists.")
        self.name = name


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------

class TagService:
    def __init__(self, tag_repo: TagRepository) -> None:
        self._tag_repo = tag_repo

    async def list_tags(self) -> list[TagResponse]:
        rows = await self._tag_repo.list_with_counts()
        return [
            TagResponse(
                id=tag.id,
                name=tag.name,
                color=tag.color,
                created_at=tag.created_at,
                prompt_count=count,
            )
            for tag, count in rows
        ]

    async def create(self, payload: TagCreate) -> TagResponse:
        existing = await self._tag_repo.get_by_name(payload.name)
        if existing is not None:
            raise TagDuplicateError(payload.name)

        tag = await self._tag_repo.create(payload)
        return TagResponse(
            id=tag.id,
            name=tag.name,
            color=tag.color,
            created_at=tag.created_at,
            prompt_count=0,
        )

    async def update(self, tag_id: int, payload: TagUpdate) -> TagResponse:
        tag = await self._tag_repo.get_by_id(tag_id)
        if tag is None:
            raise TagNotFoundError(f"Tag {tag_id} not found.")

        # Uniqueness check — only when the name is actually changing
        if payload.name is not None and payload.name.strip().lower() != tag.name.lower():
            existing = await self._tag_repo.get_by_name(payload.name)
            if existing is not None:
                raise TagDuplicateError(payload.name)

        tag = await self._tag_repo.update(tag, payload)
        prompt_count = await self._tag_repo.get_prompt_count(tag_id)
        return TagResponse(
            id=tag.id,
            name=tag.name,
            color=tag.color,
            created_at=tag.created_at,
            prompt_count=prompt_count,
        )

    async def delete(self, tag_id: int) -> None:
        tag = await self._tag_repo.get_by_id(tag_id)
        if tag is None:
            raise TagNotFoundError(f"Tag {tag_id} not found.")
        await self._tag_repo.delete(tag)
