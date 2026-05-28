"""Add full-text search vector to prompts (T-28)

Revision ID: 0002
Revises: 0001
Create Date: 2026-05-28 00:00:00.000000

Changes:
    1. CREATE EXTENSION IF NOT EXISTS unaccent
       Enables accent-insensitive search (tiếng Việt không dấu).
    2. ALTER TABLE prompts ADD COLUMN search_vector TSVECTOR
    3. GIN index on search_vector for O(log n) FTS queries.
    4. Trigger function + BEFORE INSERT/UPDATE trigger that automatically
       rebuilds search_vector from weighted fields:
         title     → weight A (highest)
         content   → weight B
         use_case  → weight C
       All text is processed via unaccent() so accented queries still match.
    5. Backfill: UPDATE prompts SET title = title to fire the trigger for
       existing rows (no-op change that still triggers BEFORE UPDATE).
"""
from __future__ import annotations

from collections.abc import Sequence
from typing import Union

from alembic import op

revision: str = "0002"
down_revision: Union[str, None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# ---------------------------------------------------------------------------
# Upgrade
# ---------------------------------------------------------------------------

_TRIGGER_FUNC = """
CREATE OR REPLACE FUNCTION prompts_search_vector_update()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('simple', unaccent(coalesce(NEW.title, ''))),    'A') ||
    setweight(to_tsvector('simple', unaccent(coalesce(NEW.content, ''))),  'B') ||
    setweight(to_tsvector('simple', unaccent(coalesce(NEW.use_case, ''))), 'C');
  RETURN NEW;
END;
$$;
"""

_CREATE_TRIGGER = """
CREATE TRIGGER tr_prompts_search_vector
BEFORE INSERT OR UPDATE ON prompts
FOR EACH ROW EXECUTE FUNCTION prompts_search_vector_update();
"""

_BACKFILL = """
UPDATE prompts SET title = title;
"""


def upgrade() -> None:
    # 1. unaccent extension (creates unaccent() function)
    op.execute("CREATE EXTENSION IF NOT EXISTS unaccent;")

    # 2. Add the tsvector column
    op.execute(
        "ALTER TABLE prompts ADD COLUMN IF NOT EXISTS "
        "search_vector TSVECTOR;"
    )

    # 3. GIN index for fast FTS lookups
    op.execute(
        "CREATE INDEX IF NOT EXISTS ix_prompts_search_vector "
        "ON prompts USING GIN (search_vector);"
    )

    # 4. Trigger function + trigger
    op.execute(_TRIGGER_FUNC)
    op.execute(_CREATE_TRIGGER)

    # 5. Backfill existing rows
    op.execute(_BACKFILL)


# ---------------------------------------------------------------------------
# Downgrade
# ---------------------------------------------------------------------------

def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS tr_prompts_search_vector ON prompts;")
    op.execute("DROP FUNCTION IF EXISTS prompts_search_vector_update();")
    op.execute("DROP INDEX IF EXISTS ix_prompts_search_vector;")
    op.execute("ALTER TABLE prompts DROP COLUMN IF EXISTS search_vector;")
    # NOTE: we do NOT drop the unaccent extension — other DB objects may use it.
