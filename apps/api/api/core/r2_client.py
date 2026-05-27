"""
Cloudflare R2 client — S3-compatible object storage.

Folder structure inside the bucket:
    images/       — prompt sample images (JPG, PNG, WebP)
    videos/       — prompt sample videos (MP4, WebM)
    thumbnails/   — auto-generated video thumbnails + image previews
    logos/        — logo sample images
    posters/      — poster sample images

Public access is DISABLED on the bucket.
All URLs are pre-signed with a 1-hour TTL (SR-09).

Usage:
    from api.core.r2_client import r2

    key = await r2.upload_file(data=file_bytes, folder="images", filename="abc.jpg",
                               content_type="image/jpeg")
    url = await r2.generate_presigned_url(key, ttl=3600)
    await r2.delete_file(key)
"""
from __future__ import annotations

import asyncio
import logging
import uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import PurePosixPath
from typing import BinaryIO

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

from api.core.config import settings

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Folder → allowed MIME types mapping
# ---------------------------------------------------------------------------
FOLDER_MIME_ALLOWLIST: dict[str, set[str]] = {
    "images":     {"image/jpeg", "image/png", "image/webp"},
    "logos":      {"image/jpeg", "image/png", "image/webp", "image/svg+xml"},
    "posters":    {"image/jpeg", "image/png", "image/webp"},
    "videos":     {"video/mp4", "video/webm"},
    "thumbnails": {"image/jpeg", "image/png", "image/webp"},
}

# Max sizes per folder (bytes)
FOLDER_MAX_BYTES: dict[str, int] = {
    "images":     10 * 1024 * 1024,    # 10 MB
    "logos":      10 * 1024 * 1024,    # 10 MB
    "posters":    10 * 1024 * 1024,    # 10 MB
    "videos":     500 * 1024 * 1024,   # 500 MB
    "thumbnails": 5 * 1024 * 1024,     # 5 MB
}


