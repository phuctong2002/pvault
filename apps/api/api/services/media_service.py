"""
MediaService — upload business logic (T-11).

Flow for images:
  read bytes → detect MIME via python-magic → validate size → resize to ≤1920px
  (Pillow, converted to WebP) → upload to R2 images/ → save media_files record

Flow for videos:
  read bytes → detect MIME → validate size → upload to R2 videos/
  → best-effort thumbnail via ffmpeg → save media_files record

Both return a MediaResponse with a pre-signed URL (1 h TTL).
"""
from __future__ import annotations

import asyncio
import io
import logging
import os
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor

import magic
from fastapi import UploadFile

from api.core.r2_client import r2
from api.models.media_file import MediaFileType
from api.repositories.media_repository import MediaRepository
from api.schemas.media import MediaResponse

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

ALLOWED_IMAGE_MIMES: frozenset[str] = frozenset({"image/jpeg", "image/png", "image/webp"})
ALLOWED_VIDEO_MIMES: frozenset[str] = frozenset({"video/mp4", "video/webm"})
IMAGE_MAX_BYTES: int = 10 * 1024 * 1024   # 10 MB
VIDEO_MAX_BYTES: int = 500 * 1024 * 1024  # 500 MB
IMAGE_MAX_DIM: int = 1920                  # px

# One shared executor for CPU-bound image work
_executor = ThreadPoolExecutor(max_workers=2, thread_name_prefix="media")


# ---------------------------------------------------------------------------
# Custom exceptions  (mapped to HTTP codes in the router)
# ---------------------------------------------------------------------------

class MediaUnsupportedTypeError(Exception):
    def __init__(self, mime_type: str) -> None:
        super().__init__(f"Unsupported file type: {mime_type}")
        self.mime_type = mime_type


class MediaFileTooLargeError(Exception):
    def __init__(self, size_bytes: int, limit_bytes: int) -> None:
        super().__init__(
            f"File size {size_bytes:,} bytes exceeds limit of {limit_bytes:,} bytes."
        )
        self.size_bytes = size_bytes
        self.limit_bytes = limit_bytes


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------

class MediaService:
    def __init__(self, media_repo: MediaRepository) -> None:
        self._media_repo = media_repo

    async def upload(self, file: UploadFile, prompt_id: int) -> MediaResponse:
        """Read upload, validate, process, store in R2 + DB, return response."""
        raw = await file.read()
        original_filename = file.filename or "upload"

        # Detect ACTUAL MIME from file content (not extension / Content-Type header)
        detected_mime = magic.from_buffer(raw, mime=True)
        logger.debug("upload: file=%s detected_mime=%s size=%d", original_filename, detected_mime, len(raw))

        if detected_mime in ALLOWED_IMAGE_MIMES:
            return await self._handle_image(raw, original_filename, prompt_id, detected_mime)
        elif detected_mime in ALLOWED_VIDEO_MIMES:
            return await self._handle_video(raw, original_filename, prompt_id, detected_mime)
        else:
            raise MediaUnsupportedTypeError(detected_mime)

    async def get_presigned_url(self, media_id: int) -> str:
        """Return a fresh 1-hour presigned URL for an existing media file."""
        from api.services.media_service import MediaNotFoundError
        mf = await self._media_repo.get_by_id(media_id)
        if mf is None:
            raise MediaNotFoundError(f"MediaFile {media_id} not found.")
        return await r2.generate_presigned_url(mf.r2_key, ttl=3600)

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    async def _handle_image(
        self, raw: bytes, filename: str, prompt_id: int, mime: str
    ) -> MediaResponse:
        if len(raw) > IMAGE_MAX_BYTES:
            raise MediaFileTooLargeError(len(raw), IMAGE_MAX_BYTES)

        # Resize / convert to WebP in thread pool (CPU-bound)
        loop = asyncio.get_event_loop()
        img_bytes = await loop.run_in_executor(_executor, _resize_to_webp, raw)

        webp_filename = _stem(filename) + ".webp"
        r2_key = await r2.upload_file(
            data=img_bytes,
            folder="images",
            filename=webp_filename,
            content_type="image/webp",
        )

        url = r2.get_public_url(r2_key) or await r2.generate_presigned_url(r2_key)

        mf = await self._media_repo.create(
            prompt_id=prompt_id,
            file_type=MediaFileType.IMAGE,
            r2_key=r2_key,
            url=url,
            thumbnail_url=None,
            size_bytes=len(img_bytes),
            original_filename=filename,
            mime_type="image/webp",
        )

        return MediaResponse(
            id=mf.id,
            prompt_id=mf.prompt_id,
            file_type=mf.file_type,
            url=url,
            thumbnail_url=None,
            size_bytes=mf.size_bytes,
            original_filename=mf.original_filename,
            mime_type=mf.mime_type,
            created_at=mf.created_at,
        )

    async def _handle_video(
        self, raw: bytes, filename: str, prompt_id: int, mime: str
    ) -> MediaResponse:
        if len(raw) > VIDEO_MAX_BYTES:
            raise MediaFileTooLargeError(len(raw), VIDEO_MAX_BYTES)

        r2_key = await r2.upload_file(
            data=raw,
            folder="videos",
            filename=filename,
            content_type=mime,
        )

        url = r2.get_public_url(r2_key) or await r2.generate_presigned_url(r2_key)

        # Best-effort thumbnail — never fail the upload on ffmpeg errors
        thumb_url: str | None = None
        thumb_key: str | None = None
        loop = asyncio.get_event_loop()
        thumb_bytes = await loop.run_in_executor(_executor, _extract_thumbnail, raw, filename)
        if thumb_bytes:
            try:
                thumb_filename = _stem(filename) + "_thumb.jpg"
                thumb_key = await r2.upload_file(
                    data=thumb_bytes,
                    folder="thumbnails",
                    filename=thumb_filename,
                    content_type="image/jpeg",
                )
                thumb_url = r2.get_public_url(thumb_key) or await r2.generate_presigned_url(thumb_key)
            except Exception as exc:
                logger.warning("thumbnail upload failed for %s: %s", filename, exc)

        mf = await self._media_repo.create(
            prompt_id=prompt_id,
            file_type=MediaFileType.VIDEO,
            r2_key=r2_key,
            url=url,
            thumbnail_url=thumb_url,
            size_bytes=len(raw),
            original_filename=filename,
            mime_type=mime,
        )

        return MediaResponse(
            id=mf.id,
            prompt_id=mf.prompt_id,
            file_type=mf.file_type,
            url=url,
            thumbnail_url=thumb_url,
            size_bytes=mf.size_bytes,
            original_filename=mf.original_filename,
            mime_type=mf.mime_type,
            created_at=mf.created_at,
        )


