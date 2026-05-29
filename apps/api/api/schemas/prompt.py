"""
Pydantic v2 schemas for Prompt resources.
Full field definitions will be completed in T-10 (CRUD API).
"""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class OutputType(str, Enum):
    IMAGE = "image"
    VIDEO = "video"
    TEXT = "text"
    LOGO = "logo"
    POSTER = "poster"


class PromptStatus(str, Enum):
    DRAFT = "draft"
    PUBLISHED = "published"
    UNPUBLISHED = "unpublished"


# ---------------------------------------------------------------------------
# Base — shared fields
# ---------------------------------------------------------------------------
class PromptBase(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    title: str = Field(..., min_length=1, max_length=255)
    content: str = Field(..., min_length=1, description="Main prompt text")
    output_type: OutputType
    model_suggestion: Optional[str] = Field(None, max_length=100)
    use_case: Optional[str] = Field(None, max_length=2000)

    # Output-type-specific optional fields
    negative_prompt: Optional[str] = None          # Image, Logo, Poster
    resolution: Optional[str] = None               # Image, Video, Logo, Poster
    temperature: Optional[float] = Field(None, ge=0.0, le=2.0)  # Text
    style_reference: Optional[str] = None          # Logo, Poster
    dimensions: Optional[str] = None               # Logo, Poster


# ---------------------------------------------------------------------------
# Request schemas
# ---------------------------------------------------------------------------
class PromptCreate(PromptBase):
    tag_ids: list[int] = Field(default_factory=list)
    status: PromptStatus = PromptStatus.DRAFT


class PromptUpdate(PromptBase):
    title: Optional[str] = Field(None, min_length=1, max_length=255)  # type: ignore[assignment]
    content: Optional[str] = None                                       # type: ignore[assignment]
    output_type: Optional[OutputType] = None                            # type: ignore[assignment]
    tag_ids: Optional[list[int]] = None
    status: Optional[PromptStatus] = None


class PromptStatusUpdate(BaseModel):
    status: PromptStatus


# ---------------------------------------------------------------------------
# Response schemas
# ---------------------------------------------------------------------------
class TagSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    color: Optional[str] = None


class MediaFileResponse(BaseModel):
    """Media file metadata attached to a prompt."""
    model_config = ConfigDict(from_attributes=True)

    id: int
    prompt_id: int
    file_type: str
    url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    size_bytes: int = 0
    original_filename: Optional[str] = None
    mime_type: Optional[str] = None
    created_at: datetime


class PromptResponse(PromptBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status: PromptStatus
    tags: list[TagSummary] = []
    # Computed properties from the ORM model (read via from_attributes)
    content_excerpt: str = ""
    thumbnail_url: Optional[str] = None
    media_files: list[MediaFileResponse] = []
    created_at: datetime
    updated_at: datetime


class PromptListItem(BaseModel):
    """Lightweight card representation for list views."""
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    output_type: OutputType
    status: PromptStatus
    content_excerpt: str = Field(description="First 120 characters of content")
    tags: list[TagSummary] = []
    thumbnail_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime
