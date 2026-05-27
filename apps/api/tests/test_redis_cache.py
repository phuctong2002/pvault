"""
Unit tests for Redis cache helpers (cache_get / cache_set / cache_invalidate).
Uses fakeredis so no real Redis instance is needed.
"""
from __future__ import annotations

from unittest.mock import AsyncMock, patch

import pytest

from api.core import redis as redis_module

# ---------------------------------------------------------------------------
# Helpers — fake Redis backed by a dict
# ---------------------------------------------------------------------------

class FakeRedis:
    """Minimal in-memory Redis stub for testing."""

    def __init__(self):
        self._store: dict[str, str] = {}

    async def get(self, key: str) -> str | None:
        return self._store.get(key)

    async def set(self, key: str, value: str, ex: int | None = None) -> None:
        self._store[key] = value

    async def delete(self, *keys: str) -> None:
        for k in keys:
            self._store.pop(k, None)

    async def scan(self, cursor: int, match: str = "*", count: int = 100):
        import fnmatch
        matched = [k for k in self._store if fnmatch.fnmatch(k, match)]
        return 0, matched  # cursor=0 means done

    async def exists(self, key: str) -> int:
        return 1 if key in self._store else 0

    async def incr(self, key: str) -> int:
        val = int(self._store.get(key, "0")) + 1
        self._store[key] = str(val)
        return val

    async def expire(self, key: str, seconds: int) -> None:
        pass  # TTL not simulated in unit tests


def _patch_redis(fake: FakeRedis):
    """Context manager that replaces the module-level pool with *fake*."""
    return patch.object(redis_module, "_redis_pool", fake)


# ---------------------------------------------------------------------------
# cache_get / cache_set
# ---------------------------------------------------------------------------

class TestCacheGetSet:
    @pytest.mark.asyncio
    async def test_cache_miss_returns_none(self):
        fake = FakeRedis()
        with _patch_redis(fake):
            result = await redis_module.cache_get("missing_key")
        assert result is None

    @pytest.mark.asyncio
    async def test_cache_set_then_get(self):
        fake = FakeRedis()
        data = {"items": [1, 2, 3], "total": 3}
        with _patch_redis(fake):
            await redis_module.cache_set("prompts:page1", data, ttl=300)
            result = await redis_module.cache_get("prompts:page1")
        assert result == data

    @pytest.mark.asyncio
    async def test_cache_set_stores_with_prefix(self):
        fake = FakeRedis()
        with _patch_redis(fake):
            await redis_module.cache_set("mykey", "myvalue")
        assert "cache:mykey" in fake._store

    @pytest.mark.asyncio
    async def test_cache_get_deserializes_complex_types(self):
        fake = FakeRedis()
        payload = {"nested": {"list": [1, "two", 3.0]}, "flag": True}
        with _patch_redis(fake):
            await redis_module.cache_set("complex", payload)
            result = await redis_module.cache_get("complex")
        assert result == payload

    @pytest.mark.asyncio
    async def test_cache_get_swallows_redis_error(self):
        """cache_get must not raise even if Redis is down."""
        broken = FakeRedis()
        broken.get = AsyncMock(side_effect=ConnectionError("Redis down"))
        with _patch_redis(broken):
            result = await redis_module.cache_get("any_key")
        assert result is None

    @pytest.mark.asyncio
    async def test_cache_set_swallows_redis_error(self):
        """cache_set must not raise even if Redis is down."""
        broken = FakeRedis()
        broken.set = AsyncMock(side_effect=ConnectionError("Redis down"))
        with _patch_redis(broken):
            # Should not raise
            await redis_module.cache_set("any_key", {"data": 1})


# ---------------------------------------------------------------------------
# cache_invalidate
# ---------------------------------------------------------------------------

class TestCacheInvalidate:
    @pytest.mark.asyncio
    async def test_invalidate_exact_key(self):
        fake = FakeRedis()
        with _patch_redis(fake):
            await redis_module.cache_set("prompts:page1", {"data": 1})
            await redis_module.cache_invalidate("prompts:page1")
            result = await redis_module.cache_get("prompts:page1")
        assert result is None

    @pytest.mark.asyncio
    async def test_invalidate_pattern(self):
        fake = FakeRedis()
        with _patch_redis(fake):
            await redis_module.cache_set("prompts:page1", 1)
            await redis_module.cache_set("prompts:page2", 2)
            await redis_module.cache_set("tags:all", 3)
            await redis_module.cache_invalidate("prompts:*")
            p1 = await redis_module.cache_get("prompts:page1")
            p2 = await redis_module.cache_get("prompts:page2")
            tags = await redis_module.cache_get("tags:all")
        assert p1 is None
        assert p2 is None
        assert tags == 3   # unrelated key untouched

    @pytest.mark.asyncio
    async def test_invalidate_multiple_keys(self):
        fake = FakeRedis()
        with _patch_redis(fake):
            await redis_module.cache_set("a", 1)
            await redis_module.cache_set("b", 2)
            await redis_module.cache_set("c", 3)
            await redis_module.cache_invalidate("a", "b")
            a = await redis_module.cache_get("a")
            b = await redis_module.cache_get("b")
            c = await redis_module.cache_get("c")
        assert a is None
        assert b is None
        assert c == 3

    @pytest.mark.asyncio
    async def test_invalidate_swallows_redis_error(self):
        broken = FakeRedis()
        broken.delete = AsyncMock(side_effect=ConnectionError("Redis down"))
        with _patch_redis(broken):
            # Should not raise
            await redis_module.cache_invalidate("some_key")


# ---------------------------------------------------------------------------
# token_blacklist helpers
# ---------------------------------------------------------------------------

class TestTokenBlacklist:
    @pytest.mark.asyncio
    async def test_blacklist_and_check(self):
        fake = FakeRedis()
        with _patch_redis(fake):
            await redis_module.blacklist_token("jti-abc", ttl_seconds=3600)
            assert await redis_module.is_token_blacklisted("jti-abc") is True

    @pytest.mark.asyncio
    async def test_non_blacklisted_token(self):
        fake = FakeRedis()
        with _patch_redis(fake):
            assert await redis_module.is_token_blacklisted("unknown-jti") is False
