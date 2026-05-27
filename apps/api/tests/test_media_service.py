"""
Unit tests for T-11 — MediaService.

All R2, python-magic, Pillow, and ffmpeg interactions are patched out.
"""
from __future__ import annotations

from datetime import datetime
from io import BytesIO
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from api.models.media_file import MediaFileType
from api.services.media_service import (
    IMAGE_MAX_BYTES,
    VIDEO_MAX_BYTES,
    MediaFileTooLargeError,
    MediaNotFoundError,
    MediaService,
    MediaUnsupportedTypeError,
)

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_upload(content: bytes = b"fake", filename: str = "test.jpg") -> MagicMock:
    """Fake UploadFile."""
    f = MagicMock()
    f.filename = filename
    f.read = AsyncMock(return_value=content)
    return f


def _make_media_file(
    media_id: int = 1,
    file_type: MediaFileType = MediaFileType.IMAGE,
    r2_key: str = "images/abc.webp",
    url: str = "https://cdn.example.com/images/abc.webp",
    size_bytes: int = 1024,
) -> MagicMock:
    mf = MagicMock()
    mf.id = media_id
    mf.prompt_id = 1
    mf.file_type = file_type
    mf.r2_key = r2_key
    mf.url = url
    mf.thumbnail_url = None
    mf.size_bytes = size_bytes
    mf.original_filename = "test.jpg"
    mf.mime_type = "image/webp"
    mf.created_at = datetime(2026, 1, 1, 12, 0, 0)
    return mf


def _make_service(repo: AsyncMock | None = None) -> MediaService:
    svc = MediaService.__new__(MediaService)
    svc._media_repo = repo or AsyncMock()
    return svc


# ---------------------------------------------------------------------------
# upload — image path
# ---------------------------------------------------------------------------

FAKE_WEBP = b"RIFF" + b"\x00" * 20  # minimal fake WebP bytes


class TestUploadImage:
    @pytest.mark.asyncio
    async def test_uploads_image_and_returns_response(self):
        repo = AsyncMock()
        mf = _make_media_file()
        repo.create.return_value = mf
        service = _make_service(repo)

        upload = _make_upload(b"A" * 100, "photo.png")

        with (
            patch("api.services.media_service.magic.from_buffer", return_value="image/jpeg"),
            patch("api.services.media_service._resize_to_webp", return_value=FAKE_WEBP),
            patch("api.services.media_service.r2") as mock_r2,
        ):
            mock_r2.upload_file = AsyncMock(return_value="images/abc_photo.webp")
            mock_r2.get_public_url.return_value = "https://cdn.example.com/images/abc_photo.webp"

            result = await service.upload(file=upload, prompt_id=1)

        assert result.id == 1
        assert result.file_type == MediaFileType.IMAGE
        assert result.url == "https://cdn.example.com/images/abc_photo.webp"
        repo.create.assert_awaited_once()

    @pytest.mark.asyncio
    async def test_image_too_large_raises_error(self):
        service = _make_service()
        upload = _make_upload(b"A" * (IMAGE_MAX_BYTES + 1), "big.jpg")

        with patch("api.services.media_service.magic.from_buffer", return_value="image/jpeg"):
            with pytest.raises(MediaFileTooLargeError) as exc_info:
                await service.upload(file=upload, prompt_id=1)

        assert exc_info.value.size_bytes > IMAGE_MAX_BYTES

    @pytest.mark.asyncio
    async def test_unsupported_mime_raises_error(self):
        service = _make_service()
        upload = _make_upload(b"GIFXXX", "anim.gif")

        with patch("api.services.media_service.magic.from_buffer", return_value="image/gif"):
            with pytest.raises(MediaUnsupportedTypeError) as exc_info:
                await service.upload(file=upload, prompt_id=1)

        assert exc_info.value.mime_type == "image/gif"

    @pytest.mark.asyncio
    async def test_uses_presigned_url_when_no_public_domain(self):
        """When r2.get_public_url returns None, fall back to presigned URL."""
        repo = AsyncMock()
        mf = _make_media_file(url="https://presigned.example.com/abc")
        repo.create.return_value = mf
        service = _make_service(repo)

        upload = _make_upload(b"A" * 100, "photo.jpg")

        with (
            patch("api.services.media_service.magic.from_buffer", return_value="image/jpeg"),
            patch("api.services.media_service._resize_to_webp", return_value=FAKE_WEBP),
            patch("api.services.media_service.r2") as mock_r2,
        ):
            mock_r2.upload_file = AsyncMock(return_value="images/abc.webp")
            mock_r2.get_public_url.return_value = None  # no public domain
            mock_r2.generate_presigned_url = AsyncMock(return_value="https://presigned.example.com/abc")

            result = await service.upload(file=upload, prompt_id=1)

        assert "presigned" in result.url


# ---------------------------------------------------------------------------
# upload — video path
# ---------------------------------------------------------------------------

