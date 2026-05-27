"""
Unit tests for R2Client — all boto3 calls are mocked.
No real Cloudflare credentials needed.
"""
from __future__ import annotations

from unittest.mock import MagicMock, patch

import pytest
from botocore.exceptions import ClientError

from api.core.r2_client import (
    FOLDER_MAX_BYTES,
    FOLDER_MIME_ALLOWLIST,
    R2Client,
    R2Error,
)

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _make_client_error(code: str) -> ClientError:
    return ClientError({"Error": {"Code": code, "Message": code}}, "operation")


def _make_r2(account_id: str = "test-account") -> R2Client:
    """Return an R2Client with a mocked boto3 client."""
    r2 = R2Client()
    mock_boto = MagicMock()
    r2._client = mock_boto
    # Patch settings so credentials check passes
    with patch("api.core.r2_client.settings") as mock_settings:
        mock_settings.R2_ACCOUNT_ID = account_id
        mock_settings.R2_ACCESS_KEY_ID = "key"
        mock_settings.R2_SECRET_ACCESS_KEY = "secret"
        mock_settings.R2_BUCKET_NAME = "promptvault-media"
        mock_settings.R2_PUBLIC_DOMAIN = ""
    return r2, mock_boto


# ---------------------------------------------------------------------------
# build_key
# ---------------------------------------------------------------------------

class TestBuildKey:
    def test_key_starts_with_folder(self):
        r2 = R2Client()
        key = r2.build_key("images", "photo.jpg")
        assert key.startswith("images/")

    def test_key_contains_filename(self):
        r2 = R2Client()
        key = r2.build_key("videos", "clip.mp4")
        assert key.endswith("_clip.mp4")

    def test_key_strips_path_traversal(self):
        r2 = R2Client()
        key = r2.build_key("images", "../../etc/passwd.jpg")
        assert ".." not in key
        assert key.startswith("images/")

    def test_keys_are_unique(self):
        r2 = R2Client()
        keys = {r2.build_key("images", "same.jpg") for _ in range(20)}
        assert len(keys) == 20  # all unique due to UUID prefix


# ---------------------------------------------------------------------------
# upload_file — validation
# ---------------------------------------------------------------------------

class TestUploadFileValidation:
    @pytest.mark.asyncio
    async def test_rejects_unknown_folder(self):
        r2 = R2Client()
        with pytest.raises(R2Error) as exc:
            await r2.upload_file(b"data", "unknown_folder", "f.jpg", "image/jpeg")
        assert exc.value.status_code == 400

    @pytest.mark.asyncio
    async def test_rejects_wrong_mime_for_folder(self):
        r2 = R2Client()
        with pytest.raises(R2Error) as exc:
            # video MIME in images folder
            await r2.upload_file(b"data", "images", "f.mp4", "video/mp4")
        assert exc.value.status_code == 415

    @pytest.mark.asyncio
    async def test_rejects_oversized_image(self):
        r2 = R2Client()
        big = b"x" * (FOLDER_MAX_BYTES["images"] + 1)
        with pytest.raises(R2Error) as exc:
            await r2.upload_file(big, "images", "big.jpg", "image/jpeg")
        assert exc.value.status_code == 413

    @pytest.mark.asyncio
    async def test_rejects_oversized_video(self):
        r2 = R2Client()
        big = b"x" * (FOLDER_MAX_BYTES["videos"] + 1)
        with pytest.raises(R2Error) as exc:
            await r2.upload_file(big, "videos", "big.mp4", "video/mp4")
        assert exc.value.status_code == 413

    @pytest.mark.asyncio
    async def test_accepts_svg_in_logos(self):
        """SVG is allowed in logos/ but not in images/."""
        r2, mock_boto = _make_r2()
        mock_boto.put_object = MagicMock(return_value={})

        with patch("api.core.r2_client.settings") as ms:
            ms.R2_ACCOUNT_ID = "acc"
            ms.R2_ACCESS_KEY_ID = "k"
            ms.R2_SECRET_ACCESS_KEY = "s"
            ms.R2_BUCKET_NAME = "bucket"
            ms.R2_PUBLIC_DOMAIN = ""
            r2._client = mock_boto

            key = await r2.upload_file(b"<svg/>", "logos", "logo.svg", "image/svg+xml")

        assert key.startswith("logos/")

    @pytest.mark.asyncio
    async def test_rejects_svg_in_images(self):
        r2 = R2Client()
        with pytest.raises(R2Error) as exc:
            await r2.upload_file(b"<svg/>", "images", "logo.svg", "image/svg+xml")
        assert exc.value.status_code == 415


# ---------------------------------------------------------------------------
# upload_file — happy path
# ---------------------------------------------------------------------------

