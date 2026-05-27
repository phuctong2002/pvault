"""
Public prompt endpoints.
Full implementation in T-10.
"""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from api.core.database import get_db
from api.schemas.common import PaginatedResponse
from api.schemas.prompt import OutputType, PromptListItem, PromptResponse

router = APIRouter(prefix="/api/prompts", tags=["Prompts — Public"])


@router.get(
    "",
    response_model=PaginatedResponse[PromptListItem],
    summary="List published prompts",
    description=(
        "Returns paginated list of published prompts. "
        "Supports filtering by output_type and tags. "
        "Full implementation in T-10."
    ),
)
async def list_prompts(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    output_types: Optional[list[OutputType]] = Query(None),
    tag_ids: Optional[list[int]] = Query(None),
    q: Optional[str] = Query(None, description="Full-text search query"),
    db: AsyncSession = Depends(get_db),
) -> PaginatedResponse[PromptListItem]:
    # TODO (T-10): implement query with filters, pagination, status=published
    return PaginatedResponse(items=[], total=0, page=page, page_size=page_size, total_pages=0)


@router.get(
    "/{prompt_id}",
    response_model=PromptResponse,
    summary="Get prompt detail",
    description="Returns full detail of a single published prompt. Full implementation in T-10.",
)
async def get_prompt(
    prompt_id: int,
    db: AsyncSession = Depends(get_db),
) -> PromptResponse:
    # TODO (T-10): fetch by id, raise 404 if not found or not published
    from fastapi import HTTPException, status
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="T-10 pending")