class TestUploadVideo:
    @pytest.mark.asyncio
    async def test_uploads_video_and_returns_response(self):
        repo = AsyncMock()
        mf = _make_media_file(file_type=MediaFileType.VIDEO, r2_key="videos/v.mp4")
        mf.mime_type = "video/mp4"
        repo.create.return_value = mf
        service = _make_service(repo)

        upload = _make_upload(b"B" * 1024, "clip.mp4")

        with (
            patch("api.services.media_service.magic.from_buffer", return_value="video/mp4"),
            patch("api.services.media_service._extract_thumbnail", return_value=None),
            patch("api.services.media_service.r2") as mock_r2,
        ):
            mock_r2.upload_file = AsyncMock(return_value="videos/v.mp4")
            mock_r2.get_public_url.return_value = "https://cdn.example.com/videos/v.mp4"

            result = await service.upload(file=upload, prompt_id=1)

        assert result.file_type == MediaFileType.VIDEO
        repo.create.assert_awaited_once()

    @pytest.mark.asyncio
    async def test_video_with_thumbnail(self):
        repo = AsyncMock()
        mf = _make_media_file(file_type=MediaFileType.VIDEO)
        mf.thumbnail_url = "https://cdn.example.com/thumbnails/t.jpg"
        repo.create.return_value = mf
        service = _make_service(repo)

        upload = _make_upload(b"B" * 1024, "clip.mp4")
        fake_thumb = b"JPEGdata"

        with (
            patch("api.services.media_service.magic.from_buffer", return_value="video/mp4"),
            patch("api.services.media_service._extract_thumbnail", return_value=fake_thumb),
            patch("api.services.media_service.r2") as mock_r2,
        ):
            mock_r2.upload_file = AsyncMock(return_value="videos/v.mp4")
            mock_r2.get_public_url.return_value = "https://cdn.example.com/videos/v.mp4"

            result = await service.upload(file=upload, prompt_id=1)

        # Two R2 uploads: video + thumbnail
        assert mock_r2.upload_file.await_count == 2
        assert result.thumbnail_url is not None

    @pytest.mark.asyncio
    async def test_video_too_large_raises_error(self):
        service = _make_service()
        upload = _make_upload(b"B" * (VIDEO_MAX_BYTES + 1), "huge.mp4")

        with patch("api.services.media_service.magic.from_buffer", return_value="video/mp4"):
            with pytest.raises(MediaFileTooLargeError):
                await service.upload(file=upload, prompt_id=1)

    @pytest.mark.asyncio
    async def test_thumbnail_failure_does_not_abort_upload(self):
        """If ffmpeg fails, video upload still succeeds without a thumbnail."""
        repo = AsyncMock()
        mf = _make_media_file(file_type=MediaFileType.VIDEO)
        mf.thumbnail_url = None
        repo.create.return_value = mf
        service = _make_service(repo)

        upload = _make_upload(b"B" * 512, "clip.mp4")

        with (
            patch("api.services.media_service.magic.from_buffer", return_value="video/mp4"),
            patch("api.services.media_service._extract_thumbnail", return_value=None),
            patch("api.services.media_service.r2") as mock_r2,
        ):
            mock_r2.upload_file = AsyncMock(return_value="videos/v.mp4")
            mock_r2.get_public_url.return_value = "https://cdn.example.com/v.mp4"

            result = await service.upload(file=upload, prompt_id=1)

        assert result.thumbnail_url is None
        # Only one upload call (video — no thumbnail)
        mock_r2.upload_file.assert_awaited_once()


# ---------------------------------------------------------------------------
# get_presigned_url
# ---------------------------------------------------------------------------

class TestGetPresignedUrl:
    @pytest.mark.asyncio
    async def test_returns_url_for_existing_media(self):
        repo = AsyncMock()
        repo.get_by_id.return_value = _make_media_file()
        service = _make_service(repo)

        with patch("api.services.media_service.r2") as mock_r2:
            mock_r2.generate_presigned_url = AsyncMock(return_value="https://presigned.example.com/x")
            url = await service.get_presigned_url(1)

        assert url == "https://presigned.example.com/x"

    @pytest.mark.asyncio
    async def test_raises_not_found_for_missing_media(self):
        repo = AsyncMock()
        repo.get_by_id.return_value = None
        service = _make_service(repo)

        with pytest.raises(MediaNotFoundError):
            await service.get_presigned_url(999)


# ---------------------------------------------------------------------------
# _resize_to_webp (synchronous helper — tested directly)
# ---------------------------------------------------------------------------

class TestResizeToWebp:
    def test_small_image_unchanged_dimensions(self):
        from PIL import Image

        from api.services.media_service import _resize_to_webp

        img = Image.new("RGB", (100, 100), color=(255, 0, 0))
        buf = BytesIO()
        img.save(buf, format="PNG")
        result = _resize_to_webp(buf.getvalue())

        out = Image.open(BytesIO(result))
        assert out.format == "WEBP"
        assert out.size == (100, 100)

    def test_large_image_downscaled(self):
        from PIL import Image

        from api.services.media_service import IMAGE_MAX_DIM, _resize_to_webp

        img = Image.new("RGB", (3000, 2000), color=(0, 255, 0))
        buf = BytesIO()
        img.save(buf, format="PNG")
        result = _resize_to_webp(buf.getvalue())

        out = Image.open(BytesIO(result))
        assert max(out.size) == IMAGE_MAX_DIM

    def test_rgba_image_converts(self):
        from PIL import Image

        from api.services.media_service import _resize_to_webp

        img = Image.new("RGBA", (200, 200), color=(0, 0, 255, 128))
        buf = BytesIO()
        img.save(buf, format="PNG")
        result = _resize_to_webp(buf.getvalue())

        out = Image.open(BytesIO(result))
        assert out.format == "WEBP"
