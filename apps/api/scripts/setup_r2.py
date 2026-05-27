"""
R2 bucket setup script — run once to configure the bucket.

What this does:
  1. Verifies credentials can connect to R2
  2. Creates the bucket if it doesn't exist
  3. Applies CORS configuration (allows frontend origin to read media)
  4. Verifies folder structure by uploading + deleting a test file in each folder
  5. Prints a summary

Run:
    python -m scripts.setup_r2

Prerequisites:
  - R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY set in .env
  - R2_BUCKET_NAME set (default: promptvault-media)
  - API token must have: Workers R2 Storage → Edit (object:read + object:write)
"""
from __future__ import annotations

import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

from api.core.config import settings
from api.core.r2_client import FOLDER_MIME_ALLOWLIST, r2

# ---------------------------------------------------------------------------
# CORS policy — allow the frontend origin to fetch media directly
# ---------------------------------------------------------------------------
CORS_CONFIGURATION = {
    "CORSRules": [
        {
            "AllowedOrigins": [
                "http://localhost:3000",          # local dev
                "https://promptvault.io",         # production — update to your domain
                "https://www.promptvault.io",
            ],
            "AllowedMethods": ["GET", "HEAD"],
            "AllowedHeaders": ["*"],
            "ExposeHeaders": ["ETag", "Content-Length", "Content-Type"],
            "MaxAgeSeconds": 86400,               # 24h browser cache for preflight
        }
    ]
}


def _make_boto_client():
    return boto3.client(
        "s3",
        endpoint_url=f"https://{settings.R2_ACCOUNT_ID}.r2.cloudflarestorage.com",
        aws_access_key_id=settings.R2_ACCESS_KEY_ID,
        aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
        region_name="auto",
        config=Config(signature_version="s3v4"),
    )


def _check_credentials(client) -> bool:
    print("  Checking R2 credentials...")
    try:
        client.list_buckets()
        print("  ✓ Credentials valid")
        return True
    except ClientError as exc:
        print(f"  ✗ Credential check failed: {exc}")
        return False


def _ensure_bucket(client, bucket: str) -> None:
    print(f"  Checking bucket '{bucket}'...")
    try:
        client.head_bucket(Bucket=bucket)
        print(f"  ✓ Bucket '{bucket}' already exists")
    except ClientError as exc:
        code = exc.response["Error"]["Code"]
        if code in ("404", "NoSuchBucket"):
            print(f"  Creating bucket '{bucket}'...")
            client.create_bucket(Bucket=bucket)
            print(f"  ✓ Bucket '{bucket}' created")
        else:
            raise


def _apply_cors(client, bucket: str) -> None:
    print("  Applying CORS configuration...")
    try:
        client.put_bucket_cors(
            Bucket=bucket,
            CORSConfiguration=CORS_CONFIGURATION,
        )
        print("  ✓ CORS applied")
        print(f"    Allowed origins: {CORS_CONFIGURATION['CORSRules'][0]['AllowedOrigins']}")
    except ClientError as exc:
        print(f"  ✗ CORS apply failed: {exc}")
        raise


async def _verify_folders() -> None:
    print("  Verifying folder structure (upload + presign + delete test)...")
    folders = list(FOLDER_MIME_ALLOWLIST.keys())
    for folder in folders:
        # Pick a valid MIME for this folder
        mime = next(iter(FOLDER_MIME_ALLOWLIST[folder]))
        ext = {
            "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
            "image/svg+xml": "svg", "video/mp4": "mp4", "video/webm": "webm",
        }.get(mime, "bin")

        test_data = b"promptvault-setup-test"
        filename = f"_setup_test.{ext}"

        try:
            key = await r2.upload_file(
                data=test_data,
                folder=folder,
                filename=filename,
                content_type=mime,
            )
            await r2.generate_presigned_url(key, ttl=60)
            await r2.delete_file(key)
            print(f"  ✓ {folder}/  — upload OK, presigned URL generated, deleted")
        except Exception as exc:
            print(f"  ✗ {folder}/  — FAILED: {exc}")
            raise


async def main() -> None:
    print("\n── PromptVault R2 Setup ──────────────────────────────────────")

    # Guard: require credentials
    if not settings.R2_ACCOUNT_ID:
        print("\n  ERROR: R2 credentials not set in .env")
        print("  Required: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY")
        sys.exit(1)

    client = _make_boto_client()

    print("\n[1/4] Credentials")
    if not _check_credentials(client):
        sys.exit(1)

    print(f"\n[2/4] Bucket — {settings.R2_BUCKET_NAME}")
    _ensure_bucket(client, settings.R2_BUCKET_NAME)

    print("\n[3/4] CORS")
    _apply_cors(client, settings.R2_BUCKET_NAME)

    print("\n[4/4] Folder verification")
    await _verify_folders()

    print("\n── Setup complete ────────────────────────────────────────────")
    print(f"  Bucket:  {settings.R2_BUCKET_NAME}")
    print(f"  Account: {settings.R2_ACCOUNT_ID}")
    print(f"  Folders: {', '.join(FOLDER_MIME_ALLOWLIST.keys())}")
    if settings.R2_PUBLIC_DOMAIN:
        print(f"  CDN:     {settings.R2_PUBLIC_DOMAIN}")
    else:
        print("  CDN:     not configured (all URLs will be pre-signed)")
    print()


if __name__ == "__main__":
    asyncio.run(main())
