"""
MediaFile ORM model.

Stores metadata for images and videos uploaded to Cloudflare R2.
Actual file content lives in R2; this table holds the R2 object key and
pre-signed URL generation metadata.
"""
from __future__ import annotations

import enum
from datetime import datetime

from sqlalchemy import BigInteger, DateTime, Enum, ForeignKey, Index, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from api.core.database import Base


class MediaFileType(str, enum.Enum):
    IMAGE = "image"
    VIDEO = "video"
    THUMBNAIL = "thumbnail"
    LOGO = "logo"
    POSTER = "poster"


class MediaFile(Base):
    __tablename__ = "media_files"
    __table_args__ = (
        Index("ix_media_files_prompt_id", "prompt_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    prompt_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("prompts.id", ondelete="CASCADE"), nullable=False
    )
    file_type: Mapped[MediaFileType] = mapped_column(
        Enum(MediaFileType, name="media_file_type", create_type=True,
             values_callable=lambda x: [e.value for e in x]),
        nullable=False,
    )
    # R2 object key, e.g. "images/abc123.webp"
    # The actual URL is generated on-demand as a pre-signed URL (SR-09).
    r2_key: Mapped[str] = mapped_column(String(512), nullable=False)
    # Cached public/CDN URL (optional — used when R2 bucket has a public domain)
    url: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    thumbnail_url: Mapped[str | None] = mapped_column(String(2048), nullable=True)
    # File size in bytes (used for validation and display)
    size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False, default=0)
    # Original filename as uploaded by admin
    original_filename: Mapped[str | None] = mapped_column(String(255), nullable=True)
    # MIME type, e.g. "image/webp", "video/mp4"
    mime_type: Mapped[str | None] = mapped_column(String(100), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # Relationship
    prompt: Mapped[Prompt] = relationship(  # noqa: F821
        "Prompt", back_populates="media_files"
    )

    def __repr__(self) -> str:
        return f"<MediaFile id={self.id} type={self.file_type} prompt_id={self.prompt_id}>"
