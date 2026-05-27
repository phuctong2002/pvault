"""
Unit tests for T-10 — PromptService.

All DB and R2 interactions are replaced with AsyncMock / MagicMock so no
real database or storage service is needed.
"""
from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from api.models.audit_log import AuditAction
from api.models.prompt import OutputType, PromptStatus
from api.schemas.prompt import (
    PromptCreate,
    PromptUpdate,
)
from api.services.prompt_service import (
    PromptNotFoundError,
    PromptService,
    PromptTagNotFoundError,
)

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_prompt(
    prompt_id: int = 1,
    title: str = "Test Prompt",
    content: str = "A" * 200,
    output_type: OutputType = OutputType.IMAGE,
    status: PromptStatus = PromptStatus.PUBLISHED,
    tags: list | None = None,
    media_files: list | None = None,
) -> MagicMock:
    """Create a fake ORM Prompt object."""
    m = MagicMock()
    m.id = prompt_id
    m.title = title
    m.content = content
    m.output_type = output_type
    m.status = status
    m.tags = tags or []
    m.media_files = media_files or []
    m.model_suggestion = None
    m.use_case = None
    m.negative_prompt = None
    m.resolution = None
    m.temperature = None
    m.style_reference = None
    m.dimensions = None
    # Simulate computed properties
    m.content_excerpt = content[:120] + "…" if len(content) > 120 else content
    m.thumbnail_url = None
    # Allow Pydantic from_attributes to read datetime fields
    from datetime import datetime
    m.created_at = datetime(2026, 1, 1, 12, 0, 0)
    m.updated_at = datetime(2026, 1, 1, 12, 0, 0)
    return m


def _make_service(
    prompt_repo: AsyncMock | None = None,
    audit_repo: AsyncMock | None = None,
) -> PromptService:
    service = PromptService.__new__(PromptService)
    service._prompt_repo = prompt_repo or AsyncMock()
    service._audit_repo = audit_repo or AsyncMock()
    return service


# ---------------------------------------------------------------------------
# list_public
# ---------------------------------------------------------------------------

class TestListPublic:
    @pytest.mark.asyncio
    async def test_returns_paginated_response(self):
        prompt = _make_prompt()
        repo = AsyncMock()
        repo.list_public.return_value = ([prompt], 1)

        service = _make_service(prompt_repo=repo)
        # Patch model_validate so we don't need a real ORM session
        with patch(
            "api.services.prompt_service.PromptListItem.model_validate",
            return_value=MagicMock(),
        ):
            result = await service.list_public(page=1, page_size=20)

        assert result.total == 1
        assert result.page == 1
        assert result.total_pages == 1
        assert len(result.items) == 1

    @pytest.mark.asyncio
    async def test_empty_returns_zero_total(self):
        repo = AsyncMock()
        repo.list_public.return_value = ([], 0)
        service = _make_service(prompt_repo=repo)

        with patch("api.services.prompt_service.PromptListItem.model_validate"):
            result = await service.list_public(page=1, page_size=20)

        assert result.total == 0
        assert result.items == []

    @pytest.mark.asyncio
    async def test_passes_filters_to_repo(self):
        repo = AsyncMock()
        repo.list_public.return_value = ([], 0)
        service = _make_service(prompt_repo=repo)

        with patch("api.services.prompt_service.PromptListItem.model_validate"):
            await service.list_public(
                page=2,
                page_size=10,
                output_types=[OutputType.VIDEO],
                tag_ids=[3, 4],
                q="cinematic",
            )

        repo.list_public.assert_awaited_once_with(
            page=2,
            page_size=10,
            output_types=[OutputType.VIDEO],
            tag_ids=[3, 4],
            q="cinematic",
        )

    @pytest.mark.asyncio
    async def test_total_pages_calculation(self):
        repo = AsyncMock()
        repo.list_public.return_value = ([], 25)  # 25 items total, page_size=10 → 3 pages
        service = _make_service(prompt_repo=repo)

        with patch("api.services.prompt_service.PromptListItem.model_validate"):
            result = await service.list_public(page=1, page_size=10)

        assert result.total_pages == 3


# ---------------------------------------------------------------------------
# get_public
# ---------------------------------------------------------------------------

