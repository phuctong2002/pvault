"""
Health check endpoint — GET /health

Returns 200 with service status.
Used by Docker Compose health checks, Railway deploy checks, and UptimeRobot (T-34).
"""
from __future__ import annotations

import time

from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()

_START_TIME = time.time()


class HealthResponse(BaseModel):
    status: str
    uptime_seconds: float
    version: str


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Health check",
    description="Returns 200 when the API is running. Used by load balancers and monitors.",
)
async def health_check() -> HealthResponse:
    from api.core.config import settings

    return HealthResponse(
        status="ok",
        uptime_seconds=round(time.time() - _START_TIME, 2),
        version=settings.APP_VERSION,
    )
