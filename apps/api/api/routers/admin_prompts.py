"""
Admin prompt management endpoints (require authentication).
Full implementation in T-10.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from api.core.database import get_db
from api.core.dependencies import require_admin
from api.schemas.prompt import (
    PromptCreate,
    PromptResponse,
    PromptStatusUpdate,
    PromptUpdate,
)

router = APIRouter(prefix="/api/admin/prompts", tags=["Prompts — Admin"])


@router.post(
    "",
    response_model=PromptResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create prompt",
    description="Creates a new prompt. Requires Admin JWT. Full implementation in T-10.",
)
async def create_prompt(
    payload: PromptCreate,
    db: AsyncSession = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> PromptResponse:
    # TODO (T-10): insert into DB, write audit_log
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="T-10 pending")


@router.put(
    "/{prompt_id}",
    response_model=PromptResponse,
    summary="Update prompt",
    description="Updates an existing prompt. Requires Admin JWT. Full implementation in T-10.",
)
async def update_prompt(
    prompt_id: int,
    payload: PromptUpdate,
    db: AsyncSession = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> PromptResponse:
    # TODO (T-10): update fields, write audit_log
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="T-10 pending")


@router.delete(
    "/{prompt_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete prompt",
    description="Hard-deletes a prompt and its media from R2. Requires Admin JWT. Full implementation in T-10.",
)
async def delete_prompt(
    prompt_id: int,
    db: AsyncSession = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> dict:
    # TODO (T-10): delete from DB + R2, write audit_log
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="T-10 pending")


@router.patch(
    "/{prompt_id}/status",
    response_model=PromptResponse,
    summary="Toggle publish status",
    description="Publish or unpublish a prompt. Requires Admin JWT. Full implementation in T-10.",
)
async def update_prompt_status(
    prompt_id: int,
    payload: PromptStatusUpdate,
    db: AsyncSession = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> PromptResponse:
    # TODO (T-10): update status, write audit_log
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="T-10 pending")
