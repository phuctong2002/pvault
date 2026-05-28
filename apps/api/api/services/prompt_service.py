"""
PromptService — business logic layer for prompt CRUD (T-10).

Coordinates:
  • PromptRepository  — DB queries
  • AuditRepository   — write-audit trail (SR-15)
  • R2 client         — media cleanup on delete (best-effort)
"""
from __future__ import annotations

import logging

from api.models.audit_log import AuditAction
from api.models.prompt import OutputType, Prompt, PromptStatus
from api.repositories.audit_repository import AuditRepository
from api.repositories.prompt_repository import PromptRepository
from api.schemas.common import PaginatedResponse
from api.schemas.prompt import PromptCreate, PromptListItem, PromptResponse, PromptUpdate

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Custom exceptions  (mapped to HTTP codes in the routers)
# ---------------------------------------------------------------------------

class PromptNotFoundError(Exception):
    pass


class PromptTagNotFoundError(Exception):
    def __init__(self, message: str = "One or more tag IDs do not exist.") -> None:
        super().__init__(message)
        self.message = message


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------

class PromptService:
    def __init__(
        self,
        prompt_repo: PromptRepository,
        audit_repo: AuditRepository,
    ) -> None:
        self._prompt_repo = prompt_repo
        self._audit_repo = audit_repo

    # ------------------------------------------------------------------
    # Public reads
    # ------------------------------------------------------------------

    async def list_public(
        self,
        page: int,
        page_size: int,
        output_types: list[OutputType] | None = None,
        tag_ids: list[int] | None = None,
        q: str | None = None,
    ) -> PaginatedResponse[PromptListItem]:
        items, total = await self._prompt_repo.list_public(
            page=page,
            page_size=page_size,
            output_types=output_types,
            tag_ids=tag_ids,
            q=q,
        )
        total_pages = max(1, (total + page_size - 1) // page_size) if total else 1
        return PaginatedResponse(
            items=[PromptListItem.model_validate(p) for p in items],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    async def get_public(self, prompt_id: int) -> PromptResponse:
        prompt = await self._prompt_repo.get_published_by_id(prompt_id)
        if prompt is None:
            raise PromptNotFoundError(f"Prompt {prompt_id} not found or not published.")
        return PromptResponse.model_validate(prompt)

    # ------------------------------------------------------------------
    # Admin reads (all statuses)
    # ------------------------------------------------------------------

    async def list_admin(
        self,
        page: int,
        page_size: int,
        status: "PromptStatus | None" = None,
        output_types: "list[OutputType] | None" = None,
        q: str | None = None,
    ) -> "PaginatedResponse[PromptListItem]":
        items, total = await self._prompt_repo.list_all(
            page=page,
            page_size=page_size,
            status=status,
            output_types=output_types,
            q=q,
        )
        total_pages = max(1, (total + page_size - 1) // page_size) if total else 1
        return PaginatedResponse(
            items=[PromptListItem.model_validate(p) for p in items],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=total_pages,
        )

    async def get_admin(self, prompt_id: int) -> PromptResponse:
        """Return any prompt by ID regardless of status (admin only)."""
        prompt = await self._prompt_repo.get_by_id(prompt_id)
        if prompt is None:
            raise PromptNotFoundError(f"Prompt {prompt_id} not found.")
        return PromptResponse.model_validate(prompt)

    # ------------------------------------------------------------------
    # Admin writes
    # ------------------------------------------------------------------

    async def create(
        self,
        payload: PromptCreate,
        user_id: int,
        ip: str | None = None,
    ) -> PromptResponse:
        try:
            prompt = await self._prompt_repo.create(payload)
        except ValueError as exc:
            raise PromptTagNotFoundError(str(exc)) from exc

        await self._audit(
            action=AuditAction.CREATE,
            user_id=user_id,
            prompt=prompt,
            ip=ip,
        )
        return PromptResponse.model_validate(prompt)

    async def update(
        self,
        prompt_id: int,
        payload: PromptUpdate,
        user_id: int,
        ip: str | None = None,
    ) -> PromptResponse:
        prompt = await self._get_or_404(prompt_id)
        try:
            prompt = await self._prompt_repo.update(prompt, payload)
        except ValueError as exc:
            raise PromptTagNotFoundError(str(exc)) from exc

        await self._audit(
            action=AuditAction.UPDATE,
            user_id=user_id,
            prompt=prompt,
            ip=ip,
        )
        return PromptResponse.model_validate(prompt)

    async def delete(
        self,
        prompt_id: int,
        user_id: int,
        ip: str | None = None,
    ) -> None:
        prompt = await self._get_or_404(prompt_id)

        # Collect R2 keys before the row is deleted (cascade removes media_files)
        r2_keys = [mf.r2_key for mf in prompt.media_files]

        await self._audit(
            action=AuditAction.DELETE,
            user_id=user_id,
            prompt=prompt,
            ip=ip,
        )
        await self._prompt_repo.delete(prompt)

        # Best-effort R2 cleanup — never fail the request on storage errors
        if r2_keys:
            await _cleanup_r2(r2_keys)

    async def update_status(
        self,
        prompt_id: int,
        status: PromptStatus,
        user_id: int,
        ip: str | None = None,
    ) -> PromptResponse:
        prompt = await self._get_or_404(prompt_id)
        prompt = await self._prompt_repo.update_status(prompt, status)

        action = (
            AuditAction.PUBLISH
            if status == PromptStatus.PUBLISHED
            else AuditAction.UNPUBLISH
        )
        await self._audit(action=action, user_id=user_id, prompt=prompt, ip=ip)
        return PromptResponse.model_validate(prompt)

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    async def _get_or_404(self, prompt_id: int) -> Prompt:
        prompt = await self._prompt_repo.get_by_id(prompt_id)
        if prompt is None:
            raise PromptNotFoundError(f"Prompt {prompt_id} not found.")
        return prompt

    async def _audit(
        self,
        action: AuditAction,
        user_id: int,
        prompt: Prompt,
        ip: str | None,
    ) -> None:
        """Write audit log entry — errors are logged but do NOT bubble up."""
        try:
            await self._audit_repo.log(
                action=action,
                user_id=user_id,
                resource_type="prompt",
                resource_id=str(prompt.id),
                ip_address=ip,
            )
        except Exception as exc:  # noqa: BLE001
            logger.error(
                "audit log failed action=%s prompt_id=%s: %s",
                action,
                prompt.id,
                exc,
            )


# ---------------------------------------------------------------------------
# R2 cleanup helper
# ---------------------------------------------------------------------------

async def _cleanup_r2(r2_keys: list[str]) -> None:
    """
    Best-effort deletion of R2 objects.
    Called after a prompt is deleted from DB; failures are logged and swallowed
    so a storage error never blocks the API response.
    """
    try:
        from api.core.r2_client import r2  # lazy import

        await r2.delete_files(r2_keys)
        logger.info("R2 cleanup: deleted %d objects", len(r2_keys))
    except Exception as exc:  # noqa: BLE001
        logger.error("R2 cleanup failed for keys=%s: %s", r2_keys, exc)
