"""
AuditRepository — write-only helper for recording admin actions (T-10).

Every write operation (CREATE / UPDATE / DELETE / PUBLISH / UNPUBLISH) that
mutates a prompt, tag, or media record must call AuditRepository.log() so the
change trail is maintained (SR-15).
"""
from __future__ import annotations

import logging

from sqlalchemy.ext.asyncio import AsyncSession

from api.models.audit_log import AuditAction, AuditLog

logger = logging.getLogger(__name__)


class AuditRepository:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db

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
