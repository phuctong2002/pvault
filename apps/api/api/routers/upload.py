"""
Media upload endpoint.
Full implementation in T-11.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile, status

from api.core.config import settings
from api.core.dependencies import require_admin
from api.core.rate_limit import get_user_or_ip_key, limiter
from api.schemas.media import MediaResponse

router = APIRouter(prefix="/api/admin", tags=["Media — Admin"])


@router.post(
    "/upload",
    response_model=MediaResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload media file",
    description=(
        "Uploads an image (JPG/PNG/WebP ≤10MB) or video (MP4/WebM ≤500MB) to Cloudflare R2. "
        "Images are auto-resized to max 1920px width. "
        "Videos get an auto-generated thumbnail via ffmpeg. "
        "Returns a pre-signed URL valid for 1 hour. "
        "Full implementation in T-11.\n\n"
        "**Rate limit:** 10 requests / minute / authenticated user — returns `429` with `Retry-After` header."
    ),
)
@limiter.limit(settings.RATE_LIMIT_UPLOAD, key_func=get_user_or_ip_key)
async def upload_media(
    request: Request,
    prompt_id: int,
    file: UploadFile = File(...),
    _admin: dict = Depends(require_admin),
) -> MediaResponse:
    # TODO (T-11): validate MIME, size, resize/thumbnail, upload to R2, save media_files record
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="T-11 pending")


@router.get(
    "/media/{media_id}/url",
    summary="Get pre-signed media URL",
    description="Returns a fresh pre-signed URL (1h TTL) for a media file stored in R2.",
)
async def get_media_url(
    media_id: int,
    _admin: dict = Depends(require_admin),
) -> dict:
    # TODO (T-11): generate presigned URL from R2
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="T-11 pending")
