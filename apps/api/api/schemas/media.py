"""
Pydantic v2 schemas for media file resources (T-11).
"""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from api.models.media_file import MediaFileType


class MediaResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    prompt_id: int
    file_type: MediaFileType
    url: str = Field(description="Pre-signed or public URL for the media object")
    thumbnail_url: Optional[str] = None
    size_bytes: int
    original_filename: Optional[str] = None
    mime_type: Optional[str] = None
    created_at: datetime