# ---------------------------------------------------------------------------
# Additional exception
# ---------------------------------------------------------------------------

class MediaNotFoundError(Exception):
    pass


# ---------------------------------------------------------------------------
# Sync helpers (run in thread pool)
# ---------------------------------------------------------------------------

def _resize_to_webp(raw: bytes) -> bytes:
    """
    Open image, resize so longest side ≤ IMAGE_MAX_DIM, save as WebP quality=85.
    Runs in a thread pool — do NOT use async here.
    """
    from PIL import Image  # lazy import keeps startup fast

    with Image.open(io.BytesIO(raw)) as img:
        # Normalise colour mode
        if img.mode in ("RGBA", "LA", "P"):
            img = img.convert("RGBA")
        else:
            img = img.convert("RGB")

        # Downscale if necessary (preserve aspect ratio)
        w, h = img.size
        if max(w, h) > IMAGE_MAX_DIM:
            if w >= h:
                new_w, new_h = IMAGE_MAX_DIM, round(h * IMAGE_MAX_DIM / w)
            else:
                new_w, new_h = round(w * IMAGE_MAX_DIM / h), IMAGE_MAX_DIM
            img = img.resize((new_w, new_h), Image.LANCZOS)

        buf = io.BytesIO()
        img.save(buf, format="WebP", quality=85, method=4)
        return buf.getvalue()


def _extract_thumbnail(video_bytes: bytes, filename: str) -> bytes | None:
    """
    Extract the first frame of a video as JPEG using ffmpeg.
    Returns None if ffmpeg is unavailable or fails — caller logs and continues.
    """
    ext = os.path.splitext(filename)[1] or ".mp4"
    vf_path: str | None = None
    tf_path: str | None = None
    try:
        with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as vf:
            vf.write(video_bytes)
            vf_path = vf.name

        with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as tf:
            tf_path = tf.name

        result = subprocess.run(
            [
                "ffmpeg", "-y",
                "-i", vf_path,
                "-ss", "00:00:01",
                "-vframes", "1",
                "-q:v", "2",
                tf_path,
            ],
            capture_output=True,
            timeout=30,
        )
        if result.returncode != 0:
            logger.warning(
                "ffmpeg thumbnail failed (returncode=%d): %s",
                result.returncode,
                result.stderr[:200],
            )
            return None

        with open(tf_path, "rb") as f:
            data = f.read()
        return data if data else None

    except FileNotFoundError:
        logger.info("ffmpeg not found — skipping video thumbnail")
        return None
    except Exception as exc:  # noqa: BLE001
        logger.warning("thumbnail extraction error: %s", exc)
        return None
    finally:
        for path in (vf_path, tf_path):
            if path:
                try:
                    os.unlink(path)
                except OSError:
                    pass


def _stem(filename: str) -> str:
    """Return filename without extension."""
    return os.path.splitext(os.path.basename(filename))[0] or "file"
