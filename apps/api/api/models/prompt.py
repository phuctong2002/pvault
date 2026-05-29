"""
Prompt and PromptTag ORM models.

OutputType and PromptStatus enums mirror the Pydantic schemas in api/schemas/prompt.py
so both layers stay in sync without circular imports.
"""
from __future__ import annotations

import enum
from datetime import datetime

from sqlalchemy import (
    Column,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import TSVECTOR
from sqlalchemy.orm import Mapped, mapped_column, relationship

from api.core.database import Base


# ---------------------------------------------------------------------------
# Enums (DB-level)
# ---------------------------------------------------------------------------
class OutputType(str, enum.Enum):
    IMAGE = "image"
    VIDEO = "video"
    TEXT = "text"
    LOGO = "logo"
    POSTER = "poster"


class PromptStatus(str, enum.Enum):
    DRAFT = "draft"
    PUBLISHED = "published"
    UNPUBLISHED = "unpublished"


# ---------------------------------------------------------------------------
# Association table: prompt ↔ tag  (many-to-many)
# ---------------------------------------------------------------------------
class PromptTag(Base):
    __tablename__ = "prompt_tags"
    __table_args__ = (
        UniqueConstraint("prompt_id", "tag_id", name="uq_prompt_tag"),
    )

    prompt_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("prompts.id", ondelete="CASCADE"), primary_key=True
    )
    tag_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("tags.id", ondelete="CASCADE"), primary_key=True
    )


# ---------------------------------------------------------------------------
# Prompt
# ---------------------------------------------------------------------------
class Prompt(Base):
    __tablename__ = "prompts"
    __table_args__ = (
        # Indexes required by PR-06 (performance requirements)
        Index("ix_prompts_output_type", "output_type"),
        Index("ix_prompts_status", "status"),
        Index("ix_prompts_created_at", "created_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)

    # ── Core fields (all output types) ──────────────────────────────────────
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    output_type: Mapped[OutputType] = mapped_column(
        Enum(OutputType, name="output_type", create_type=True,
             values_callable=lambda x: [e.value for e in x]),
        nullable=False,
    )
    model_suggestion: Mapped[str | None] = mapped_column(String(100), nullable=True)
    use_case: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[PromptStatus] = mapped_column(
        Enum(PromptStatus, name="prompt_status", create_type=True,
             values_callable=lambda x: [e.value for e in x]),
        nullable=False,
        default=PromptStatus.DRAFT,
        server_default="draft",
    )

    # ── Image / Logo / Poster specific ──────────────────────────────────────
    negative_prompt: Mapped[str | None] = mapped_column(Text, nullable=True)
    resolution: Mapped[str | None] = mapped_column(String(50), nullable=True)   # e.g. "1920x1080"
    dimensions: Mapped[str | None] = mapped_column(String(50), nullable=True)   # e.g. "1:1", "A4"
    style_reference: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # ── Text specific ────────────────────────────────────────────────────────
    # temperature: 0.0 – 2.0 (FR-04)
    temperature: Mapped[float | None] = mapped_column(Float, nullable=True)

    # ── Full-text search vector (T-28) ──────────────────────────────────────
    # Populated automatically by a DB trigger (see migration 0002).
    # The ORM never writes this column — it is maintained entirely by Postgres.
    search_vector: Mapped[None] = mapped_column(
        TSVECTOR, nullable=True, default=None, deferred=True
    )

    # ── Timestamps ───────────────────────────────────────────────────────────
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    # ── Relationships ─────────────────────────────────────────────────────────
    tags: Mapped[list[Tag]] = relationship(  # noqa: F821
        "Tag", secondary="prompt_tags", back_populates="prompts", lazy="selectin"
    )
    media_files: Mapped[list[MediaFile]] = relationship(  # noqa: F821
        "MediaFile", back_populates="prompt", cascade="all, delete-orphan", lazy="selectin"
    )

    # ── Computed helpers (used by Pydantic's from_attributes serialisation) ──────

    @property
    def content_excerpt(self) -> str:
        """First 120 characters of content for list views (T-10)."""
        if len(self.content) <= 120:
            return self.content
        return self.content[:120] + "…"

    @property
    def thumbnail_url(self) -> str | None:
        """Return the first available thumbnail / media URL (T-10)."""
        for mf in self.media_files:
            if mf.thumbnail_url:
                return mf.thumbnail_url
            if mf.url:
                return mf.url
        return None

    def __repr__(self) -> str:
        return f"<Prompt id={self.id} title={self.title!r} type={self.output_type}>"
