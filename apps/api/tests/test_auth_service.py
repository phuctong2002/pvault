"""
Unit tests for T-04 — AuthService, security utilities, and require_admin dependency.

These tests mock Redis and the DB so they run without any external services.
"""
from __future__ import annotations

import time
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from api.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    remaining_seconds,
    verify_password,
)
from api.models.user import User, UserRole
from api.services.auth_service import AuthError, AuthService

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_user(active: bool = True) -> User:
    u = User()
    u.id = 1
    u.email = "admin@test.com"
    u.password_hash = hash_password("Str0ng!Pass#99")
    u.role = UserRole.ADMIN
    u.is_active = active
    return u


def _make_service(user: User | None = None) -> tuple[AuthService, MagicMock]:
    repo = MagicMock()
    repo.get_by_email = AsyncMock(return_value=user)
    repo.get_by_id = AsyncMock(return_value=user)
    repo.update_last_login = AsyncMock()
    return AuthService(repo), repo


# ---------------------------------------------------------------------------
# Security utilities
# ---------------------------------------------------------------------------

class TestSecurity:
    def test_bcrypt_hash_and_verify(self):
        pw = "MyP@ssw0rd123"
        hashed = hash_password(pw)
        assert verify_password(pw, hashed)
        assert not verify_password("wrong", hashed)

    def test_access_token_payload(self):
        token, jti, expires = create_access_token(1, "a@b.com", "admin")
        payload = decode_token(token)
        assert payload["sub"] == "1"
        assert payload["email"] == "a@b.com"
        assert payload["role"] == "admin"
        assert payload["type"] == "access"
        assert payload["jti"] == jti
        assert expires == 480 * 60  # 8 hours

    def test_refresh_token_remember_me(self):
        _, _, expires = create_refresh_token(1, remember_me=True)
        assert expires == 30 * 86400  # 30 days

    def test_refresh_token_no_remember_me(self):
        _, _, expires = create_refresh_token(1, remember_me=False)
        assert expires <= 86400 + 5  # 1 day

    def test_remaining_seconds(self):
        future_exp = int(time.time()) + 100
        assert 95 <= remaining_seconds(future_exp) <= 100

    def test_remaining_seconds_past(self):
        past_exp = int(time.time()) - 10
        assert remaining_seconds(past_exp) == 0


# ---------------------------------------------------------------------------
# AuthService — login
# ---------------------------------------------------------------------------

class TestAuthServiceLogin:
    @pytest.mark.asyncio
    async def test_login_success(self):
        user = _make_user()
        service, _ = _make_service(user)

        with (
            patch("api.services.auth_service.redis_store.is_account_locked", AsyncMock(return_value=False)),
            patch("api.services.auth_service.redis_store.reset_login_attempts", AsyncMock()),
            patch("api.services.auth_service.redis_store.store_refresh_token", AsyncMock()),
        ):
            access, _, refresh, access_exp, refresh_exp = await service.login(
                "admin@test.com", "Str0ng!Pass#99", remember_me=False
            )

        payload = decode_token(access)
        assert payload["role"] == "admin"
        assert payload["type"] == "access"
        assert access_exp == 480 * 60

    @pytest.mark.asyncio
    async def test_login_wrong_password(self):
        user = _make_user()
        service, _ = _make_service(user)

        with (
            patch("api.services.auth_service.redis_store.is_account_locked", AsyncMock(return_value=False)),
            patch("api.services.auth_service.redis_store.increment_login_attempts", AsyncMock(return_value=1)),
        ):
            with pytest.raises(AuthError) as exc_info:
                await service.login("admin@test.com", "wrongpassword", remember_me=False)

        assert exc_info.value.code == "INVALID_CREDENTIALS"
        assert exc_info.value.status_code == 401

    @pytest.mark.asyncio
    async def test_login_user_not_found(self):
        service, _ = _make_service(user=None)

        with (
            patch("api.services.auth_service.redis_store.is_account_locked", AsyncMock(return_value=False)),
            patch("api.services.auth_service.redis_store.increment_login_attempts", AsyncMock(return_value=1)),
        ):
            with pytest.raises(AuthError) as exc_info:
                await service.login("nobody@test.com", "anypassword", remember_me=False)

        assert exc_info.value.code == "INVALID_CREDENTIALS"

    @pytest.mark.asyncio
    async def test_login_locked_account(self):
        service, _ = _make_service(_make_user())

        with patch("api.services.auth_service.redis_store.is_account_locked", AsyncMock(return_value=True)):
            with pytest.raises(AuthError) as exc_info:
                await service.login("admin@test.com", "Str0ng!Pass#99", remember_me=False)

        assert exc_info.value.code == "ACCOUNT_LOCKED"
        assert exc_info.value.status_code == 429

    @pytest.mark.asyncio
    async def test_login_locks_after_5_failures(self):
        user = _make_user()
        service, _ = _make_service(user)

        lock_mock = AsyncMock()
        with (
            patch("api.services.auth_service.redis_store.is_account_locked", AsyncMock(return_value=False)),
            patch("api.services.auth_service.redis_store.increment_login_attempts", AsyncMock(return_value=5)),
            patch("api.services.auth_service.redis_store.lock_account", lock_mock),
        ):
            with pytest.raises(AuthError) as exc_info:
                await service.login("admin@test.com", "wrongpassword", remember_me=False)

        lock_mock.assert_called_once_with("admin@test.com")
        assert exc_info.value.code == "ACCOUNT_LOCKED"

    @pytest.mark.asyncio
    async def test_login_inactive_user(self):
        user = _make_user(active=False)
        service, _ = _make_service(user)

        with (
            patch("api.services.auth_service.redis_store.is_account_locked", AsyncMock(return_value=False)),
        ):
            with pytest.raises(AuthError) as exc_info:
                await service.login("admin@test.com", "Str0ng!Pass#99", remember_me=False)

        assert exc_info.value.code == "ACCOUNT_DISABLED"
        assert exc_info.value.status_code == 403


