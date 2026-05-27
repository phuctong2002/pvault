"""
Tag endpoints — public list + admin CRUD (T-11).

GET    /api/tags                — list all tags with prompt count (public)
POST   /api/admin/tags          — create tag (unique name, case-insensitive)
PUT    /api/admin/tags/{id}     — update tag (unique name check)
DELETE /api/admin/tags/{id}     — delete tag (FK cascade removes associations)
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from api.core.database import get_db
from api.core.dependencies import require_admin
from api.repositories.tag_repository import TagRepository
from api.schemas.tag import TagCreate, TagResponse, TagUpdate
from api.services.tag_service import TagDuplicateError, TagNotFoundError, TagService

router = APIRouter(tags=["Tags"])


def _get_service(db: AsyncSession = Depends(get_db)) -> TagService:
    return TagService(tag_repo=TagRepository(db))


# ---------------------------------------------------------------------------
# GET /api/tags
# ---------------------------------------------------------------------------

@router.get(
    "/api/tags",
    response_model=list[TagResponse],
    summary="List all tags",
    description=(
        "Returns all tags ordered alphabetically, each with its associated prompt count.\n\n"
        "Public endpoint — no authentication required."
    ),
)
async def list_tags(
    service: TagService = Depends(_get_service),
) -> list[TagResponse]:
    return await service.list_tags()


# ---------------------------------------------------------------------------
# POST /api/admin/tags
# ---------------------------------------------------------------------------

@router.post(
    "/api/admin/tags",
    response_model=TagResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create tag",
    description=(
        "Creates a new tag. `name` is stored as-entered but uniqueness is checked "
        "case-insensitively (`Photography` and `photography` are the same).\n\n"
        "Requires Admin JWT."
    ),
)
async def create_tag(
    payload: TagCreate,
    _admin: dict = Depends(require_admin),
    service: TagService = Depends(_get_service),
) -> TagResponse:
    try:
        return await service.create(payload)
    except TagDuplicateError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "TAG_DUPLICATE", "message": str(exc)},
        )


# ---------------------------------------------------------------------------
# PUT /api/admin/tags/{tag_id}
# ---------------------------------------------------------------------------

@router.put(
    "/api/admin/tags/{tag_id}",
    response_model=TagResponse,
    summary="Update tag",
    description=(
        "Updates an existing tag. Checks uniqueness of `name` when changed.\n\n"
        "Requires Admin JWT."
    ),
)
async def update_tag(
    tag_id: int,
    payload: TagUpdate,
    _admin: dict = Depends(require_admin),
    service: TagService = Depends(_get_service),
) -> TagResponse:
    try:
        return await service.update(tag_id, payload)
    except TagNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "TAG_NOT_FOUND", "message": "Tag không tìm thấy."},
        )
    except TagDuplicateError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "TAG_DUPLICATE", "message": str(exc)},
        )


# ---------------------------------------------------------------------------
# DELETE /api/admin/tags/{tag_id}
# ---------------------------------------------------------------------------

@router.delete(
    "/api/admin/tags/{tag_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete tag",
    description=(
        "Deletes a tag and removes it from all associated prompts via FK cascade.\n\n"
        "Requires Admin JWT."
    ),
)
async def delete_tag(
    tag_id: int,
    _admin: dict = Depends(require_admin),
    service: TagService = Depends(_get_service),
) -> dict:
    try:
        await service.delete(tag_id)
    except TagNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "TAG_NOT_FOUND", "message": "Tag không tìm thấy."},
        )
    return {"message": f"Tag {tag_id} đã được xoá thành công."}
