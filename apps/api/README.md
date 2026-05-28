# PromptVault — Backend API

FastAPI · Python 3.11 · SQLAlchemy 2.x (async) · Pydantic v2 · PostgreSQL · Redis · Cloudflare R2

---

## Quick start

```bash
# 1. Copy env file and fill in values
cp .env.example .env

# 2. Install dependencies
pip install -r requirements.txt

# 3. Run dev server (hot-reload)
uvicorn main:app --reload

# 4. Open Swagger UI
open http://localhost:8000/docs
```

---

## Project structure

```
apps/api/
├── main.py                  # FastAPI app factory, middleware, security headers (T-31)
├── railway.toml             # Railway deploy — auto-migrate + health check (T-34)
├── alembic.ini              # Alembic config (DATABASE_URL read from env)
├── alembic/
│   ├── env.py               # Async migration runner
│   └── versions/
│       ├── 0001_initial_schema.py          # All tables + indexes
│       └── 0002_add_fts_search_vector.py   # tsvector, GIN index, trigger (T-28)
├── requirements.txt
├── .env.example
└── api/
    ├── core/
    │   ├── config.py        # Pydantic Settings — all env vars
    │   ├── database.py      # Async engine, session factory, Base ORM class
    │   ├── redis.py         # Cache helpers: cache_get/set/invalidate (T-27)
    │   └── dependencies.py  # Shared FastAPI deps (require_admin)
    ├── routers/
    │   ├── health.py        # GET /health
    │   ├── auth.py          # POST /api/auth/*
    │   ├── prompts.py       # GET /api/prompts — FTS + facets (T-28/T-29)
    │   ├── admin_prompts.py # GET/POST/PUT/DELETE/PATCH /api/admin/prompts
    │   ├── admin_audit.py   # GET /api/admin/audit-logs (T-25)
    │   ├── tags.py          # GET /api/tags + admin CRUD
    │   └── upload.py        # POST /api/admin/upload
    ├── services/
    │   └── prompt_service.py  # Redis-cached list_public/get_public (T-27)
    ├── repositories/
    │   └── prompt_repository.py  # tsvector FTS + facets queries (T-28/T-29)
    └── schemas/
        ├── common.py        # PaginatedResponse with optional facets (T-29)
        ├── prompt.py        # PromptCreate/Update/Response, OutputType enum
        ├── tag.py           # TagCreate/Update/Response
        ├── auth.py          # LoginRequest, TokenResponse
        └── media.py         # MediaResponse
```

---

## API endpoints

| Method | Path | Auth | Status | Task |
|--------|------|------|--------|------|
| GET | `/health` | — | ✅ Live | T-02 |
| POST | `/api/auth/login` | — | ✅ Live | T-04 |
| POST | `/api/auth/refresh` | cookie | ✅ Live | T-04 |
| POST | `/api/auth/logout` | JWT | ✅ Live | T-04 |
| GET | `/api/prompts` | — | ✅ Live | T-10 |
| GET | `/api/prompts/{id}` | — | ✅ Live | T-10 |
| POST | `/api/admin/prompts` | JWT | ✅ Live | T-10 |
| PUT | `/api/admin/prompts/{id}` | JWT | ✅ Live | T-10 |
| DELETE | `/api/admin/prompts/{id}` | JWT | ✅ Live | T-10 |
| PATCH | `/api/admin/prompts/{id}/status` | JWT | ✅ Live | T-10 |
| GET | `/api/admin/prompts` | JWT | ✅ Live | T-19 |
| GET | `/api/admin/prompts/{id}` | JWT | ✅ Live | T-19 |
| GET | `/api/tags` | — | ✅ Live | T-11 |
| POST | `/api/admin/tags` | JWT | ✅ Live | T-11 |
| PUT | `/api/admin/tags/{id}` | JWT | ✅ Live | T-11 |
| DELETE | `/api/admin/tags/{id}` | JWT | ✅ Live | T-11 |
| POST | `/api/admin/upload` | JWT | ✅ Live | T-11 |
| DELETE | `/api/admin/media/{id}` | JWT | ✅ Live | T-22 |
| GET | `/api/admin/audit-logs` | JWT | ✅ Live | T-25 |

---

## Alembic migrations

```bash
# Create a new migration (after editing models)
alembic revision --autogenerate -m "description"

# Apply all pending migrations
alembic upgrade head

# Rollback one step
alembic downgrade -1
```

---

## Environment variables

See `.env.example` for all required variables. Key ones:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Async PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `RS256_PRIVATE_KEY` | PEM private key for JWT signing |
| `RS256_PUBLIC_KEY` | PEM public key for JWT verification |
| `R2_*` | Cloudflare R2 credentials |
| `CORS_ORIGINS` | Comma-separated allowed origins |