class TestGetPublic:
    @pytest.mark.asyncio
    async def test_returns_response_for_published_prompt(self):
        prompt = _make_prompt(status=PromptStatus.PUBLISHED)
        repo = AsyncMock()
        repo.get_published_by_id.return_value = prompt
        service = _make_service(prompt_repo=repo)

        with patch(
            "api.services.prompt_service.PromptResponse.model_validate",
            return_value=MagicMock(id=1),
        ):
            result = await service.get_public(1)

        assert result.id == 1

    @pytest.mark.asyncio
    async def test_raises_not_found_for_missing_prompt(self):
        repo = AsyncMock()
        repo.get_published_by_id.return_value = None
        service = _make_service(prompt_repo=repo)

        with pytest.raises(PromptNotFoundError):
            await service.get_public(999)


# ---------------------------------------------------------------------------
# create
# ---------------------------------------------------------------------------

class TestCreatePrompt:
    @pytest.mark.asyncio
    async def test_creates_prompt_and_logs_audit(self):
        prompt = _make_prompt()
        prompt_repo = AsyncMock()
        prompt_repo.create.return_value = prompt
        audit_repo = AsyncMock()
        service = _make_service(prompt_repo=prompt_repo, audit_repo=audit_repo)

        payload = PromptCreate(
            title="New Prompt",
            content="Content here",
            output_type=OutputType.TEXT,
        )

        with patch(
            "api.services.prompt_service.PromptResponse.model_validate",
            return_value=MagicMock(id=1),
        ):
            result = await service.create(payload, user_id=1, ip="127.0.0.1")

        prompt_repo.create.assert_awaited_once_with(payload)
        audit_repo.log.assert_awaited_once_with(
            action=AuditAction.CREATE,
            user_id=1,
            resource_type="prompt",
            resource_id="1",
            ip_address="127.0.0.1",
        )
        assert result.id == 1

    @pytest.mark.asyncio
    async def test_raises_tag_not_found_on_invalid_tags(self):
        prompt_repo = AsyncMock()
        prompt_repo.create.side_effect = ValueError("tag not found")
        service = _make_service(prompt_repo=prompt_repo)

        payload = PromptCreate(
            title="Prompt",
            content="Content",
            output_type=OutputType.IMAGE,
            tag_ids=[9999],
        )
        with pytest.raises(PromptTagNotFoundError):
            await service.create(payload, user_id=1)


# ---------------------------------------------------------------------------
# update
# ---------------------------------------------------------------------------

class TestUpdatePrompt:
    @pytest.mark.asyncio
    async def test_updates_and_logs_audit(self):
        prompt = _make_prompt()
        prompt_repo = AsyncMock()
        prompt_repo.get_by_id.return_value = prompt
        prompt_repo.update.return_value = prompt
        audit_repo = AsyncMock()
        service = _make_service(prompt_repo=prompt_repo, audit_repo=audit_repo)

        payload = PromptUpdate(title="Updated Title")
        with patch(
            "api.services.prompt_service.PromptResponse.model_validate",
            return_value=MagicMock(id=1),
        ):
            await service.update(1, payload, user_id=2, ip="10.0.0.1")

        prompt_repo.update.assert_awaited_once()
        audit_repo.log.assert_awaited_once_with(
            action=AuditAction.UPDATE,
            user_id=2,
            resource_type="prompt",
            resource_id="1",
            ip_address="10.0.0.1",
        )

    @pytest.mark.asyncio
    async def test_raises_not_found_for_missing_prompt(self):
        prompt_repo = AsyncMock()
        prompt_repo.get_by_id.return_value = None
        service = _make_service(prompt_repo=prompt_repo)

        with pytest.raises(PromptNotFoundError):
            await service.update(999, PromptUpdate(), user_id=1)


# ---------------------------------------------------------------------------
# delete
# ---------------------------------------------------------------------------