class R2Error(Exception):
    """Raised for R2 operation failures."""
    def __init__(self, message: str, status_code: int = 500) -> None:
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class R2Client:
    """
    Thin async wrapper around boto3 S3 client pointed at Cloudflare R2.

    boto3 is synchronous — all blocking calls are offloaded to a
    ThreadPoolExecutor so they don't block the asyncio event loop.
    """

    def __init__(self) -> None:
        self._client = None
        self._executor = ThreadPoolExecutor(max_workers=4, thread_name_prefix="r2")

    def _get_client(self):
        """Lazy-init boto3 S3 client (thread-safe singleton)."""
        if self._client is None:
            if not settings.R2_ACCOUNT_ID:
                raise R2Error(
                    "R2 credentials not configured. Set R2_ACCOUNT_ID, "
                    "R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY in .env",
                    status_code=503,
                )
            self._client = boto3.client(
                "s3",
                endpoint_url=f"https://{settings.R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
                aws_access_key_id=settings.R2_ACCESS_KEY_ID,
                aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
                region_name="auto",
                config=Config(
                    signature_version="s3v4",
                    retries={"max_attempts": 3, "mode": "adaptive"},
                ),
            )
        return self._client

    async def _run(self, func, *args, **kwargs):
        """Run a blocking boto3 call in the thread pool."""
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(
            self._executor, lambda: func(*args, **kwargs)
        )

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def build_key(self, folder: str, filename: str) -> str:
        """
        Build a deterministic object key.
        Generates a UUID prefix to avoid collisions and hotspot sharding.

        Example: images/a3f2c1d0-4b5e-4f6a-8c9d-1e2f3a4b5c6d_hero.jpg
        """
        safe_name = PurePosixPath(filename).name  # strip any path traversal
        uid = uuid.uuid4().hex[:8]
        return f"{folder}/{uid}_{safe_name}"

    async def upload_file(
        self,
        data: bytes | BinaryIO,
        folder: str,
        filename: str,
        content_type: str,
    ) -> str:
        """
        Upload *data* to R2 under *folder/filename*.

        Args:
            data:         Raw bytes or file-like object.
            folder:       One of: images, videos, thumbnails, logos, posters.
            filename:     Original filename (used for extension only).
            content_type: MIME type string (e.g. "image/jpeg").

        Returns:
            The object key (e.g. "images/a3f2c1d0_hero.jpg").

        Raises:
            R2Error on validation failure or upload error.
        """
        # Validate folder
        if folder not in FOLDER_MIME_ALLOWLIST:
            raise R2Error(f"Unknown folder '{folder}'. Must be one of: {list(FOLDER_MIME_ALLOWLIST)}", 400)

        # Validate MIME type
        allowed_mimes = FOLDER_MIME_ALLOWLIST[folder]
        if content_type not in allowed_mimes:
            raise R2Error(
                f"MIME type '{content_type}' not allowed in folder '{folder}'. "
                f"Allowed: {sorted(allowed_mimes)}",
                status_code=415,
            )

        # Validate size
        raw: bytes = data if isinstance(data, bytes) else data.read()
        max_bytes = FOLDER_MAX_BYTES[folder]
        if len(raw) > max_bytes:
            raise R2Error(
                f"File size {len(raw):,} bytes exceeds limit of {max_bytes:,} bytes for folder '{folder}'.",
                status_code=413,
            )

        key = self.build_key(folder, filename)

        try:
            client = self._get_client()
            await self._run(
                client.put_object,
                Bucket=settings.R2_BUCKET_NAME,
                Key=key,
                Body=raw,
                ContentType=content_type,
                # Metadata for audit / debugging
                Metadata={
                    "original-filename": filename,
                    "folder": folder,
                },
            )
            logger.info("R2 upload OK: key=%s size=%d", key, len(raw))
            return key

        except ClientError as exc:
            code = exc.response["Error"]["Code"]
            logger.error("R2 upload failed: key=%s error=%s", key, code)
            raise R2Error(f"Upload failed: {code}", status_code=502) from exc

    async def delete_file(self, key: str) -> None:
        """
        Delete an object from R2 by its key.
        Silently succeeds if the object does not exist (idempotent).

        Raises:
            R2Error on unexpected S3 errors.
        """
        try:
            client = self._get_client()
            await self._run(
                client.delete_object,
                Bucket=settings.R2_BUCKET_NAME,
                Key=key,
            )
            logger.info("R2 delete OK: key=%s", key)
        except ClientError as exc:
            code = exc.response["Error"]["Code"]
            # NoSuchKey is fine — object already gone
            if code == "NoSuchKey":
                return
            logger.error("R2 delete failed: key=%s error=%s", key, code)
            raise R2Error(f"Delete failed: {code}", status_code=502) from exc

    async def delete_files(self, keys: list[str]) -> None:
        """
        Batch-delete up to 1000 objects in a single R2 request.
        Silently skips keys that don't exist.
        """
        if not keys:
            return
        # R2 / S3 delete_objects accepts max 1000 per call
        for chunk_start in range(0, len(keys), 1000):
            chunk = keys[chunk_start : chunk_start + 1000]
            objects = [{"Key": k} for k in chunk]
            try:
                client = self._get_client()
                await self._run(
                    client.delete_objects,
                    Bucket=settings.R2_BUCKET_NAME,
                    Delete={"Objects": objects, "Quiet": True},
                )
                logger.info("R2 batch delete OK: %d keys", len(chunk))
            except ClientError as exc:
                code = exc.response["Error"]["Code"]
                logger.error("R2 batch delete failed: error=%s", code)
                raise R2Error(f"Batch delete failed: {code}", status_code=502) from exc

    async def generate_presigned_url(self, key: str, ttl: int = 3600) -> str:
        """
        Generate a pre-signed GET URL for *key* valid for *ttl* seconds.

        Args:
            key: Object key returned by upload_file().
            ttl: URL lifetime in seconds (default 3600 = 1 hour, max 604800 = 7 days).

        Returns:
            HTTPS pre-signed URL string.

        Raises:
            R2Error if the key is empty or signing fails.
        """
        if not key:
            raise R2Error("Object key must not be empty.", status_code=400)

        ttl = min(max(ttl, 1), 604_800)  # clamp to [1s, 7 days]

        try:
            client = self._get_client()
            url: str = await self._run(
                client.generate_presigned_url,
                "get_object",
                Params={"Bucket": settings.R2_BUCKET_NAME, "Key": key},
                ExpiresIn=ttl,
            )
            return url
        except ClientError as exc:
            code = exc.response["Error"]["Code"]
            logger.error("R2 presign failed: key=%s error=%s", key, code)
            raise R2Error(f"Presign failed: {code}", status_code=502) from exc

    async def object_exists(self, key: str) -> bool:
        """Return True if the object exists in R2 (uses head_object)."""
        try:
            client = self._get_client()
            await self._run(
                client.head_object,
                Bucket=settings.R2_BUCKET_NAME,
                Key=key,
            )
            return True
        except ClientError as exc:
            if exc.response["Error"]["Code"] in ("404", "NoSuchKey"):
                return False
            raise R2Error(f"head_object failed: {exc}", status_code=502) from exc

    def get_public_url(self, key: str) -> str | None:
        """
        Return the public CDN URL for *key* if R2_PUBLIC_DOMAIN is configured,
        otherwise return None (caller should use presigned URL instead).
        """
        if not settings.R2_PUBLIC_DOMAIN:
            return None
        domain = settings.R2_PUBLIC_DOMAIN.rstrip("/")
        return f"{domain}/{key}"


# ---------------------------------------------------------------------------
# Module-level singleton — import this everywhere
# ---------------------------------------------------------------------------
r2 = R2Client()
