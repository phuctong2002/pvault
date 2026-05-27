"""
MediaRepository — DB queries for the media_files table (T-11).
"""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from api.models.media_file import MediaFile, MediaFileType


class MediaRepository:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db

    async def get_by_id(self, media_id: int) -> MediaFile | None:
        stmt = select(MediaFile).where(MediaFile.id == media_id)
        return (await self._db.execute(stmt)).scalar_one_or_none()

    async def create(
        self,
        *,
        prompt_id: int,
        file_type: MediaFileType,
        r2_key: str,
        url: str | None,
        thumbnail_url: str | None,
        size_bytes: int,
        original_filename: str | None,
        mime_type: str | None,
    ) -> MediaFile:
        mf = MediaFile(
            prompt_id=prompt_id,
            file_type=file_type,
            r2_key=r2_key,
            url=url,
            thumbnail_url=thumbnail_url,
            size_bytes=size_bytes,
            original_filename=original_filename,
            mime_type=mime_type,
        )
        self._db.add(mf)
        await self._db.flush()
        await self._db.refresh(mf)
        return mf
