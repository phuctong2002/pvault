"""
AuditLog ORM model.

Records every write operation performed by an Admin (SR-15).
Logs are retained for at least 90 days (enforced at the application / DB level).
"""
from __future__ import annotations

import enum
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Index, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from api.core.database import Base


class AuditAction(str, enum.Enum):
    CREATE = "CREATE"
    UPDATE = "UPDATE"
    DELETE = "DELETE"
    PUBLISH = "PUBLISH"
    UNPUBLISH = "UNPUBLISH"
    LOGIN = "LOGIN"
    LOGOUT = "LOGOUT"
    LOGIN_FAILED = "LOGIN_FAILED"
    ACCOUNT_LOCKED = "ACCOUNT_LOCKED"


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (
        # Support fast filtering by user, action, and time range (T-25)
        Index("ix_audit_logs_user_id", "user_id"),
        Index("ix_audit_logs_action", "action"),
        Index("ix_audit_logs_created_at", "created_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    # Nullable: login-failed events may not have a resolved user_id
    user_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    action: Mapped[AuditAction] = mapped_column(
        Enum(AuditAction, name="audit_action", create_type=True), nullable=False
    )
    # e.g. "prompt", "tag", "user", "media_file"
    resource_type: Mapped[str | None] = mapped_column(String(50), nullable=True)
    # String to accommodate different PK types in the future
    resource_id: Mapped[str | None] = mapped_column(String(50), nullable=True)
    # Client IP address (IPv4 or IPv6)
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)
    # Optional free-form detail (e.g. changed fields summary)
    detail: Mapped[str | None] = mapped_column(String(1000), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    def __repr__(self) -> str:
        return (
            f"<AuditLog id={self.id} action={self.action} "
            f"user_id={self.user_id} resource={self.resource_type}/{self.resource_id}>"
        )
