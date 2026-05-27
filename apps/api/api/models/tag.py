"""
Tag ORM model.

Tags are case-insensitively unique (BC-04).
The unique constraint is on the lowercased name — enforced at DB level via a
functional unique index created in the migration.
"""
from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from api.core.database import Base


class Tag(Base):
    __tablename__ = "tags"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    # Stored as-entered; uniqueness enforced case-insensitively via index in migration.
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    # Optional hex colour, e.g. "#FF5733"
    color: Mapped[str | None] = mapped_column(String(7), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    # Relationship back to prompts (via association table)
    prompts: Mapped[list[Prompt]] = relationship(  # noqa: F821
        "Prompt", secondary="prompt_tags", back_populates="tags", lazy="selectin"
    )

    def __repr__(self) -> str:
        return f"<Tag id={self.id} name={self.name!r}>"
