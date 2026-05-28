"""
Admin prompt management endpoints (T-10).

All endpoints require a valid Admin JWT (require_admin dependency).

POST   /api/admin/prompts            — create
PUT    /api/admin/prompts/{id}       — update (partial)
DELETE /api/admin/prompts/{id}       — delete (+ R2 media cleanup)
PATCH  /api/admin/prompts/{id}/status — toggle publish / unpublish
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from slowapi.util import get_remote_address
from sqlalchemy.ext.asyncio import AsyncSession

from api.core.database import get_db
from api.core.dependencies import require_admin
from api.models.prompt import OutputType, PromptStatus
from api.repositories.audit_repository import AuditRepository
from api.repositories.prompt_repository import PromptRepository
from api.schemas.common import PaginatedResponse
from api.schemas.prompt import (
    PromptCreate,
    PromptListItem,
    PromptResponse,
    PromptStatusUpdate,
    PromptUpdate,
)
from api.services.prompt_service import (
    PromptNotFoundError,
    PromptService,
    PromptTagNotFoundError,
)

router = APIRouter(prefix="/api/admin/prompts", tags=["Prompts — Admin"])


def _get_service(db: AsyncSession = Depends(get_db)) -> PromptService:
    return PromptService(
        prompt_repo=PromptRepository(db),
        audit_repo=AuditRepository(db),
    )


# ---------------------------------------------------------------------------
# GET /api/admin/prompts
# ---------------------------------------------------------------------------

@router.get(
    "",
    response_model=PaginatedResponse[PromptListItem],
    summary="List all prompts (admin)",
    description=(
        "Returns a paginated list of **all** prompts regardless of status.\n\n"
        "**Filters:** `status`, `output_types`, `q` (ILIKE).\n\n"
        "Requires Admin JWT."
    ),
)
async def list_prompts_admin(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    prompt_status: Optional[PromptStatus] = Query(None, alias="status"),
    output_types: Optional[list[OutputType]] = Query(None),
    q: Optional[str] = Query(None),
    _admin: dict = Depends(require_admin),
    service: PromptService = Depends(_get_service),
) -> PaginatedResponse[PromptListItem]:
    return await service.list_admin(
        page=page,
        page_size=page_size,
        status=prompt_status,
        output_types=output_types,
        q=q,
    )


# ---------------------------------------------------------------------------
# GET /api/admin/prompts/{prompt_id}
# ---------------------------------------------------------------------------

@router.get(
    "/{prompt_id}",
    response_model=PromptResponse,
    summary="Get prompt (admin)",
    description=(
        "Returns full detail of **any** prompt regardless of status.\n\n"
        "Requires Admin JWT."
    ),
)
async def get_prompt_admin(
    prompt_id: int,
    _admin: dict = Depends(require_admin),
    service: PromptService = Depends(_get_service),
) -> PromptResponse:
    try:
        return await service.get_admin(prompt_id)
    except PromptNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "PROMPT_NOT_FOUND", "message": "Prompt không tìm thấy."},
        )


# ---------------------------------------------------------------------------
# POST /api/admin/prompts
# ---------------------------------------------------------------------------

@router.post(
    "",
    response_model=PromptResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create prompt",
    description=(
        "Creates a new prompt. Defaults to `draft` status unless `status` is set to "
        "`published`.\n\n"
        "Provide `tag_ids` to attach existing tags.\n\n"
        "Writes a `CREATE` audit log entry."
    ),
)
async def create_prompt(
    request: Request,
    payload: PromptCreate,
    admin: dict = Depends(require_admin),
    service: PromptService = Depends(_get_service),
) -> PromptResponse:
    try:
        return await service.create(
            payload=payload,
            user_id=int(admin["sub"]),
            ip=get_remote_address(request),
        )
    except PromptTagNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "TAG_NOT_FOUND", "message": exc.message},
        )


# ---------------------------------------------------------------------------
# PUT /api/admin/prompts/{prompt_id}
# ---------------------------------------------------------------------------

@router.put(
    "/{prompt_id}",
    response_model=PromptResponse,
    summary="Update prompt",
    description=(
        "Partially updates an existing prompt — only non-null fields are applied.\n\n"
        "To remove all tags, send `tag_ids: []`.\n"
        "Omit `tag_ids` entirely to leave tags unchanged.\n\n"
        "Writes an `UPDATE` audit log entry."
    ),
)
async def update_prompt(
    request: Request,
    prompt_id: int,
    payload: PromptUpdate,
    admin: dict = Depends(require_admin),
    service: PromptService = Depends(_get_service),
) -> PromptResponse:
    try:
        return await service.update(
            prompt_id=prompt_id,
            payload=payload,
            user_id=int(admin["sub"]),
            ip=get_remote_address(request),
        )
    except PromptNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "PROMPT_NOT_FOUND", "message": "Prompt không tìm thấy."},
        )
    except PromptTagNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "TAG_NOT_FOUND", "message": exc.message},
        )


# ---------------------------------------------------------------------------
# DELETE /api/admin/prompts/{prompt_id}
# ---------------------------------------------------------------------------

@router.delete(
    "/{prompt_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete prompt",
    description=(
        "Permanently deletes a prompt and all its associated media records.\n\n"
        "R2 objects are deleted **best-effort** (a storage failure does not block "
        "the DB deletion).\n\n"
        "Writes a `DELETE` audit log entry."
    ),
)
async def delete_prompt(
    request: Request,
    prompt_id: int,
    admin: dict = Depends(require_admin),
    service: PromptService = Depends(_get_service),
) -> dict:
    try:
        await service.delete(
            prompt_id=prompt_id,
            user_id=int(admin["sub"]),
            ip=get_remote_address(request),
        )
    except PromptNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "PROMPT_NOT_FOUND", "message": "Prompt không tìm thấy."},
        )
    return {"message": f"Prompt {prompt_id} đã được xoá thành công."}


# ---------------------------------------------------------------------------
# PATCH /api/admin/prompts/{prompt_id}/status
# ---------------------------------------------------------------------------

@router.patch(
    "/{prompt_id}/status",
    response_model=PromptResponse,
    summary="Toggle publish status",
    description=(
        "Sets the prompt status to `published`, `unpublished`, or `draft`.\n\n"
        "Writes a `PUBLISH` or `UNPUBLISH` audit log entry."
    ),
)
async def update_prompt_status(
    request: Request,
    prompt_id: int,
    payload: PromptStatusUpdate,
    admin: dict = Depends(require_admin),
    service: PromptService = Depends(_get_service),
) -> PromptResponse:
    try:
        return await service.update_status(
            prompt_id=prompt_id,
            status=payload.status,
            user_id=int(admin["sub"]),
            ip=get_remote_address(request),
        )
    except PromptNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "PROMPT_NOT_FOUND", "message": "Prompt không tìm thấy."},
        )
