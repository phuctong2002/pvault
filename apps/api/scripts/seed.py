"""
Seed script — creates 1 Super Admin account + sample tags + 5 sample prompts.

Run via:
    make seed
    # or directly (from apps/api/):
    python -m scripts.seed

Idempotent: skips records that already exist.
Requires: alembic upgrade head must have been run first.
"""
from __future__ import annotations

import asyncio
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from api.core.config import settings
from api.core.security import hash_password
from api.models import AuditLog, MediaFile, Prompt, PromptTag, Tag, User  # noqa: F401
from api.models.prompt import OutputType, PromptStatus
from api.models.user import UserRole

# ---------------------------------------------------------------------------
# Seed data
# ---------------------------------------------------------------------------

ADMIN_EMAIL = "admin@promptvault.io"
ADMIN_PASSWORD = "Admin@PromptVault2026"  # ← change after first login

SAMPLE_TAGS = [
    {"name": "cinematic", "color": "#E53E3E"},
    {"name": "landscape", "color": "#38A169"},
    {"name": "time-lapse", "color": "#3182CE"},
    {"name": "neon", "color": "#805AD5"},
    {"name": "seo", "color": "#DD6B20"},
    {"name": "minimalist", "color": "#2D3748"},
    {"name": "typography", "color": "#D69E2E"},
    {"name": "product", "color": "#00B5D8"},
]

SAMPLE_PROMPTS = [
    {
        "title": "Cinematic Landscape — Golden Hour",
        "content": (
            "A breathtaking cinematic landscape at golden hour, rolling hills covered in "
            "wildflowers, warm amber light casting long shadows, 8K ultra-detailed, "
            "shot on ARRI Alexa, anamorphic lens flare, --ar 16:9 --v 6"
        ),
        "negative_prompt": "blurry, low quality, oversaturated, cartoon, anime",
        "output_type": OutputType.IMAGE,
        "model_suggestion": "Midjourney v6",
        "resolution": "3840x2160",
        "use_case": "Hero banner, wallpaper, landscape photography inspiration",
        "status": PromptStatus.PUBLISHED,
        "tags": ["cinematic", "landscape"],
    },
    {
        "title": "Time-lapse City Night — Neon Rain",
        "content": (
            "Cinematic time-lapse of a futuristic city at night, neon reflections on wet "
            "streets, flying vehicles, cyberpunk aesthetic, smooth camera dolly, "
            "photorealistic, 4K, 24fps"
        ),
        "output_type": OutputType.VIDEO,
        "model_suggestion": "Sora / Runway Gen-3",
        "resolution": "3840x2160",
        "use_case": "Intro sequence, background loop, social media reel",
        "status": PromptStatus.PUBLISHED,
        "tags": ["cinematic", "neon", "time-lapse"],
    },
    {
        "title": "Blog Post Writer — SEO Optimised",
        "content": (
            "You are an expert SEO content writer. Write a comprehensive, engaging blog post "
            "about [TOPIC] targeting the keyword [KEYWORD]. Structure: compelling H1, "
            "3-5 H2 sections with H3 subsections, include statistics, actionable tips, "
            "and a strong CTA. Tone: professional yet conversational. Length: 1500-2000 words."
        ),
        "output_type": OutputType.TEXT,
        "model_suggestion": "GPT-4o / Claude 3.5 Sonnet",
        "temperature": 0.7,
        "use_case": "Content marketing, blog writing, SEO articles",
        "status": PromptStatus.PUBLISHED,
        "tags": ["seo"],
    },
    {
        "title": "Minimalist Tech Logo — Geometric",
        "content": (
            "Minimalist geometric logo for a tech startup, clean vector style, "
            "single color on white background, abstract lettermark, modern sans-serif, "
            "scalable, professional, --ar 1:1 --v 6 --style raw"
        ),
        "negative_prompt": "complex, busy, gradients, shadows, 3D effects, realistic",
        "output_type": OutputType.LOGO,
        "model_suggestion": "Midjourney v6 / Ideogram v2",
        "resolution": "1024x1024",
        "style_reference": "Apple, Stripe, Linear",
        "use_case": "Startup branding, app icon, favicon",
        "status": PromptStatus.PUBLISHED,
        "tags": ["minimalist"],
    },
    {
        "title": "Product Launch Poster — Bold Typography",
        "content": (
            "Bold product launch poster, large impactful typography, product hero shot "
            "centered, gradient background from deep purple to electric blue, "
            "modern layout, white space, premium feel, --ar 2:3 --v 6"
        ),
        "negative_prompt": "cluttered, low contrast, pixelated, amateur",
        "output_type": OutputType.POSTER,
        "model_suggestion": "Midjourney v6 / DALL·E 3",
        "dimensions": "1080x1620",
        "style_reference": "Apple Event, Nike campaign",
        "use_case": "Product launch, social media, print advertising",
        "status": PromptStatus.PUBLISHED,
        "tags": ["typography", "product"],
    },
]


# ---------------------------------------------------------------------------
# Seed logic
# ---------------------------------------------------------------------------

async def seed() -> None:
    engine = create_async_engine(settings.DATABASE_URL, echo=False)
    SessionLocal = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)

    async with SessionLocal() as session:
        # ── Super Admin ───────────────────────────────────────────────────
        result = await session.execute(select(User).where(User.email == ADMIN_EMAIL))
        if result.scalar_one_or_none() is None:
            admin = User(
                email=ADMIN_EMAIL,
                password_hash=hash_password(ADMIN_PASSWORD),
                role=UserRole.SUPER_ADMIN,
                is_active=True,
            )
            session.add(admin)
            await session.flush()
            print(f"  ✓ Created Super Admin: {ADMIN_EMAIL}")
            print(f"    Password: {ADMIN_PASSWORD}  ← change after first login")
        else:
            print(f"  · Super Admin already exists: {ADMIN_EMAIL}")

        # ── Tags ──────────────────────────────────────────────────────────
        tag_map: dict[str, Tag] = {}
        for tag_data in SAMPLE_TAGS:
            result = await session.execute(
                select(Tag).where(Tag.name == tag_data["name"])
            )
            tag = result.scalar_one_or_none()
            if tag is None:
                tag = Tag(**tag_data)
                session.add(tag)
                await session.flush()
                print(f"  ✓ Created tag: {tag_data['name']}")
            else:
                print(f"  · Tag already exists: {tag_data['name']}")
            tag_map[tag_data["name"]] = tag

        # ── Prompts ───────────────────────────────────────────────────────
        for prompt_data in SAMPLE_PROMPTS:
            tag_names: list[str] = prompt_data.pop("tags", [])
            result = await session.execute(
                select(Prompt).where(Prompt.title == prompt_data["title"])
            )
            if result.scalar_one_or_none() is None:
                prompt = Prompt(**prompt_data)
                session.add(prompt)
                await session.flush()
                # Attach tags
                for name in tag_names:
                    if name in tag_map:
                        pt = PromptTag(prompt_id=prompt.id, tag_id=tag_map[name].id)
                        session.add(pt)
                print(f"  ✓ Created prompt: {prompt_data['title']}")
            else:
                print(f"  · Prompt already exists: {prompt_data['title']}")

        await session.commit()

    await engine.dispose()
    print("\nSeed complete.")


if __name__ == "__main__":
    print("Seeding database...")
    asyncio.run(seed())
