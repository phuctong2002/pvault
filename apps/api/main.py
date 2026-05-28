"""
PromptVault — FastAPI entry point
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIASGIMiddleware

from api.core.config import settings
from api.core.rate_limit import limiter, rate_limit_exceeded_handler
from api.core.redis import close_redis
from api.routers import admin_audit, admin_prompts, auth, health, prompts, tags, upload


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup — nothing to initialise eagerly (Redis pool is lazy)
    yield
    # Shutdown — close Redis connection pool gracefully
    await close_redis()


app = FastAPI(
    title="PromptVault API",
    description=(
        "AI Prompt Library — Backend API\n\n"
        "**Auth:** Admin endpoints require `Authorization: Bearer <access_token>`.\n"
        "Obtain a token via `POST /api/auth/login`.\n\n"
        "**Endpoints marked 501** are scaffolded and will be completed in subsequent sprints."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# Rate limiting (T-09)
# Attach the limiter to app state so SlowAPIMiddleware can find it,
# then register the custom 429 handler.
# ---------------------------------------------------------------------------
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, rate_limit_exceeded_handler)

# ---------------------------------------------------------------------------
# Middleware — order matters: added last is executed first (outermost).
# CORS is outermost so it wraps all responses including 429s.
# SlowAPI sits inside CORS and checks rate limits before the endpoint runs.
# ---------------------------------------------------------------------------
app.add_middleware(SlowAPIASGIMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Security headers middleware (T-31)
# Adds hardening headers to every response from the FastAPI layer.
# CORS headers set by CORSMiddleware above are NOT overwritten here.
# ---------------------------------------------------------------------------

@app.middleware("http")
async def add_security_headers(request: Request, call_next) -> Response:
    response: Response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault(
        "Strict-Transport-Security",
        "max-age=31536000; includeSubDomains; preload",
    )
    return response

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(health.router, tags=["System"])
app.include_router(auth.router)
app.include_router(prompts.router)
app.include_router(admin_prompts.router)
app.include_router(admin_audit.router)
app.include_router(tags.router)
app.include_router(upload.router)