class TestDeletePrompt:
    @pytest.mark.asyncio
    async def test_deletes_and_logs_audit(self):
        media = MagicMock()
        media.r2_key = "images/abc.webp"
        prompt = _make_prompt(media_files=[media])

        prompt_repo = AsyncMock()
        prompt_repo.get_by_id.return_value = prompt
        audit_repo = AsyncMock()
        service = _make_service(prompt_repo=prompt_repo, audit_repo=audit_repo)

        with patch("api.services.prompt_service._cleanup_r2", new_callable=AsyncMock) as mock_r2:
            await service.delete(1, user_id=3, ip="192.168.1.1")

        prompt_repo.delete.assert_awaited_once_with(prompt)
        audit_repo.log.assert_awaited_once_with(
            action=AuditAction.DELETE,
            user_id=3,
            resource_type="prompt",
            resource_id="1",
            ip_address="192.168.1.1",
        )
        mock_r2.assert_awaited_once_with(["images/abc.webp"])

    @pytest.mark.asyncio
    async def test_delete_without_media_skips_r2_cleanup(self):
        prompt = _make_prompt(media_files=[])
        prompt_repo = AsyncMock()
        prompt_repo.get_by_id.return_value = prompt
        service = _make_service(prompt_repo=prompt_repo)

        with patch("api.services.prompt_service._cleanup_r2", new_callable=AsyncMock) as mock_r2:
            await service.delete(1, user_id=1)

        mock_r2.assert_not_called()

    @pytest.mark.asyncio
    async def test_raises_not_found_for_missing_prompt(self):
        prompt_repo = AsyncMock()
        prompt_repo.get_by_id.return_value = None
        service = _make_service(prompt_repo=prompt_repo)

        with pytest.raises(PromptNotFoundError):
            await service.delete(999, user_id=1)


# ---------------------------------------------------------------------------
# update_status
# ---------------------------------------------------------------------------

class TestUpdateStatus:
    @pytest.mark.asyncio
    async def test_publish_logs_publish_action(self):
        prompt = _make_prompt(status=PromptStatus.DRAFT)
        prompt_repo = AsyncMock()
        prompt_repo.get_by_id.return_value = prompt
        prompt_repo.update_status.return_value = prompt
        audit_repo = AsyncMock()
        service = _make_service(prompt_repo=prompt_repo, audit_repo=audit_repo)

        with patch(
            "api.services.prompt_service.PromptResponse.model_validate",
            return_value=MagicMock(),
        ):
            await service.update_status(1, PromptStatus.PUBLISHED, user_id=1)

        audit_repo.log.assert_awaited_once()
        call_kwargs = audit_repo.log.call_args.kwargs
        assert call_kwargs["action"] == AuditAction.PUBLISH

    @pytest.mark.asyncio
    async def test_unpublish_logs_unpublish_action(self):
        prompt = _make_prompt(status=PromptStatus.PUBLISHED)
        prompt_repo = AsyncMock()
        prompt_repo.get_by_id.return_value = prompt
        prompt_repo.update_status.return_value = prompt
        audit_repo = AsyncMock()
        service = _make_service(prompt_repo=prompt_repo, audit_repo=audit_repo)

        with patch(
            "api.services.prompt_service.PromptResponse.model_validate",
            return_value=MagicMock(),
        ):
            await service.update_status(1, PromptStatus.UNPUBLISHED, user_id=1)

        call_kwargs = audit_repo.log.call_args.kwargs
        assert call_kwargs["action"] == AuditAction.UNPUBLISH

    @pytest.mark.asyncio
    async def test_raises_not_found_for_missing_prompt(self):
        prompt_repo = AsyncMock()
        prompt_repo.get_by_id.return_value = None
        service = _make_service(prompt_repo=prompt_repo)

        with pytest.raises(PromptNotFoundError):
            await service.update_status(999, PromptStatus.PUBLISHED, user_id=1)


# ---------------------------------------------------------------------------
# content_excerpt property (ORM model)
# ---------------------------------------------------------------------------

class TestPromptContentExcerpt:
    """Test the @property helpers on the Prompt ORM model.

    Prompt() can be instantiated as a transient object (no session needed)
    when only mapped column values are set.
    """

    def _make(self, content: str) -> Prompt:  # noqa: F821
        from api.models.prompt import OutputType, Prompt
        return Prompt(
            title="T",
            content=content,
            output_type=OutputType.IMAGE,
        )

    def test_short_content_unchanged(self):
        p = self._make("Short")
        assert p.content_excerpt == "Short"

    def test_long_content_truncated_with_ellipsis(self):
        p = self._make("A" * 200)
        excerpt = p.content_excerpt
        assert len(excerpt) == 121  # 120 chars + "…" (1 Unicode char = 1 len unit)
        assert excerpt.endswith("…")

    def test_exactly_120_chars_unchanged(self):
        p = self._make("B" * 120)
        assert p.content_excerpt == "B" * 120
        assert not p.content_excerpt.endswith("…")
