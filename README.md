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
| Sprint 1 — Setup & Foundation | 🔄 In Progress | Local dev stack, DB schema, auth |
| Sprint 2 — Core API + Public UI | ⏳ Pending | Search, browse, copy prompts |
| Sprint 3 — Admin Dashboard | ⏳ Pending | CRUD prompts, upload media |
| Sprint 4 — Search, Polish & Deploy | ⏳ Pending | Production live |

## Task Completion

| Task | Description | Status |
|---|---|---|
| T-01 | Project structure (monorepo, Next.js, Tailwind, Husky) | ✅ |
| T-02 | FastAPI structure + Pydantic v2 + Swagger | ✅ |
| T-03 | PostgreSQL schema + Alembic migrations | ⏳ |
| T-04 | JWT Auth (login/refresh/logout) | ✅ |
| T-05 | Redis + Docker Compose | ✅ |
| T-06 | Cloudflare R2 upload helper | ✅ |
| T-07 | Admin login page (Next.js) + middleware | ✅ |
| T-08 | CI/CD — GitHub Actions (ci.yml + cd.yml) | ✅ |
