"""
Media upload endpoints (T-11).

POST /api/admin/upload             — upload image or video linked to a prompt
GET  /api/admin/media/{id}/url     — refresh pre-signed URL for a media file
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from api.core.config import settings
from api.core.database import get_db
from api.core.dependencies import require_admin
from api.core.rate_limit import get_user_or_ip_key, limiter
from api.repositories.media_repository import MediaRepository
from api.schemas.media import MediaResponse
from api.services.media_service import (
    MediaFileTooLargeError,
    MediaNotFoundError,
    MediaService,
    MediaUnsupportedTypeError,
)

router = APIRouter(prefix="/api/admin", tags=["Media — Admin"])


def _get_service(db: AsyncSession = Depends(get_db)) -> MediaService:
    return MediaService(media_repo=MediaRepository(db))


# ---------------------------------------------------------------------------
# POST /api/admin/upload
# ---------------------------------------------------------------------------

@router.post(
    "/upload",
    response_model=MediaResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload media file",
    description=(
        "Uploads an image (JPG/PNG/WebP ≤10 MB) or video (MP4/WebM ≤500 MB) "
        "linked to a prompt.\n\n"
        "**Images:** auto-resized to max 1920 px, converted to WebP, stored in R2 `images/`.\n\n"
        "**Videos:** stored as-is in R2 `videos/`; a JPEG thumbnail is extracted from "
        "the first second via ffmpeg (best-effort — silently skipped if ffmpeg is absent).\n\n"
        "MIME type is validated from file content, not the filename extension.\n\n"
        "**Rate limit:** 10 requests / minute / authenticated user."
    ),
)
@limiter.limit(settings.RATE_LIMIT_UPLOAD, key_func=get_user_or_ip_key)
async def upload_media(
    request: Request,
    prompt_id: int = Query(..., description="ID of the prompt this media belongs to"),
    file: UploadFile = File(...),
    _admin: dict = Depends(require_admin),
    service: MediaService = Depends(_get_service),
) -> MediaResponse:
    try:
        return await service.upload(file=file, prompt_id=prompt_id)
    except MediaUnsupportedTypeError as exc:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail={
                "code": "UNSUPPORTED_MEDIA_TYPE",
                "message": (
                    f"File type '{exc.mime_type}' is not supported. "
                    "Accepted: image/jpeg, image/png, image/webp, video/mp4, video/webm."
                ),
            },
        )
    except MediaFileTooLargeError as exc:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail={
                "code": "FILE_TOO_LARGE",
                "message": str(exc),
            },
        )


# ---------------------------------------------------------------------------
# GET /api/admin/media/{media_id}/url
# ---------------------------------------------------------------------------

@router.get(
    "/media/{media_id}/url",
    summary="Get pre-signed media URL",
    description="Returns a fresh pre-signed URL (1-hour TTL) for a stored media file.",
)
async def get_media_url(
    media_id: int,
    _admin: dict = Depends(require_admin),
    service: MediaService = Depends(_get_service),
) -> dict:
    try:
        url = await service.get_presigned_url(media_id)
    except MediaNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "MEDIA_NOT_FOUND", "message": "Media file không tìm thấy."},
        )
    return {"url": url, "ttl_seconds": 3600}
