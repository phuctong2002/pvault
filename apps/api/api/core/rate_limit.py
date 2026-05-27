"""
Rate limiting — Slowapi + Redis backend (T-09).

Limits applied:
  POST /api/auth/login    → 10 requests / minute / IP
  POST /api/admin/upload  → 10 requests / minute / authenticated user (fallback: IP)
  All other endpoints     → 200 requests / minute / IP  (default)

On limit exceeded:
  HTTP 429  +  Retry-After: <seconds>  header

Usage in a router:
    from api.core.rate_limit import limiter, get_user_or_ip_key

    @router.post("/login")
    @limiter.limit(settings.RATE_LIMIT_LOGIN)
    async def login(request: Request, ...):
        ...

    @router.post("/upload")
    @limiter.limit(settings.RATE_LIMIT_UPLOAD, key_func=get_user_or_ip_key)
    async def upload(request: Request, ...):
        ...
"""
from __future__ import annotations

import logging

from fastapi import Request
from fastapi.responses import JSONResponse
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from api.core.config import settings

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Key functions
# ---------------------------------------------------------------------------


def get_ip_key(request: Request) -> str:
    """Key function: rate-limit by client IP address."""
    return get_remote_address(request)


def get_user_or_ip_key(request: Request) -> str:
    """
    Key function for authenticated endpoints (e.g. upload).

    Returns ``user:<sub>`` when a valid Bearer token is present,
    falls back to remote IP address.  JWT decoding errors are silently
    swallowed so the key degrades gracefully to IP-based limiting.
    """
    auth_header = request.headers.get("authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[len("Bearer "):]
        try:
            # Lazy import — avoids circular dependency with security module
            from api.core.security import decode_token  # noqa: PLC0415

            payload = decode_token(token)
            sub = payload.get("sub")
            if sub:
                return f"user:{sub}"
        except Exception:  # noqa: BLE001
            pass
    return get_remote_address(request)


# ---------------------------------------------------------------------------
# Singleton Limiter — shared across all routers via app.state.limiter
# ---------------------------------------------------------------------------

limiter = Limiter(
    key_func=get_ip_key,
    storage_uri=settings.REDIS_URL,
    default_limits=[settings.RATE_LIMIT_DEFAULT],  # "200/minute"
    # Degrade to in-memory storage if Redis is temporarily unavailable.
    in_memory_fallback_enabled=True,
)


# ---------------------------------------------------------------------------
# 429 exception handler
# ---------------------------------------------------------------------------


async def rate_limit_exceeded_handler(
    request: Request,
    exc: RateLimitExceeded,
) -> JSONResponse:
    """
    Return a JSON ``429 Too Many Requests`` response with a ``Retry-After``
    header indicating the number of seconds until the rate-limit window resets.
    """
    detail = str(getattr(exc, "detail", "") or "rate limit exceeded")
    retry_after = _parse_retry_after(detail)

    logger.warning(
        "rate limit exceeded | path=%s method=%s key=%s detail=%s",
        request.url.path,
        request.method,
        _safe_key(request),
        detail,
    )

    response = JSONResponse(
        status_code=429,
        content={
            "code": "RATE_LIMIT_EXCEEDED",
            "message": "Too many requests. Please slow down and try again.",
            "detail": detail,
        },
    )
    response.headers["Retry-After"] = str(retry_after)
    return response


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------


def _parse_retry_after(detail: str) -> int:
    """
    Derive *seconds-until-reset* from the limit description string.

    Recognises patterns produced by the ``limits`` library such as:
        ``10 per 1 minute``, ``200 per 1 minute``, ``5 per 1 second``

    Falls back to 60 seconds (one minute window).
    """
    lowered = detail.lower()
    if "second" in lowered:
        return 1
    if "hour" in lowered:
        return 3600
    return 60  # default: minute-based window


def _safe_key(request: Request) -> str:
    """Return the rate-limit key without raising on any error."""
    try:
        return get_remote_address(request)
    except Exception:  # noqa: BLE001
        return "unknown"