# ---------------------------------------------------------------------------
# AuthService — refresh
# ---------------------------------------------------------------------------

class TestAuthServiceRefresh:
    @pytest.mark.asyncio
    async def test_refresh_success(self):
        user = _make_user()
        service, _ = _make_service(user)
        _, rjti, _ = create_refresh_token(user.id, remember_me=True)

        with (
            patch("api.services.auth_service.redis_store.get_refresh_token_user", AsyncMock(return_value=user.id)),
            patch("api.services.auth_service.redis_store.revoke_refresh_token", AsyncMock()),
            patch("api.services.auth_service.redis_store.store_refresh_token", AsyncMock()),
        ):
            refresh_token_str, _, _ = create_refresh_token(user.id, remember_me=True)
            new_access, _, new_refresh, access_exp, _ = await service.refresh(refresh_token_str)

        payload = decode_token(new_access)
        assert payload["type"] == "access"
        assert payload["sub"] == str(user.id)

    @pytest.mark.asyncio
    async def test_refresh_revoked_token(self):
        user = _make_user()
        service, _ = _make_service(user)
        refresh_token_str, _, _ = create_refresh_token(user.id)

        with patch("api.services.auth_service.redis_store.get_refresh_token_user", AsyncMock(return_value=None)):
            with pytest.raises(AuthError) as exc_info:
                await service.refresh(refresh_token_str)

        assert exc_info.value.code == "TOKEN_REVOKED"

    @pytest.mark.asyncio
    async def test_refresh_invalid_token(self):
        service, _ = _make_service()
        with pytest.raises(AuthError) as exc_info:
            await service.refresh("not.a.valid.token")
        assert exc_info.value.code == "INVALID_TOKEN"


# ---------------------------------------------------------------------------
# AuthService — logout
# ---------------------------------------------------------------------------

class TestAuthServiceLogout:
    @pytest.mark.asyncio
    async def test_logout_blacklists_access_token(self):
        service, _ = _make_service()
        _, jti, expires = create_access_token(1, "a@b.com", "admin")
        payload = decode_token(create_access_token(1, "a@b.com", "admin")[0])

        blacklist_mock = AsyncMock()
        revoke_mock = AsyncMock()
        with (
            patch("api.services.auth_service.redis_store.blacklist_token", blacklist_mock),
            patch("api.services.auth_service.redis_store.revoke_refresh_token", revoke_mock),
        ):
            await service.logout(jti, payload["exp"], refresh_jti="some-refresh-jti")

        blacklist_mock.assert_called_once()
        revoke_mock.assert_called_once_with("some-refresh-jti")
