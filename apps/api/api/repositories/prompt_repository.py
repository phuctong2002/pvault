"""
PromptRepository — all DB queries for the prompts / prompt_tags tables (T-10).

T-28: list_public() upgraded to use tsvector FTS when a query is supplied.
T-29: list_public() and list_all() return facet counts (output_type distribution).
"""
from __future__ import annotations

import logging

from sqlalchemy import delete, func, label, or_, select
from sqlalchemy.dialects.postgresql import TSVECTOR
from sqlalchemy.ext.asyncio import AsyncSession

from api.models.prompt import OutputType, Prompt, PromptStatus, PromptTag
from api.models.tag import Tag
from api.schemas.prompt import PromptCreate, PromptUpdate

logger = logging.getLogger(__name__)

# Sentinel — returned as the third element of the tuple when facets are
# unavailable (admin list without search).
_NO_FACETS: dict[str, int] = {}


class PromptRepository:
    def __init__(self, db: AsyncSession) -> None:
        self._db = db

    # ------------------------------------------------------------------
    # Public reads
    # ------------------------------------------------------------------

    async def list_public(
        self,
        page: int,
        page_size: int,
        output_types: list[OutputType] | None = None,
        tag_ids: list[int] | None = None,
        q: str | None = None,
    ) -> tuple[list[Prompt], int, dict[str, int]]:
        """
        Return (items, total, facets) for published prompts.

        Filters:
          output_types — OR between types
          tag_ids      — prompts that have AT LEAST ONE of these tags
          q            — tsvector FTS via websearch_to_tsquery (T-28)
                         falls back to ILIKE when search_vector is absent
        Facets (T-29):
          dict mapping output_type → count, scoped to the *same filters
          (except output_types filter, so users can see counts for other types)
        """
        base_filters = [Prompt.status == PromptStatus.PUBLISHED]

        if tag_ids:
            tag_exists = (
                select(PromptTag.prompt_id)
                .where(
                    PromptTag.prompt_id == Prompt.id,
                    PromptTag.tag_id.in_(tag_ids),
                )
            ).exists()
            base_filters.append(tag_exists)

        # ── Full-text search filter (T-28) ───────────────────────────
        search_filter = None
        tsquery = None
        if q and q.strip():
            try:
                tsquery = func.websearch_to_tsquery(
                    "simple", func.unaccent(q.strip())
                )
                search_filter = Prompt.search_vector.op("@@")(tsquery)
            except Exception:  # pragma: no cover
                logger.warning("FTS query failed, falling back to ILIKE for q=%r", q)
                term = f"%{q}%"
                search_filter = or_(
                    Prompt.title.ilike(term),
                    Prompt.content.ilike(term),
                )

        # ── Item filters (includes output_types + search) ─────────────
        item_filters = list(base_filters)
        if output_types:
            item_filters.append(Prompt.output_type.in_(output_types))
        if search_filter is not None:
            item_filters.append(search_filter)

        # ── Total count ───────────────────────────────────────────────
        count_stmt = select(func.count()).select_from(Prompt).where(*item_filters)
        total: int = (await self._db.execute(count_stmt)).scalar_one()

        # ── Ordered items ─────────────────────────────────────────────
        if tsquery is not None:
            order_cols = [
                func.ts_rank(Prompt.search_vector, tsquery).desc(),
                Prompt.created_at.desc(),
            ]
        else:
            order_cols = [Prompt.created_at.desc()]

        stmt = (
            select(Prompt)
            .where(*item_filters)
            .order_by(*order_cols)
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await self._db.execute(stmt)
        items = list(result.scalars().unique().all())

        # ── Facets (T-29): counts scoped to base + search, not output_types ──
        facet_filters = list(base_filters)
        if search_filter is not None:
            facet_filters.append(search_filter)

        facet_stmt = (
            select(
                Prompt.output_type,
                label("cnt", func.count()),
            )
            .where(*facet_filters)
            .group_by(Prompt.output_type)
        )
        facet_rows = (await self._db.execute(facet_stmt)).all()
        facets: dict[str, int] = {
            row.output_type.value if hasattr(row.output_type, "value") else row.output_type: row.cnt
            for row in facet_rows
        }

        return items, total, facets

    async def get_published_by_id(self, prompt_id: int) -> Prompt | None:
        """Return a single PUBLISHED prompt or None."""
        stmt = select(Prompt).where(
            Prompt.id == prompt_id,
            Prompt.status == PromptStatus.PUBLISHED,
        )
        return (await self._db.execute(stmt)).scalar_one_or_none()

    # ------------------------------------------------------------------
    # Admin reads
    # ------------------------------------------------------------------

    async def list_all(
        self,
        page: int,
        page_size: int,
        status: PromptStatus | None = None,
        output_types: list[OutputType] | None = None,
        q: str | None = None,
    ) -> tuple[list[Prompt], int, dict[str, int]]:
        """
        Return (items, total, facets) for ALL prompts regardless of status.
        Used by admin list views (T-19).
        """
        filters = []

        if status:
            filters.append(Prompt.status == status)

        if output_types:
            filters.append(Prompt.output_type.in_(output_types))

        if q and q.strip():
            term = f"%{q}%"
            filters.append(
                or_(
                    Prompt.title.ilike(term),
                    Prompt.content.ilike(term),
                )
            )

        count_stmt = select(func.count()).select_from(Prompt)
        if filters:
            count_stmt = count_stmt.where(*filters)
        total: int = (await self._db.execute(count_stmt)).scalar_one()

        stmt = select(Prompt).order_by(Prompt.created_at.desc()).offset(
            (page - 1) * page_size
        ).limit(page_size)
        if filters:
            stmt = stmt.where(*filters)

        result = await self._db.execute(stmt)
        items = list(result.scalars().unique().all())
        return items, total, _NO_FACETS

    async def get_by_id(self, prompt_id: int) -> Prompt | None:
        """Return any prompt by ID (regardless of status) or None."""
        stmt = select(Prompt).where(Prompt.id == prompt_id)
        return (await self._db.execute(stmt)).scalar_one_or_none()

    # ------------------------------------------------------------------
    # Write operations
    # ------------------------------------------------------------------

    async def create(self, payload: PromptCreate) -> Prompt:
        """
        Insert a new prompt and attach tags.
        Raises ``ValueError`` if any tag_id does not exist.
        """
        if payload.tag_ids:
            await self._assert_tags_exist(payload.tag_ids)

        prompt = Prompt(
            title=payload.title,
            content=payload.content,
            output_type=payload.output_type,
            model_suggestion=payload.model_suggestion,
            use_case=payload.use_case,
            negative_prompt=payload.negative_prompt,
            resolution=payload.resolution,
            temperature=payload.temperature,
            style_reference=payload.style_reference,
            dimensions=payload.dimensions,
            status=payload.status,
        )
        self._db.add(prompt)
        await self._db.flush()  # get prompt.id

        for tag_id in payload.tag_ids:
            self._db.add(PromptTag(prompt_id=prompt.id, tag_id=tag_id))

        await self._db.flush()
        await self._db.refresh(prompt)
        return prompt

    async def update(self, prompt: Prompt, payload: PromptUpdate) -> Prompt:
        """
        Apply partial update to an existing prompt.
        ``None`` values are skipped (field unchanged).
        If ``payload.tag_ids`` is not None, tags are fully replaced.
        """
        updatable = (
            "title", "content", "output_type", "model_suggestion", "use_case",
            "negative_prompt", "resolution", "temperature", "style_reference",
            "dimensions", "status",
        )
        for field in updatable:
            value = getattr(payload, field, None)
            if value is not None:
                setattr(prompt, field, value)

        if payload.tag_ids is not None:
            if payload.tag_ids:
                await self._assert_tags_exist(payload.tag_ids)
            await self._db.execute(
                delete(PromptTag).where(PromptTag.prompt_id == prompt.id)
            )
            for tag_id in payload.tag_ids:
                self._db.add(PromptTag(prompt_id=prompt.id, tag_id=tag_id))

        await self._db.flush()
        await self._db.refresh(prompt)
        return prompt

    async def delete(self, prompt: Prompt) -> None:
        """
        Delete a prompt and all its media_files (cascade) and tag associations.
        R2 object cleanup is handled by the service layer before calling this.
        """
        await self._db.delete(prompt)
        await self._db.flush()

    async def update_status(self, prompt: Prompt, status: PromptStatus) -> Prompt:
        """Set prompt.status and flush."""
        prompt.status = status
        await self._db.flush()
        await self._db.refresh(prompt)
        return prompt

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    async def _assert_tags_exist(self, tag_ids: list[int]) -> None:
        """Raise ``ValueError`` if any tag ID is not in the tags table."""
        stmt = select(func.count()).select_from(Tag).where(Tag.id.in_(tag_ids))
        found = (await self._db.execute(stmt)).scalar_one()
        if found != len(set(tag_ids)):
            raise ValueError(f"One or more tag_ids not found: {tag_ids}")
