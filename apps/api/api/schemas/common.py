"""
Shared Pydantic v2 response schemas used across multiple modules.
"""
from __future__ import annotations

from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict

DataT = TypeVar("DataT")


class ErrorDetail(BaseModel):
    """Standardised error payload — matches NFR-03 / T-26 convention."""

    code: str
    message: str


class ErrorResponse(BaseModel):
    """Top-level error envelope returned by all API error handlers."""

    error: ErrorDetail


class PaginatedResponse(BaseModel, Generic[DataT]):
    """Generic paginated list response."""

    model_config = ConfigDict(arbitrary_types_allowed=True)

    items: list[DataT]
    total: int
    page: int
    page_size: int
    total_pages: int
    # T-29: output_type facet counts — only populated on list/search endpoints
    facets: dict[str, int] | None = None
