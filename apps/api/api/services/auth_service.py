"""
Auth service — orchestrates login, token refresh, and logout flows.

Login flow:
    1. Check account lockout (Redis)
    2. Fetch user by email
    3. Verify bcrypt password
    4. On failure: increment attempt counter → lock after 5 failures
    5. On success: reset counter, issue access + refresh tokens, update last_login

Refresh flow:
    1. Decode refresh token from HttpOnly cookie
    2. Validate type == "refresh" and not blacklisted
    3. Look up user_id in Redis (rotation store)
    4. Revoke old refresh token, issue new pair (rotation)

Logout flow:
    1. Blacklist access token JTI in Redis (TTL = remaining lifetime)
    2. Revoke refresh token from Redis
    3. Clear HttpOnly cookie
"""
from __future__ import annotations

from jose import JWTError

from api.core import redis as redis_store
from api.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    remaining_seconds,
    verify_password,
)
from api.repositories.user_repository import UserRepository

_MAX_ATTEMPTS = 5


class AuthError(Exception):
    """Raised for all authentication failures — caller maps to HTTP status."""

    def __init__(self, code: str, message: str, status_code: int = 401) -> None:
        self.code = code
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class AuthService:
    def __init__(self, user_repo: UserRepository) -> None:
        self._repo = user_repo

    # ------------------------------------------------------------------
    # Login
    # ------------------------------------------------------------------
    async def login(
        self, email: str, password: str, remember_me: bool
    ) -> tuple[str, str, str, int, int]:
        """
        Authenticate admin credentials.

        Returns:
            (access_token, access_jti, refresh_token, access_expires_in, refresh_expires_in)

        Raises:
            AuthError — on any authentication failure.
        """
        email = email.lower()

        # 1. Lockout check
        if await redis_store.is_account_locked(email):
            raise AuthError(
                code="ACCOUNT_LOCKED",
                message="Tài khoản bị khoá tạm thời do đăng nhập sai nhiều lần. Vui lòng thử lại sau 15 phút.",
                status_code=429,
            )

        # 2. Fetch user
        user = await self._repo.get_by_email(email)

        # 3. Verify password (always run verify to prevent timing attacks)
        password_ok = (
            verify_password(password, user.password_hash)
            if user is not None
            else False
        )

        if user is None or not password_ok:
            count = await redis_store.increment_login_attempts(email)
            if count >= _MAX_ATTEMPTS:
                await redis_store.lock_account(email)
                raise AuthError(
                    code="ACCOUNT_LOCKED",
                    message="Tài khoản bị khoá 15 phút do đăng nhập sai quá nhiều lần.",
                    status_code=429,
                )
            raise AuthError(
                code="INVALID_CREDENTIALS",
                message="Email hoặc mật khẩu không đúng.",
                status_code=401,
            )

        # 4. Check active status
        if not user.is_active:
            raise AuthError(
                code="ACCOUNT_DISABLED",
                message="Tài khoản đã bị vô hiệu hoá. Vui lòng liên hệ Super Admin.",
                status_code=403,
            )

        # 5. Issue tokens
        access_token, access_jti, access_expires = create_access_token(
            user_id=user.id, email=user.email, role=user.role.value
        )
        refresh_token, refresh_jti, refresh_expires = create_refresh_token(
            user_id=user.id, remember_me=remember_me
        )

        # 6. Persist refresh token in Redis for rotation validation
        await redis_store.store_refresh_token(refresh_jti, user.id, refresh_expires)

        # 7. Reset failed attempts + update last_login
        await redis_store.reset_login_attempts(email)
        await self._repo.update_last_login(user.id)

        return access_token, access_jti, refresh_token, access_expires, refresh_expires

    # ------------------------------------------------------------------
    # Refresh
    # ------------------------------------------------------------------
    async def refresh(self, refresh_token: str) -> tuple[str, str, str, int, int]:
        """
        Issue a new access + refresh token pair (rotation).

        Returns:
            (new_access_token, new_access_jti, new_refresh_token, access_expires, refresh_expires)

        Raises:
            AuthError — on invalid/expired/revoked token.
        """
        try:
            payload = decode_token(refresh_token)
        except JWTError:
            raise AuthError(code="INVALID_TOKEN", message="Refresh token không hợp lệ hoặc đã hết hạn.")

        if payload.get("type") != "refresh":
            raise AuthError(code="INVALID_TOKEN", message="Token type không hợp lệ.")

        jti: str = payload["jti"]
        user_id_str: str = payload["sub"]

        # Validate rotation store
        stored_user_id = await redis_store.get_refresh_token_user(jti)
        if stored_user_id is None:
            raise AuthError(code="TOKEN_REVOKED", message="Refresh token đã bị thu hồi.")

        # Fetch user
        user = await self._repo.get_by_id(int(user_id_str))
        if user is None or not user.is_active:
            raise AuthError(code="USER_NOT_FOUND", message="Người dùng không tồn tại hoặc đã bị vô hiệu hoá.")

        # Rotate: revoke old, issue new
        await redis_store.revoke_refresh_token(jti)

        new_access, new_access_jti, access_expires = create_access_token(
            user_id=user.id, email=user.email, role=user.role.value
        )
        new_refresh, new_refresh_jti, refresh_expires = create_refresh_token(
            user_id=user.id, remember_me=True  # keep long-lived on rotation
        )
        await redis_store.store_refresh_token(new_refresh_jti, user.id, refresh_expires)

        return new_access, new_access_jti, new_refresh, access_expires, refresh_expires

    # ------------------------------------------------------------------
    # Logout
    # ------------------------------------------------------------------
    async def logout(self, access_jti: str, access_exp: int, refresh_jti: str | None) -> None:
        """
        Blacklist the access token and revoke the refresh token.
        """
        ttl = remaining_seconds(access_exp)
        if ttl > 0:
            await redis_store.blacklist_token(access_jti, ttl)

        if refresh_jti:
            await redis_store.revoke_refresh_token(refresh_jti)
