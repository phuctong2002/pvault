"""
Tag endpoints — public list + admin CRUD.
Full implementation in T-11.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from api.core.database import get_db
from api.core.dependencies import require_admin
from api.schemas.tag import TagCreate, TagResponse, TagUpdate

router = APIRouter(tags=["Tags"])


@router.get(
    "/api/tags",
    response_model=list[TagResponse],
    summary="List all tags",
    description="Returns all tags with prompt count. Public endpoint. Full implementation in T-11.",
)
async def list_tags(db: AsyncSession = Depends(get_db)) -> list[TagResponse]:
    # TODO (T-11): query tags with prompt count
    return []


@router.post(
    "/api/admin/tags",
    response_model=TagResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create tag",
    description="Creates a new tag. Name must be unique (case-insensitive). Requires Admin JWT.",
)
async def create_tag(
    payload: TagCreate,
    db: AsyncSession = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> TagResponse:
    # TODO (T-11): check unique name, insert
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="T-11 pending")


@router.put(
    "/api/admin/tags/{tag_id}",
    response_model=TagResponse,
    summary="Update tag",
)
async def update_tag(
    tag_id: int,
    payload: TagUpdate,
    db: AsyncSession = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> TagResponse:
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="T-11 pending")


@router.delete(
    "/api/admin/tags/{tag_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete tag",
    description="Deletes tag and removes it from all associated prompts. Requires Admin JWT.",
)
async def delete_tag(
    tag_id: int,
    db: AsyncSession = Depends(get_db),
    _admin: dict = Depends(require_admin),
) -> dict:
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="T-11 pending")
