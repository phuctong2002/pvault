"""
Pydantic v2 schemas for AuditLog resources (T-25).
"""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict

from api.models.audit_log import AuditAction


class AuditLogResponse(BaseModel):
    """Single audit log entry including the acting user's email (joined)."""

    model_config = ConfigDict(from_attributes=False)

    id: int
    user_id: Optional[int] = None
    user_email: Optional[str] = None   # joined from users table
    action: AuditAction
    resource_type: Optional[str] = None
    resource_id: Optional[str] = None
    ip_address: Optional[str] = None
    detail: Optional[str] = None
    created_at: datetime
