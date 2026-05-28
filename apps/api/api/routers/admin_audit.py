"""
Admin audit log endpoint (T-25).

GET /api/admin/audit-logs — paginated list with optional action filter.
"""

from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from api.core.database import get_db
from api.core.dependencies import require_admin
from api.models.audit_log import AuditAction
from api.repositories.audit_repository import AuditRepository
from api.schemas.audit_log import AuditLogResponse
from api.schemas.common import PaginatedResponse

router = APIRouter(prefix="/api/admin/audit-logs", tags=["Audit Log — Admin"])


def _get_repo(db: AsyncSession = Depends(get_db)) -> AuditRepository:
    return AuditRepository(db)


@router.get(
    "",
    response_model=PaginatedResponse[AuditLogResponse],
    summary="List audit logs",
    description=(
        "Returns a paginated list of audit log entries, newest first.\n\n"
        "**Filter:** `action` — one of `CREATE`, `UPDATE`, `DELETE`, `PUBLISH`, "
        "`UNPUBLISH`, `LOGIN`, `LOGOUT`, `LOGIN_FAILED`, `ACCOUNT_LOCKED`.\n\n"
        "Requires Admin JWT."
    ),
)
async def list_audit_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    action: Optional[AuditAction] = Query(None, description="Filter by action type"),
    _admin: dict = Depends(require_admin),
    repo: AuditRepository = Depends(_get_repo),
) -> PaginatedResponse[AuditLogResponse]:
    items_raw, total = await repo.list_all(
        page=page,
        page_size=page_size,
        action=action,
    )
    total_pages = max(1, (total + page_size - 1) // page_size) if total else 1
    return PaginatedResponse(
        items=[AuditLogResponse(**item) for item in items_raw],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
