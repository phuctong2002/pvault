"""
Public prompt endpoints (T-10).

GET /api/prompts          — paginated list of published prompts
GET /api/prompts/{id}     — detail of a single published prompt
"""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from api.core.database import get_db
from api.models.prompt import OutputType
from api.repositories.audit_repository import AuditRepository
from api.repositories.prompt_repository import PromptRepository
from api.schemas.common import PaginatedResponse
from api.schemas.prompt import PromptListItem, PromptResponse
from api.services.prompt_service import PromptNotFoundError, PromptService

router = APIRouter(prefix="/api/prompts", tags=["Prompts — Public"])


def _get_service(db: AsyncSession = Depends(get_db)) -> PromptService:
    return PromptService(
        prompt_repo=PromptRepository(db),
        audit_repo=AuditRepository(db),
    )


# ---------------------------------------------------------------------------
# GET /api/prompts
# ---------------------------------------------------------------------------

@router.get(
    "",
    response_model=PaginatedResponse[PromptListItem],
    summary="List published prompts",
    description=(
        "Returns a paginated list of **published** prompts.\n\n"
        "**Filters:**\n"
        "- `output_types` — one or more: `image`, `video`, `text`, `logo`, `poster`\n"
        "- `tag_ids` — prompts matching ANY of the given tag IDs are returned\n"
        "- `q` — case-insensitive search on title and content\n\n"
        "**Sort:** newest first (`created_at DESC`)."
    ),
)
async def list_prompts(
    request: Request,
    page: int = Query(1, ge=1, description="Page number (1-indexed)"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    output_types: Optional[list[OutputType]] = Query(None, description="Filter by output type"),
    tag_ids: Optional[list[int]] = Query(None, description="Filter by tag IDs (OR logic)"),
    q: Optional[str] = Query(None, description="Full-text search query (ILIKE)"),
    service: PromptService = Depends(_get_service),
) -> PaginatedResponse[PromptListItem]:
    return await service.list_public(
        page=page,
        page_size=page_size,
        output_types=output_types,
        tag_ids=tag_ids,
        q=q,
    )


# ---------------------------------------------------------------------------
# GET /api/prompts/{prompt_id}
# ---------------------------------------------------------------------------

@router.get(
    "/{prompt_id}",
    response_model=PromptResponse,
    summary="Get prompt detail",
    description=(
        "Returns the full detail of a single **published** prompt.\n\n"
        "Returns `404` if the prompt does not exist or is not yet published."
    ),
)
async def get_prompt(
    request: Request,
    prompt_id: int,
    service: PromptService = Depends(_get_service),
) -> PromptResponse:
    try:
        return await service.get_public(prompt_id)
    except PromptNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "PROMPT_NOT_FOUND", "message": "Prompt không tìm thấy."},
        )
