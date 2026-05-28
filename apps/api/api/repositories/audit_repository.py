"""
AuditRepository — write + read helper for the audit_logs table (T-10, T-25).

Every write operation (CREATE / UPDATE / DELETE / PUBLISH / UNPUBLISH) that
mutates a prompt, tag, or media record must call AuditRepository.log() so the
change trail is maintained (SR-15).
"""
from __future__ import annotations

import logging
from typing import Any

from sqlalchemy import func, outerjoin, select
from sqlalchemy.ext.asyncio import AsyncSession

from api.models.audit_log import AuditAction, AuditLog
from api.models.user import User

logger = logging.getLogger(__name__)


class AuditRepository:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db

    async def list_all(
        self,
        page: int,
        page_size: int,
        action: AuditAction | None = None,
    ) -> tuple[list[dict[str, Any]], int]:
        """
        Return (items, total) — paginated audit log entries newest-first.
        Each item is a dict that includes the acting user's email (joined).
        Used by T-25 admin audit log viewer.
        """
        filters = []
        if action is not None:
            filters.append(AuditLog.action == action)

        count_stmt = select(func.count()).select_from(AuditLog)
        if filters:
            count_stmt = count_stmt.where(*filters)
        total: int = (await self._db.execute(count_stmt)).scalar_one()

        stmt = (
            select(AuditLog, User.email.label("user_email"))
            .select_from(
                outerjoin(AuditLog, User, AuditLog.user_id == User.id)
            )
            .order_by(AuditLog.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        if filters:
            stmt = stmt.where(*filters)

        result = await self._db.execute(stmt)
        rows = result.all()

        items: list[dict[str, Any]] = [
            {
                "id": log.id,
                "user_id": log.user_id,
                "user_email": user_email,
                "action": log.action,
                "resource_type": log.resource_type,
                "resource_id": log.resource_id,
                "ip_address": log.ip_address,
                "detail": log.detail,
                "created_at": log.created_at,
            }
            for log, user_email in rows
        ]
        return items, total

    async def log(
        self,
        action: AuditAction,
        user_id: int | None = None,
        resource_type: str | None = None,
        resource_id: str | None = None,
        ip_address: str | None = None,
        detail: str | None = None,
    ) -> AuditLog:
        """
        Insert an audit log entry and flush so the row is visible within the
        current transaction (commit is handled by ``get_db``).

        Failures are logged and silently swallowed so an audit-write error
        never rolls back the parent business transaction.
        """
        try:
            entry = AuditLog(
                user_id=user_id,
                action=action,
                resource_type=resource_type,
                resource_id=str(resource_id) if resource_id is not None else None,
                ip_address=ip_address,
                detail=detail,
            )
            self._db.add(entry)
            await self._db.flush()
            return entry
        except Exception as exc:  # noqa: BLE001
            logger.error(
                "audit_log write failed action=%s resource=%s/%s: %s",
                action,
                resource_type,
                resource_id,
                exc,
            )
            raise  # Re-raise — callers decide whether to swallow
