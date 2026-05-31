# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Monorepo Structure

```
promptvault/
├── apps/api/        FastAPI backend (Python 3.11+, async SQLAlchemy 2.x, Pydantic v2)
├── apps/web/        Next.js 14 frontend (App Router, TypeScript strict, TailwindCSS, shadcn/ui)
├── docker-compose.yml  4 services: postgres, redis, api, web
└── Makefile         Docker-based orchestration
```

## Common Commands

### Docker-based (recommended)

| Command | Description |
|---|---|
| `make dev` | Start all 4 services (postgres, redis, api:8000, web:3000) |
| `make logs` | Tail all service logs |
| `make migrate` | Run `alembic upgrade head` inside API container |
| `make migrate-create msg='...'` | Create a new Alembic migration |
| `make seed` | Seed DB with admin account + sample prompts |
| `make test` | Run pytest inside API container |
| `make test-cov` | pytest with coverage report |
| `make shell-api` | Bash inside API container |
| `make shell-db` | psql inside postgres container |
| `make down` / `make clean` | Stop containers / stop + remove volumes |
| `make setup-r2` | Configure Cloudflare R2 bucket (first time only) |

### Frontend (`apps/web`)

```bash
npm run dev          # Next.js dev server
npm run build        # Production build
npm run lint         # ESLint
npm run type-check   # tsc --noEmit
npm run format       # Prettier
npm run analyze      # Bundle analyzer (ANALYZE=true next build)
npm run e2e          # Playwright E2E tests
npm run e2e:ui       # Playwright with UI mode
```

### Backend (`apps/api`)

```bash
# Inside container, or locally with venv activated:
python -m pytest tests/ -v
python -m pytest tests/test_prompt_service.py -v   # single test file
alembic upgrade head
alembic revision --autogenerate -m "description"
ruff check .          # lint
ruff format .         # format
```

### Pre-commit hook (`.husky/pre-commit`)
Runs `lint-staged` (ESLint + Prettier on staged files) then `npm run type-check` in `apps/web`.

## Architecture

### API Layer Structure (`apps/api/api/`)

```
routers/     → HTTP layer: parse params, call service, return HTTP responses
services/    → Business logic: orchestrate repos, caching, audit logging
repositories/ → DB queries only (no HTTP concerns)
models/      → SQLAlchemy ORM models (mirrored enums in both models/ and schemas/)
schemas/     → Pydantic v2 request/response schemas
core/        → config, database (async engine), dependencies (auth), security (JWT/bcrypt),
               redis (cache + token blacklist + login lockout), r2_client, rate_limit
```

**Pattern:** Router calls `PromptService(repo=PromptRepository(db), audit_repo=AuditRepository(db))`, service coordinates repo + cache + audit, repo runs SQLAlchemy 2.x async queries.

### Frontend Routing (`apps/web/src/app/`)

- `(public)/` — SSR pages (homepage, prompt list, prompt detail), uses `@/lib/api/prompts.ts` (server-side, calls API via internal Docker URL, Next.js fetch cache revalidate=60)
- `admin/login/` — public login page
- `admin/(auth)/` — protected admin pages (dashboard, prompts CRUD, tags, audit logs), uses `@/lib/api/admin.ts` (client-side, Bearer token from cookie, auto-redirect on 401)
- `middleware.ts` — checks `access_token` cookie on `/admin/*`, redirects to login if missing

### API Client Dual-Layer Design

- **Server Components** (`@/lib/api/prompts.ts`): Uses `API_INTERNAL_URL` (Docker: `http://api:8000`) to call FastAPI directly, bypassing Next.js proxy. Wraps fetches in `next: { revalidate: 60 }`.
- **Client Components** (`@/lib/api/admin.ts`): Uses `API_BASE_URL` (empty string in Docker = relative URLs) going through Next.js rewrites proxy. Attaches Bearer token from `access_token` cookie. On 401, redirects to login page.
- **Media upload**: XHR-based (not fetch) for progress bar support.

### Auth (JWT RS256)

- Access token (8h): stored in JS-readable cookie for middleware + client API calls
- Refresh token (30d or 1d): HttpOnly cookie managed by FastAPI
- Logout: blacklists access token JTI in Redis (TTL = remaining lifetime), revokes refresh token
- Account lockout: 5 failed attempts → 15min lockout (Redis-backed)
- `require_admin` FastAPI dependency enforces `role in (admin, super_admin)`

### Redis Key Namespaces

```
cache:{key}              → API response cache (scanned/invalidated by pattern, e.g. "prompts:*")
token_blacklist:{jti}    → logged-out access tokens
login_attempts:{email}   → failed login counter (TTL = lockout window)
account_locked:{email}   → lockout flag (TTL = 15 min)
refresh_token:{jti}      → refresh token rotation store
```

### Database Features

- PostgreSQL tsvector FTS with unaccent, GIN index, DB trigger for `search_vector` column (not written by ORM)
- Prompt ↔ Tag many-to-many via `prompt_tags` table
- `OutputType` enum: image, video, text, logo, poster
- `PromptStatus` enum: draft, published, unpublished

### Caching Strategy

- List/detail responses cached in Redis with 5-minute TTL
- Cache keys derived from canonical request params (sha256 hash for list)
- Any write op (create/update/delete/publish/unpublish) invalidates `prompts:*` pattern
- Redis unavailable → silent fallthrough to DB (cache is best-effort)

### E2E Tests (Playwright)

Three test suites in `apps/web/e2e/`: `public.spec.ts`, `admin.spec.ts`, `auth.spec.ts`. Run against `PLAYWRIGHT_BASE_URL` or localhost:3000. Two projects: `chromium` (desktop) and `mobile` (Pixel 5, public tests only).
