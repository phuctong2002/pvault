"""
Unit tests for T-11 — TagService.

All DB interactions are replaced with AsyncMock so no real database is needed.
"""
from __future__ import annotations

from datetime import datetime
from unittest.mock import AsyncMock, MagicMock

import pytest

from api.schemas.tag import TagCreate, TagUpdate
from api.services.tag_service import TagDuplicateError, TagNotFoundError, TagService

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_tag(tag_id: int = 1, name: str = "Nature", color: str | None = "#00FF00") -> MagicMock:
    t = MagicMock()
    t.id = tag_id
    t.name = name
    t.color = color
    t.created_at = datetime(2026, 1, 1, 12, 0, 0)
    return t


def _make_service(repo: AsyncMock | None = None) -> TagService:
    service = TagService.__new__(TagService)
    service._tag_repo = repo or AsyncMock()
    return service


# ---------------------------------------------------------------------------
# list_tags
# ---------------------------------------------------------------------------

class TestListTags:
    @pytest.mark.asyncio
    async def test_returns_empty_list(self):
        repo = AsyncMock()
        repo.list_with_counts.return_value = []
        service = _make_service(repo)
        result = await service.list_tags()
        assert result == []

    @pytest.mark.asyncio
    async def test_returns_tags_with_counts(self):
        tag = _make_tag()
        repo = AsyncMock()
        repo.list_with_counts.return_value = [(tag, 5)]
        service = _make_service(repo)

        result = await service.list_tags()

        assert len(result) == 1
        assert result[0].id == 1
        assert result[0].name == "Nature"
        assert result[0].prompt_count == 5

    @pytest.mark.asyncio
    async def test_returns_multiple_tags(self):
        tags = [(_make_tag(i, f"Tag{i}"), i * 2) for i in range(1, 4)]
        repo = AsyncMock()
        repo.list_with_counts.return_value = tags
        service = _make_service(repo)

        result = await service.list_tags()

        assert len(result) == 3
        assert result[0].prompt_count == 2
        assert result[1].prompt_count == 4


# ---------------------------------------------------------------------------
# create
# ---------------------------------------------------------------------------

class TestCreateTag:
    @pytest.mark.asyncio
    async def test_creates_new_tag(self):
        tag = _make_tag()
        repo = AsyncMock()
        repo.get_by_name.return_value = None  # no duplicate
        repo.create.return_value = tag
        service = _make_service(repo)

        result = await service.create(TagCreate(name="Nature", color="#00FF00"))

        repo.create.assert_awaited_once()
        assert result.id == 1
        assert result.name == "Nature"
        assert result.prompt_count == 0

    @pytest.mark.asyncio
    async def test_raises_duplicate_for_existing_name(self):
        repo = AsyncMock()
        repo.get_by_name.return_value = _make_tag()  # already exists
        service = _make_service(repo)

        with pytest.raises(TagDuplicateError):
            await service.create(TagCreate(name="Nature"))

    @pytest.mark.asyncio
    async def test_does_not_call_create_on_duplicate(self):
        repo = AsyncMock()
        repo.get_by_name.return_value = _make_tag()
        service = _make_service(repo)

        with pytest.raises(TagDuplicateError):
            await service.create(TagCreate(name="Nature"))

        repo.create.assert_not_awaited()


# ---------------------------------------------------------------------------
# update
# ---------------------------------------------------------------------------

class TestUpdateTag:
    @pytest.mark.asyncio
    async def test_updates_existing_tag(self):
        original = _make_tag(name="Nature")
        updated = _make_tag(name="Wildlife")
        repo = AsyncMock()
        repo.get_by_id.return_value = original
        repo.get_by_name.return_value = None  # name not taken
        repo.update.return_value = updated
        repo.get_prompt_count.return_value = 3
        service = _make_service(repo)

        result = await service.update(1, TagUpdate(name="Wildlife"))

        repo.update.assert_awaited_once()
        assert result.name == "Wildlife"
        assert result.prompt_count == 3

    @pytest.mark.asyncio
    async def test_raises_not_found_for_missing_tag(self):
        repo = AsyncMock()
        repo.get_by_id.return_value = None
        service = _make_service(repo)

        with pytest.raises(TagNotFoundError):
            await service.update(999, TagUpdate(name="X"))

    @pytest.mark.asyncio
    async def test_raises_duplicate_if_name_taken_by_another_tag(self):
        existing_other = _make_tag(tag_id=2, name="Wildlife")
        original = _make_tag(tag_id=1, name="Nature")
        repo = AsyncMock()
        repo.get_by_id.return_value = original
        repo.get_by_name.return_value = existing_other  # same name, different ID
        service = _make_service(repo)

        with pytest.raises(TagDuplicateError):
            await service.update(1, TagUpdate(name="Wildlife"))

    @pytest.mark.asyncio
    async def test_allows_same_name_unchanged(self):
        """Updating a tag with its own name (same case) should not trigger duplicate."""
        tag = _make_tag(name="Nature")
        updated = _make_tag(name="Nature")
        repo = AsyncMock()
        repo.get_by_id.return_value = tag
        repo.update.return_value = updated
        repo.get_prompt_count.return_value = 0
        service = _make_service(repo)

        # name.strip().lower() == tag.name.lower() → no uniqueness check
        result = await service.update(1, TagUpdate(name="Nature"))

        repo.get_by_name.assert_not_awaited()
        assert result.name == "Nature"


# ---------------------------------------------------------------------------
# delete
# ---------------------------------------------------------------------------

class TestDeleteTag:
    @pytest.mark.asyncio
    async def test_deletes_existing_tag(self):
        tag = _make_tag()
        repo = AsyncMock()
        repo.get_by_id.return_value = tag
        service = _make_service(repo)

        await service.delete(1)

        repo.delete.assert_awaited_once_with(tag)

    @pytest.mark.asyncio
    async def test_raises_not_found_for_missing_tag(self):
        repo = AsyncMock()
        repo.get_by_id.return_value = None
        service = _make_service(repo)

        with pytest.raises(TagNotFoundError):
            await service.delete(999)
