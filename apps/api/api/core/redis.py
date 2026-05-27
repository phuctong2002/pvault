"""
Async Redis client — singleton pool shared across the application.

Usage:
    from api.core.redis import get_redis, cache_get, cache_set, cache_invalidate
    await cache_set("prompts:list:page1", data, ttl=300)
    data = await cache_get("prompts:list:page1")
    await cache_invalidate("prompts:*")          # pattern-based invalidation

Key namespaces:
    cache:{key}                    — generic API response cache
    token_blacklist:{jti}          — blacklisted access tokens (TTL = remaining token lifetime)
    login_attempts:{email}         — failed login counter (TTL = lockout window)
    account_locked:{email}         — lockout flag (TTL = 15 min)
    refresh_token:{jti}            — refresh token rotation store
"""
from __future__ import annotations

import json
import logging
from typing import Any

import redis.asyncio as aioredis

from api.core.config import settings

logger = logging.getLogger(__name__)

# Module-level pool — created once on first call, reused thereafter.
_redis_pool: aioredis.Redis | None = None


async def get_redis() -> aioredis.Redis:
    """Return the shared async Redis connection pool."""
    global _redis_pool
    if _redis_pool is None:
        _redis_pool = aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
        )
    return _redis_pool


async def close_redis() -> None:
    """Close the Redis pool — called on application shutdown."""
    global _redis_pool
    if _redis_pool is not None:
        await _redis_pool.aclose()
        _redis_pool = None


# ---------------------------------------------------------------------------
# Generic cache helpers  (used by T-27 — API response caching)
# ---------------------------------------------------------------------------

_CACHE_PREFIX = "cache:"


async def cache_get(key: str) -> Any | None:
    """
    Return the cached value for *key*, or None on miss / Redis unavailable.
    Values are stored as JSON strings and deserialized on read.
    Failures are logged and swallowed so the caller can fall back to DB.
    """
    try:
        redis = await get_redis()
        raw = await redis.get(f"{_CACHE_PREFIX}{key}")
        if raw is None:
            return None
        return json.loads(raw)
    except Exception as exc:
        logger.warning("cache_get failed for key=%s: %s", key, exc)
        return None


async def cache_set(key: str, value: Any, ttl: int = 300) -> None:
    """
    Serialize *value* to JSON and store under *key* with *ttl* seconds.
    Failures are logged and swallowed — cache is best-effort.
    """
    try:
        redis = await get_redis()
        await redis.set(f"{_CACHE_PREFIX}{key}", json.dumps(value, default=str), ex=ttl)
    except Exception as exc:
        logger.warning("cache_set failed for key=%s: %s", key, exc)


async def cache_invalidate(*keys: str) -> None:
    """
    Delete one or more cache keys.
    Supports glob patterns via SCAN + DEL (e.g. "prompts:*").
    Failures are logged and swallowed.
    """
    try:
        redis = await get_redis()
        for key in keys:
            full_key = f"{_CACHE_PREFIX}{key}"
            if "*" in full_key or "?" in full_key:
                # Pattern-based: scan and delete in batches
                cursor = 0
                while True:
                    cursor, matched = await redis.scan(cursor, match=full_key, count=100)
                    if matched:
                        await redis.delete(*matched)
                    if cursor == 0:
                        break
            else:
                await redis.delete(full_key)
    except Exception as exc:
        logger.warning("cache_invalidate failed for keys=%s: %s", keys, exc)


# ---------------------------------------------------------------------------
# Auth-specific helpers
# ---------------------------------------------------------------------------

_LOCKOUT_SECONDS = 15 * 60          # 15 minutes
_MAX_ATTEMPTS = 5


async def increment_login_attempts(email: str) -> int:
    """
    Increment failed login counter for *email*.
    Sets TTL to lockout window on first increment.
    Returns the new attempt count.
    """
    redis = await get_redis()
    key = f"login_attempts:{email}"
    count = await redis.incr(key)
    if count == 1:
        # Start the window on first failure
        await redis.expire(key, _LOCKOUT_SECONDS)
    return count


async def is_account_locked(email: str) -> bool:
    """Return True if the account is currently locked out."""
    redis = await get_redis()
    return await redis.exists(f"account_locked:{email}") == 1


async def lock_account(email: str) -> None:
    """Lock the account for LOCKOUT_SECONDS."""
    redis = await get_redis()
    await redis.set(f"account_locked:{email}", "1", ex=_LOCKOUT_SECONDS)
    # Reset attempt counter so the window restarts after lockout expires
    await redis.delete(f"login_attempts:{email}")


async def reset_login_attempts(email: str) -> None:
    """Clear failed attempt counter on successful login."""
    redis = await get_redis()
    await redis.delete(f"login_attempts:{email}")
    await redis.delete(f"account_locked:{email}")


async def blacklist_token(jti: str, ttl_seconds: int) -> None:
    """Add a JWT ID to the blacklist with the token's remaining lifetime as TTL."""
    redis = await get_redis()
    await redis.set(f"token_blacklist:{jti}", "1", ex=ttl_seconds)


async def is_token_blacklisted(jti: str) -> bool:
    """Return True if the token has been blacklisted (logged out)."""
    redis = await get_redis()
    return await redis.exists(f"token_blacklist:{jti}") == 1


async def store_refresh_token(jti: str, user_id: int, ttl_seconds: int) -> None:
    """Persist refresh token JTI → user_id mapping for rotation validation."""
    redis = await get_redis()
    await redis.set(f"refresh_token:{jti}", str(user_id), ex=ttl_seconds)


async def get_refresh_token_user(jti: str) -> int | None:
    """Return user_id for a refresh token JTI, or None if expired/not found."""
    redis = await get_redis()
    val = await redis.get(f"refresh_token:{jti}")
    return int(val) if val is not None else None


async def revoke_refresh_token(jti: str) -> None:
    """Delete a refresh token (used during rotation and logout)."""
    redis = await get_redis()
    await redis.delete(f"refresh_token:{jti}")