class TestUploadFileSuccess:
    @pytest.mark.asyncio
    async def test_returns_key_on_success(self):
        r2, mock_boto = _make_r2()
        mock_boto.put_object = MagicMock(return_value={})

        with patch("api.core.r2_client.settings") as ms:
            ms.R2_ACCOUNT_ID = "acc"
            ms.R2_ACCESS_KEY_ID = "k"
            ms.R2_SECRET_ACCESS_KEY = "s"
            ms.R2_BUCKET_NAME = "bucket"
            ms.R2_PUBLIC_DOMAIN = ""
            r2._client = mock_boto

            key = await r2.upload_file(b"fake-image-data", "images", "hero.jpg", "image/jpeg")

        assert key.startswith("images/")
        assert key.endswith("_hero.jpg")
        mock_boto.put_object.assert_called_once()

    @pytest.mark.asyncio
    async def test_upload_passes_content_type(self):
        r2, mock_boto = _make_r2()
        mock_boto.put_object = MagicMock(return_value={})

        with patch("api.core.r2_client.settings") as ms:
            ms.R2_ACCOUNT_ID = "acc"
            ms.R2_ACCESS_KEY_ID = "k"
            ms.R2_SECRET_ACCESS_KEY = "s"
            ms.R2_BUCKET_NAME = "bucket"
            ms.R2_PUBLIC_DOMAIN = ""
            r2._client = mock_boto

            await r2.upload_file(b"data", "videos", "clip.mp4", "video/mp4")

        call_kwargs = mock_boto.put_object.call_args.kwargs
        assert call_kwargs["ContentType"] == "video/mp4"

    @pytest.mark.asyncio
    async def test_upload_raises_r2error_on_client_error(self):
        r2, mock_boto = _make_r2()
        mock_boto.put_object = MagicMock(side_effect=_make_client_error("AccessDenied"))

        with patch("api.core.r2_client.settings") as ms:
            ms.R2_ACCOUNT_ID = "acc"
            ms.R2_ACCESS_KEY_ID = "k"
            ms.R2_SECRET_ACCESS_KEY = "s"
            ms.R2_BUCKET_NAME = "bucket"
            ms.R2_PUBLIC_DOMAIN = ""
            r2._client = mock_boto

            with pytest.raises(R2Error) as exc:
                await r2.upload_file(b"data", "images", "f.jpg", "image/jpeg")

        assert exc.value.status_code == 502


# ---------------------------------------------------------------------------
# delete_file
# ---------------------------------------------------------------------------

class TestDeleteFile:
    @pytest.mark.asyncio
    async def test_delete_calls_delete_object(self):
        r2, mock_boto = _make_r2()
        mock_boto.delete_object = MagicMock(return_value={})

        with patch("api.core.r2_client.settings") as ms:
            ms.R2_ACCOUNT_ID = "acc"
            ms.R2_BUCKET_NAME = "bucket"
            r2._client = mock_boto

            await r2.delete_file("images/abc_hero.jpg")

        mock_boto.delete_object.assert_called_once_with(
            Bucket="bucket", Key="images/abc_hero.jpg"
        )

    @pytest.mark.asyncio
    async def test_delete_ignores_no_such_key(self):
        r2, mock_boto = _make_r2()
        mock_boto.delete_object = MagicMock(side_effect=_make_client_error("NoSuchKey"))

        with patch("api.core.r2_client.settings") as ms:
            ms.R2_ACCOUNT_ID = "acc"
            ms.R2_BUCKET_NAME = "bucket"
            r2._client = mock_boto

            # Should not raise
            await r2.delete_file("images/gone.jpg")

    @pytest.mark.asyncio
    async def test_delete_raises_on_other_errors(self):
        r2, mock_boto = _make_r2()
        mock_boto.delete_object = MagicMock(side_effect=_make_client_error("InternalError"))

        with patch("api.core.r2_client.settings") as ms:
            ms.R2_ACCOUNT_ID = "acc"
            ms.R2_BUCKET_NAME = "bucket"
            r2._client = mock_boto

            with pytest.raises(R2Error):
                await r2.delete_file("images/f.jpg")


# ---------------------------------------------------------------------------
# delete_files (batch)
# ---------------------------------------------------------------------------

