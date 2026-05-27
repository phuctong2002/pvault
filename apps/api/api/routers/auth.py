"""
Authentication endpoints — T-04.

POST /api/auth/login   — issue access token + set refresh cookie
POST /api/auth/refresh — rotate refresh token, issue new access token
POST /api/auth/logout  — blacklist access token, revoke refresh token
"""
from __future__ import annotations

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from api.core.config import settings
from api.core.database import get_db
from api.core.dependencies import get_current_token
from api.core.rate_limit import limiter
from api.repositories.user_repository import UserRepository
from api.schemas.auth import LoginRequest, RefreshResponse, TokenResponse
from api.services.auth_service import AuthError, AuthService

router = APIRouter(prefix="/api/auth", tags=["Auth"])

_REFRESH_COOKIE = "refresh_token"


def _get_auth_service(db: AsyncSession = Depends(get_db)) -> AuthService:
    return AuthService(UserRepository(db))


# ---------------------------------------------------------------------------
# POST /api/auth/login
# ---------------------------------------------------------------------------
@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Admin login",
    description=(
        "Authenticates admin credentials. Returns JWT access token (8h). "
        "Sets HttpOnly `refresh_token` cookie (30d if `remember_me=true`, else 1d). "
        "Locks account for 15 min after 5 consecutive failures.\n\n"
        "**Rate limit:** 10 requests / minute / IP — returns `429` with `Retry-After` header."
    ),
)
@limiter.limit(settings.RATE_LIMIT_LOGIN)
async def login(
    request: Request,
    payload: LoginRequest,
    response: Response,
    service: AuthService = Depends(_get_auth_service),
) -> TokenResponse:
    try:
        access_token, _, refresh_token, access_expires, refresh_expires = (
            await service.login(payload.email, payload.password, payload.remember_me)
        )
    except AuthError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        )

    # Set HttpOnly refresh token cookie (SR-03)
    response.set_cookie(
        key=_REFRESH_COOKIE,
        value=refresh_token,
        httponly=True,
        secure=True,        # HTTPS only in production; dev browsers accept secure on localhost
        samesite="lax",
        max_age=refresh_expires,
        path="/api/auth",   # Scope cookie to auth routes only
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=access_expires,
    )


# ---------------------------------------------------------------------------
# POST /api/auth/refresh
# ---------------------------------------------------------------------------
@router.post(
    "/refresh",
    response_model=RefreshResponse,
    summary="Refresh access token",
    description=(
        "Reads the `refresh_token` HttpOnly cookie, validates it, "
        "rotates the refresh token (old one is revoked), "
        "and returns a new access token."
    ),
)
async def refresh_token(
    response: Response,
    refresh_token_cookie: str | None = Cookie(default=None, alias=_REFRESH_COOKIE),
    service: AuthService = Depends(_get_auth_service),
) -> RefreshResponse:
    if not refresh_token_cookie:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "MISSING_REFRESH_TOKEN", "message": "Refresh token không tìm thấy."},
        )

    try:
        new_access, _, new_refresh, access_expires, refresh_expires = (
            await service.refresh(refresh_token_cookie)
        )
    except AuthError as exc:
        # Clear stale cookie on failure
        response.delete_cookie(key=_REFRESH_COOKIE, path="/api/auth")
        raise HTTPException(
            status_code=exc.status_code,
            detail={"code": exc.code, "message": exc.message},
        )

    # Rotate cookie
    response.set_cookie(
        key=_REFRESH_COOKIE,
        value=new_refresh,
        httponly=True,
        secure=True,
        samesite="lax",
        max_age=refresh_expires,
        path="/api/auth",
    )

    return RefreshResponse(
        access_token=new_access,
        token_type="bearer",
        expires_in=access_expires,
    )


# ---------------------------------------------------------------------------
# POST /api/auth/logout
# ---------------------------------------------------------------------------
@router.post(
    "/logout",
    summary="Logout",
    description=(
        "Blacklists the current access token in Redis (TTL = remaining lifetime). "
        "Revokes the refresh token. Clears the HttpOnly cookie."
    ),
)
async def logout(
    response: Response,
    token_payload: dict = Depends(get_current_token),
    refresh_token_cookie: str | None = Cookie(default=None, alias=_REFRESH_COOKIE),
    service: AuthService = Depends(_get_auth_service),
) -> dict:
    access_jti: str = token_payload.get("jti", "")
    access_exp: int = token_payload.get("exp", 0)

    # Extract refresh JTI from cookie if present
    refresh_jti: str | None = None
    if refresh_token_cookie:
        try:
            from api.core.security import decode_token
            rp = decode_token(refresh_token_cookie)
            refresh_jti = rp.get("jti")
        except Exception:
            pass  # Cookie may be expired — still proceed with access token blacklist

    await service.logout(access_jti, access_exp, refresh_jti)

    response.delete_cookie(key=_REFRESH_COOKIE, path="/api/auth")
    return {"message": "Đăng xuất thành công."}
