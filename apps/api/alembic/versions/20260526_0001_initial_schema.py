"""Initial schema — all tables for PromptVault v1.0

Revision ID: 0001
Revises:
Create Date: 2026-05-26 00:00:00.000000

Tables created:
    users         — admin accounts
    tags          — prompt classification labels
    prompts       — core prompt records
    prompt_tags   — many-to-many: prompt ↔ tag
    media_files   — R2 media metadata
    audit_logs    — admin action trail

Indexes:
    ix_prompts_output_type, ix_prompts_status, ix_prompts_created_at  (PR-06)
    ix_prompt_tags_tag_id                                              (PR-06)
    ix_media_files_prompt_id
    ix_audit_logs_user_id, ix_audit_logs_action, ix_audit_logs_created_at
    uix_tags_name_lower                                                (BC-04 case-insensitive unique)
"""
from __future__ import annotations

from collections.abc import Sequence
from typing import Union

import sqlalchemy as sa

from alembic import op

revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── ENUM types ────────────────────────────────────────────────────────
    user_role = sa.Enum("admin", "super_admin", name="user_role")
    output_type = sa.Enum("image", "video", "text", "logo", "poster", name="output_type")
    prompt_status = sa.Enum("draft", "published", "unpublished", name="prompt_status")
    media_file_type = sa.Enum(
        "image", "video", "thumbnail", "logo", "poster", name="media_file_type"
    )
    audit_action = sa.Enum(
        "CREATE", "UPDATE", "DELETE", "PUBLISH", "UNPUBLISH",
        "LOGIN", "LOGOUT", "LOGIN_FAILED", "ACCOUNT_LOCKED",
        name="audit_action",
    )

    # ── users ─────────────────────────────────────────────────────────────
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("role", user_role, nullable=False, server_default="admin"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("last_login", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_users_id", "users", ["id"])
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    # ── tags ──────────────────────────────────────────────────────────────
    op.create_table(
        "tags",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("color", sa.String(7), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    # BC-04: case-insensitive unique tag name via functional index
    op.execute("CREATE UNIQUE INDEX uix_tags_name_lower ON tags (lower(name))")

    # ── prompts ───────────────────────────────────────────────────────────
    op.create_table(
        "prompts",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("output_type", output_type, nullable=False),
        sa.Column("model_suggestion", sa.String(100), nullable=True),
        sa.Column("use_case", sa.Text(), nullable=True),
        sa.Column(
            "status",
            prompt_status,
            nullable=False,
            server_default="draft",
        ),
        # Image / Logo / Poster fields
        sa.Column("negative_prompt", sa.Text(), nullable=True),
        sa.Column("resolution", sa.String(50), nullable=True),
        sa.Column("dimensions", sa.String(50), nullable=True),
        sa.Column("style_reference", sa.String(255), nullable=True),
        # Text field
        sa.Column("temperature", sa.Float(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    # PR-06 required indexes
    op.create_index("ix_prompts_output_type", "prompts", ["output_type"])
    op.create_index("ix_prompts_status", "prompts", ["status"])
    op.create_index("ix_prompts_created_at", "prompts", ["created_at"])

    # ── prompt_tags ───────────────────────────────────────────────────────
    op.create_table(
        "prompt_tags",
        sa.Column("prompt_id", sa.Integer(), nullable=False),
        sa.Column("tag_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["prompt_id"], ["prompts.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["tag_id"], ["tags.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("prompt_id", "tag_id"),
        sa.UniqueConstraint("prompt_id", "tag_id", name="uq_prompt_tag"),
    )
    # PR-06: index on tag_id for reverse lookups
    op.create_index("ix_prompt_tags_tag_id", "prompt_tags", ["tag_id"])

    # ── media_files ───────────────────────────────────────────────────────
    op.create_table(
        "media_files",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("prompt_id", sa.Integer(), nullable=False),
        sa.Column("file_type", media_file_type, nullable=False),
        sa.Column("r2_key", sa.String(512), nullable=False),
        sa.Column("url", sa.String(2048), nullable=True),
        sa.Column("thumbnail_url", sa.String(2048), nullable=True),
        sa.Column("size_bytes", sa.BigInteger(), nullable=False, server_default="0"),
        sa.Column("original_filename", sa.String(255), nullable=True),
        sa.Column("mime_type", sa.String(100), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.ForeignKeyConstraint(["prompt_id"], ["prompts.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_media_files_prompt_id", "media_files", ["prompt_id"])

    # ── audit_logs ────────────────────────────────────────────────────────
    op.create_table(
        "audit_logs",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("action", audit_action, nullable=False),
        sa.Column("resource_type", sa.String(50), nullable=True),
        sa.Column("resource_id", sa.String(50), nullable=True),
        sa.Column("ip_address", sa.String(45), nullable=True),
        sa.Column("detail", sa.String(1000), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_audit_logs_user_id", "audit_logs", ["user_id"])
    op.create_index("ix_audit_logs_action", "audit_logs", ["action"])
    op.create_index("ix_audit_logs_created_at", "audit_logs", ["created_at"])


def downgrade() -> None:
    # Drop in reverse dependency order
    op.drop_table("audit_logs")
    op.drop_table("media_files")
    op.drop_table("prompt_tags")
    op.drop_table("prompts")
    op.drop_table("tags")
    op.drop_table("users")

    # Drop enum types
    sa.Enum(name="audit_action").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="media_file_type").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="prompt_status").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="output_type").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="user_role").drop(op.get_bind(), checkfirst=True)
