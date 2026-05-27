"""
Pydantic v2 schemas for Tag resources.
Full CRUD implementation in T-11.
"""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class TagBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    color: Optional[str] = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$")


class TagCreate(TagBase):
    pass


class TagUpdate(TagBase):
    name: Optional[str] = Field(None, min_length=1, max_length=100)  # type: ignore[assignment]


class TagResponse(TagBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    prompt_count: int = 0
    created_at: datetime
