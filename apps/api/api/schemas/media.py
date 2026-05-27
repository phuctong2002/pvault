"""
Pydantic v2 schemas for media file resources.
Full upload implementation in T-11.
"""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class MediaFileType(str, Enum):
    IMAGE = "image"
    VIDEO = "video"
    THUMBNAIL = "thumbnail"


class MediaResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    prompt_id: int
    file_type: MediaFileType
    url: str = Field(description="Pre-signed URL valid for 1 hour")
    thumbnail_url: Optional[str] = None
    size_bytes: int
    created_at: datetime
