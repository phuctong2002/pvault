"""
Security utilities — JWT (RS256) + bcrypt password hashing.

Token structure:
    Access token payload:
        sub   — user id (str)
        email — user email
        role  — user role
        jti   — unique token id (for blacklisting)
        type  — "access"
        exp   — expiry timestamp
        iat   — issued-at timestamp

    Refresh token payload:
        sub   — user id (str)
        jti   — unique token id (for rotation)
        type  — "refresh"
        exp   — expiry timestamp
        iat   — issued-at timestamp
"""
from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta

from jose import jwt
from passlib.context import CryptContext

from api.core.config import settings

# ---------------------------------------------------------------------------
# Password hashing — bcrypt cost factor 12 (SR-04)
# ---------------------------------------------------------------------------
_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=12)


def hash_password(plain: str) -> str:
    """Return bcrypt hash of *plain* password."""
    return _pwd_context.hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    """Return True if *plain* matches *hashed*."""
    return _pwd_context.verify(plain, hashed)


# ---------------------------------------------------------------------------
# JWT helpers
# ---------------------------------------------------------------------------

def _private_key() -> str:
    """Return PEM private key, replacing literal \\n with real newlines."""
    return settings.RS256_PRIVATE_KEY.replace("\\n", "\n")


def _public_key() -> str:
    """Return PEM public key, replacing literal \\n with real newlines."""
    return settings.RS256_PUBLIC_KEY.replace("\\n", "\n")


def create_access_token(user_id: int, email: str, role: str) -> tuple[str, str, int]:
    """
    Create a signed RS256 access token.

    Returns:
        (token, jti, expires_in_seconds)
    """
    jti = str(uuid.uuid4())
    now = datetime.now(UTC)
    expire = now + timedelta(minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES)

    payload = {
        "sub": str(user_id),
        "email": email,
        "role": role,
        "jti": jti,
        "type": "access",
        "iat": now,
        "exp": expire,
    }
    token = jwt.encode(payload, _private_key(), algorithm=settings.JWT_ALGORITHM)
    expires_in = int((expire - now).total_seconds())
    return token, jti, expires_in


def create_refresh_token(user_id: int, remember_me: bool = False) -> tuple[str, str, int]:
    """
    Create a signed RS256 refresh token.

    Returns:
        (token, jti, expires_in_seconds)
    """
    jti = str(uuid.uuid4())
    now = datetime.now(UTC)
    days = settings.JWT_REFRESH_TOKEN_EXPIRE_DAYS if remember_me else 1
    expire = now + timedelta(days=days)

    payload = {
        "sub": str(user_id),
        "jti": jti,
        "type": "refresh",
        "iat": now,
        "exp": expire,
    }
    token = jwt.encode(payload, _private_key(), algorithm=settings.JWT_ALGORITHM)
    expires_in = int((expire - now).total_seconds())
    return token, jti, expires_in


def decode_token(token: str) -> dict:
    """
    Decode and verify a JWT token.
    Raises jose.JWTError on invalid/expired tokens.
    """
    return jwt.decode(token, _public_key(), algorithms=[settings.JWT_ALGORITHM])


def remaining_seconds(exp: int) -> int:
    """Return seconds remaining until Unix timestamp *exp*. Minimum 0."""
    delta = exp - int(datetime.now(UTC).timestamp())
    return max(delta, 0)
