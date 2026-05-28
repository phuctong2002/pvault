# PromptVault — AI Prompt Library

Nền tảng web tập trung cho phép người dùng khám phá, tìm kiếm và sử dụng các prompt AI chất lượng cao để tạo ra image, video, text, logo và poster.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router) · TypeScript strict · TailwindCSS · shadcn/ui |
| Backend | Python FastAPI · Pydantic v2 · SQLAlchemy 2.x async |
| Database | PostgreSQL 15 |
| Cache | Redis 7 |
| Storage | Cloudflare R2 (S3-compatible) |

## Monorepo Structure

```
promptvault/
├── apps/
│   ├── web/          # Next.js 14 frontend
│   └── api/          # FastAPI backend
├── docker-compose.yml
├── Makefile
├── .env.example      # Root env vars (docker-compose)
└── .husky/
    └── pre-commit    # lint-staged + type-check
```

## Quick Start

### Prerequisites
- Docker Desktop
- Node.js 20+
- Python 3.11+
- GNU Make

### 1. Clone & configure

```bash
git clone <repo-url>
cd promptvault

# Root env (docker-compose ports, DB credentials)
cp .env.example .env

# API secrets (JWT keys, R2 credentials)
cp apps/api/.env.example apps/api/.env
# → Edit apps/api/.env: fill in RS256 keys and R2 credentials

# Web env
cp apps/web/.env.example apps/web/.env.local
```

### 2. Generate RS256 key pair (first time only)

```bash
openssl genrsa -out private.pem 2048
openssl rsa -in private.pem -pubout -out public.pem
# Paste PEM content into apps/api/.env (replace \n with literal newlines)
```

### 3. Start all services

```bash
make dev
# → postgres:5432  redis:6379  api:8000  web:3000
```

### 4. Run migrations & seed

```bash
make migrate    # alembic upgrade head
make seed       # creates admin account + 5 sample prompts
```

### 5. Setup Cloudflare R2 (once)

```bash
make setup-r2   # creates bucket, applies CORS, verifies folders
```

## Development

| Command | Description |
|---|---|
| `make dev` | Start all 4 services |
| `make logs` | Tail service logs |
| `make migrate` | Run DB migrations |
| `make seed` | Seed sample data |
| `make test` | Run pytest (API) |
| `make test-cov` | pytest + coverage report |
| `make shell-api` | bash inside API container |
| `make shell-db` | psql inside Postgres container |
| `make down` | Stop containers |
| `make clean` | Stop + remove volumes |

## Running without Docker

**API:**
```bash
cd apps/api
pip install -r requirements.txt
cp .env.example .env   # fill in values
uvicorn main:app --reload
# → http://localhost:8000/docs
```

**Web:**
```bash
cd apps/web
npm install
cp .env.example .env.local
npm run dev
# → http://localhost:3000
```

## API Documentation

Swagger UI available at `http://localhost:8000/docs` when the API is running.

## Sprint Progress

| Sprint | Status | Deliverable |
|---|---|---|
| Sprint 1 — Setup & Foundation | ✅ Done | Local dev stack, DB schema, auth, rate limiting, prompt & tag API |
| Sprint 2 — Core API + Public UI | ✅ Done | Search, browse, copy prompts |
| Sprint 3 — Admin Dashboard | ✅ Done | CRUD prompts, upload media, tag manager, audit log |
| Sprint 4 — Search, Polish & Deploy | ✅ Done | FTS, Redis cache, SEO, security headers, E2E tests, deploy config |

## Task Completion

### Sprint 1 — Setup & Foundation

| Task | Description | Status |
|---|---|---|
| T-01 | Project structure (monorepo, Next.js 14, Tailwind, Husky) | ✅ Done |
| T-02 | FastAPI structure + Pydantic v2 + Swagger (`GET /health`) | ✅ Done |
| T-03 | PostgreSQL schema + Alembic migrations + seed data | ✅ Done |
| T-04 | JWT Auth RS256 — login / refresh / logout + account lockout | ✅ Done |
| T-05 | Redis + Docker Compose (4 services) + Makefile | ✅ Done |
| T-06 | Cloudflare R2 client — upload / delete / presigned URL | ✅ Done |
| T-07 | Admin login page (Next.js) + `middleware.ts` route guard | ✅ Done |
| T-08 | CI/CD — GitHub Actions (lint → test → build → deploy) | ✅ Done |
| T-09 | Rate limiting — Slowapi + Redis, 429 + `Retry-After` header | ✅ Done |

### Sprint 2 — Core API + Public UI

| Task | Description | Status |
|---|---|---|
| T-10 | CRUD API: Prompts (6 endpoints, audit log, R2 cleanup) | ✅ Done |
| T-11 | CRUD API: Tags + Media Upload (MIME detect, resize, ffmpeg thumb) | ✅ Done |
| T-12 | Layout + Component library (Header, Footer, PromptCard, badges, Skeleton) | ✅ Done |
| T-13 | Prompt list page — SSR + pagination + SEO | ✅ Done |
| T-14 | Filter by tag + output type (URL params, debounce 300ms) | ✅ Done |
| T-15 | Search — ILIKE, debounce, combined with filters | ✅ Done |
| T-16 | Prompt detail page — dynamic by output type, lightbox, related | ✅ Done |
| T-17 | Homepage Hero + featured prompts + output-type quick links | ✅ Done |

### Sprint 3 — Admin Dashboard

| Task | Description | Status |
|---|---|---|
| T-18 | Admin layout — collapsible sidebar, top bar, logout | ✅ Done |
| T-19 | Admin prompt list — table, optimistic status toggle, delete confirm | ✅ Done |
| T-20 | PromptForm (static fields) — React Hook Form + Zod validation | ✅ Done |
| T-21 | PromptForm dynamic fields per output_type (negative prompt, temperature…) | ✅ Done |
| T-22 | MediaUpload — drag-and-drop, XHR progress bar, preview, delete | ✅ Done |
| T-23 | Tag manager UI — create / inline-edit / delete with confirm | ✅ Done |
| T-24 | Preview modal — public-facing preview + one-click publish | ✅ Done |
| T-25 | Audit log viewer — action filter, colour badges, pagination | ✅ Done |
| T-26 | Error boundary + loading skeleton for admin routes | ✅ Done |

### Sprint 4 — Search, Polish & Deploy

| Task | Description | Status |
|---|---|---|
| T-27 | Redis cache — list (TTL 5min) + detail (TTL 5min), auto-invalidate on writes | ✅ Done |
| T-28 | PostgreSQL tsvector FTS — unaccent, GIN index, trigger, backfill, ts_rank | ✅ Done |
| T-29 | Facets in search response — output_type counts alongside paginated results | ✅ Done |
| T-30 | SEO — dynamic sitemap.xml, robots.txt, JSON-LD Article, OG + Twitter cards | ✅ Done |
| T-31 | Security headers — CSP, HSTS, X-Frame-Options (Next.js + FastAPI middleware) | ✅ Done |
| T-32 | Bundle analyzer — `@next/bundle-analyzer`, `npm run analyze` script | ✅ Done |
| T-33 | Playwright E2E — 3 test suites: public flow, admin flow, auth flow | ✅ Done |
| T-34 | Deploy config — `railway.toml` (auto-migrate + health check), `vercel.json` | ✅ Done |