class TestDeleteFiles:
    @pytest.mark.asyncio
    async def test_batch_delete_empty_list_is_noop(self):
        r2, mock_boto = _make_r2()
        mock_boto.delete_objects = MagicMock()

        with patch("api.core.r2_client.settings") as ms:
            ms.R2_ACCOUNT_ID = "acc"
            ms.R2_BUCKET_NAME = "bucket"
            r2._client = mock_boto

            await r2.delete_files([])

        mock_boto.delete_objects.assert_not_called()

    @pytest.mark.asyncio
    async def test_batch_delete_calls_delete_objects(self):
        r2, mock_boto = _make_r2()
        mock_boto.delete_objects = MagicMock(return_value={"Deleted": [], "Errors": []})

        keys = ["images/a.jpg", "images/b.jpg", "videos/c.mp4"]

        with patch("api.core.r2_client.settings") as ms:
            ms.R2_ACCOUNT_ID = "acc"
            ms.R2_BUCKET_NAME = "bucket"
            r2._client = mock_boto

            await r2.delete_files(keys)

        call_kwargs = mock_boto.delete_objects.call_args.kwargs
        assert len(call_kwargs["Delete"]["Objects"]) == 3


# ---------------------------------------------------------------------------
# generate_presigned_url
# ---------------------------------------------------------------------------

class TestGeneratePresignedUrl:
    @pytest.mark.asyncio
    async def test_returns_url_string(self):
        r2, mock_boto = _make_r2()
        mock_boto.generate_presigned_url = MagicMock(
            return_value="https://acc.r2.cloudflarestorage.com/bucket/images/abc.jpg?X-Amz-Signature=xxx"
        )

        with patch("api.core.r2_client.settings") as ms:
            ms.R2_ACCOUNT_ID = "acc"
            ms.R2_BUCKET_NAME = "bucket"
            ms.R2_PUBLIC_DOMAIN = ""
            r2._client = mock_boto

            url = await r2.generate_presigned_url("images/abc.jpg", ttl=3600)

        assert url.startswith("https://")
        call_kwargs = mock_boto.generate_presigned_url.call_args
        assert call_kwargs.kwargs["ExpiresIn"] == 3600

    @pytest.mark.asyncio
    async def test_rejects_empty_key(self):
        r2 = R2Client()
        with pytest.raises(R2Error) as exc:
            await r2.generate_presigned_url("", ttl=3600)
        assert exc.value.status_code == 400

    @pytest.mark.asyncio
    async def test_clamps_ttl_to_max(self):
        r2, mock_boto = _make_r2()
        mock_boto.generate_presigned_url = MagicMock(return_value="https://example.com/url")

        with patch("api.core.r2_client.settings") as ms:
            ms.R2_ACCOUNT_ID = "acc"
            ms.R2_BUCKET_NAME = "bucket"
            ms.R2_PUBLIC_DOMAIN = ""
            r2._client = mock_boto

            await r2.generate_presigned_url("images/f.jpg", ttl=9_999_999)

        call_kwargs = mock_boto.generate_presigned_url.call_args
        assert call_kwargs.kwargs["ExpiresIn"] == 604_800  # 7 days max


# ---------------------------------------------------------------------------
# get_public_url
# ---------------------------------------------------------------------------

class TestGetPublicUrl:
    def test_returns_none_when_no_domain(self):
        r2 = R2Client()
        with patch("api.core.r2_client.settings") as ms:
            ms.R2_PUBLIC_DOMAIN = ""
            result = r2.get_public_url("images/f.jpg")
        assert result is None

    def test_returns_full_url_when_domain_set(self):
        r2 = R2Client()
        with patch("api.core.r2_client.settings") as ms:
            ms.R2_PUBLIC_DOMAIN = "https://media.promptvault.io"
            result = r2.get_public_url("images/f.jpg")
        assert result == "https://media.promptvault.io/images/f.jpg"

    def test_strips_trailing_slash_from_domain(self):
        r2 = R2Client()
        with patch("api.core.r2_client.settings") as ms:
            ms.R2_PUBLIC_DOMAIN = "https://media.promptvault.io/"
            result = r2.get_public_url("images/f.jpg")
        assert result == "https://media.promptvault.io/images/f.jpg"


# ---------------------------------------------------------------------------
# FOLDER_MIME_ALLOWLIST coverage
# ---------------------------------------------------------------------------

class TestFolderAllowlist:
    def test_all_required_folders_exist(self):
        required = {"images", "videos", "thumbnails", "logos", "posters"}
        assert required == set(FOLDER_MIME_ALLOWLIST.keys())

    def test_images_does_not_allow_video(self):
        assert "video/mp4" not in FOLDER_MIME_ALLOWLIST["images"]

    def test_videos_does_not_allow_image(self):
        assert "image/jpeg" not in FOLDER_MIME_ALLOWLIST["videos"]

    def test_logos_allows_svg(self):
        assert "image/svg+xml" in FOLDER_MIME_ALLOWLIST["logos"]

    def test_images_does_not_allow_svg(self):
        assert "image/svg+xml" not in FOLDER_MIME_ALLOWLIST["images"]
