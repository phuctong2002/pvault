"""
Application configuration — loaded from environment variables via Pydantic v2 BaseSettings.
All secrets must be set in .env (never committed). See .env.example for required keys.
"""
from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ------------------------------------------------------------------
    # App
    # ------------------------------------------------------------------
    APP_ENV: str = "development"
    APP_NAME: str = "PromptVault API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    # ------------------------------------------------------------------
    # Database (PostgreSQL async)
    # ------------------------------------------------------------------
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/promptvault"

    # ------------------------------------------------------------------
    # Redis
    # ------------------------------------------------------------------
    REDIS_URL: str = "redis://localhost:6379/0"

    # ------------------------------------------------------------------
    # JWT (RS256)
    # RS256_PRIVATE_KEY / RS256_PUBLIC_KEY: PEM strings stored in env vars.
    # ------------------------------------------------------------------
    JWT_ALGORITHM: str = "RS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 480       # 8 hours
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    RS256_PRIVATE_KEY: str = ""
    RS256_PUBLIC_KEY: str = ""

    # ------------------------------------------------------------------
    # Cloudflare R2
    # ------------------------------------------------------------------
    R2_ACCOUNT_ID: str = ""
    R2_ACCESS_KEY_ID: str = ""
    R2_SECRET_ACCESS_KEY: str = ""
    R2_BUCKET_NAME: str = "promptvault-media"
    R2_PUBLIC_DOMAIN: str = ""          # e.g. https://media.promptvault.io

    # ------------------------------------------------------------------
    # CORS
    # Stored as comma-separated string in .env: CORS_ORIGINS=http://a.com,http://b.com
    # ------------------------------------------------------------------
    CORS_ORIGINS: str = "http://localhost:3000"

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    # ------------------------------------------------------------------
    # Rate limiting
    # ------------------------------------------------------------------
    RATE_LIMIT_LOGIN: str = "10/minute"
    RATE_LIMIT_UPLOAD: str = "10/minute"
    RATE_LIMIT_DEFAULT: str = "200/minute"


settings = Settings()
