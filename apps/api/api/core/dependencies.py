"""
Shared FastAPI dependencies.
"""
from __future__ import annotations

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from sqlalchemy.ext.asyncio import AsyncSession

from api.core import redis as redis_store
from api.core.database import get_db
from api.core.security import decode_token

security = HTTPBearer(auto_error=False)

# ---------------------------------------------------------------------------
# Admin auth dependency
# ---------------------------------------------------------------------------

async def require_admin(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """
    FastAPI dependency — validates RS256 JWT access token and asserts Admin role.

    Raises HTTP 401 when:
    - Authorization header is missing or malformed
    - Token is expired or has invalid signature
    - Token has been blacklisted (logged out)

    Raises HTTP 403 when:
    - Token is valid but role is not admin/super_admin

    Returns the decoded token payload dict on success.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail={"code": "NOT_AUTHENTICATED", "message": "Vui lòng đăng nhập để tiếp tục."},
        headers={"WWW-Authenticate": "Bearer"},
    )

    if credentials is None:
        raise credentials_exception

    try:
        payload = decode_token(credentials.credentials)
    except JWTError:
        raise credentials_exception

    # Validate token type
    if payload.get("type") != "access":
        raise credentials_exception

    # Check blacklist (logged-out tokens)
    jti: str = payload.get("jti", "")
    if await redis_store.is_token_blacklisted(jti):
        raise credentials_exception

    # Validate role
    role: str = payload.get("role", "")
    if role not in ("admin", "super_admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "FORBIDDEN", "message": "Bạn không có quyền thực hiện thao tác này."},
        )

    return payload


# ---------------------------------------------------------------------------
# Helper: extract current user payload (no role check — for logout etc.)
# ---------------------------------------------------------------------------

async def get_current_token(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
) -> dict:
    """
    Decode the access token without role enforcement.
    Used by logout endpoint to blacklist the caller's own token.
    """
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "NOT_AUTHENTICATED", "message": "Vui lòng đăng nhập để tiếp tục."},
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = decode_token(credentials.credentials)
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "INVALID_TOKEN", "message": "Token không hợp lệ hoặc đã hết hạn."},
            headers={"WWW-Authenticate": "Bearer"},
        )
    return payload
