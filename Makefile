# ── PromptVault — Makefile ────────────────────────────────────────────────
# Requires: Docker Desktop, GNU Make (or nmake on Windows)
#
# Windows users: install Make via `winget install GnuWin32.Make`
# or use `docker compose` commands directly (see comments below each target).

COMPOSE      = docker compose
API_SERVICE  = api
WEB_SERVICE  = web

.PHONY: help dev down clean logs \
        migrate migrate-create seed \
        test test-cov \
        shell-api shell-db \
        build build-api build-web

# ── Default target ────────────────────────────────────────────────────────
help:
	@echo ""
	@echo "  PromptVault — available targets"
	@echo ""
	@echo "  make dev            Start all 4 services (postgres, redis, api, web)"
	@echo "  make down           Stop and remove containers (keeps volumes)"
	@echo "  make clean          Stop, remove containers AND volumes"
	@echo "  make logs           Tail logs from all services"
	@echo ""
	@echo "  make migrate        Run: alembic upgrade head  (inside api container)"
	@echo "  make migrate-create msg='description'  Create new migration file"
	@echo "  make seed           Run seed script (admin account + sample prompts)"
	@echo "  make setup-r2       Configure Cloudflare R2 bucket (run once)"
	@echo ""
	@echo "  make test           Run pytest inside api container"
	@echo "  make test-cov       Run pytest with coverage report"
	@echo ""
	@echo "  make shell-api      Open bash shell inside api container"
	@echo "  make shell-db       Open psql shell inside postgres container"
	@echo "  make build          Rebuild all images"
	@echo ""

# ── Core lifecycle ────────────────────────────────────────────────────────

## Start all 4 services with hot-reload
dev:
	@echo "Starting PromptVault (postgres + redis + api + web)..."
	$(COMPOSE) up --build -d
	@echo ""
	@echo "  API  → http://localhost:8000"
	@echo "  Docs → http://localhost:8000/docs"
	@echo "  Web  → http://localhost:3000"
	@echo ""
	@echo "Run 'make logs' to tail service output."

## Stop containers, keep volumes
down:
	$(COMPOSE) down

## Stop containers AND remove volumes (full reset)
clean:
	$(COMPOSE) down -v --remove-orphans
	@echo "All containers and volumes removed."

## Tail logs from all services (Ctrl+C to exit)
logs:
	$(COMPOSE) logs -f

# ── Database ──────────────────────────────────────────────────────────────

## Apply all pending Alembic migrations
migrate:
	$(COMPOSE) exec $(API_SERVICE) alembic upgrade head

## Create a new migration file (usage: make migrate-create msg="add users table")
migrate-create:
	$(COMPOSE) exec $(API_SERVICE) alembic revision --autogenerate -m "$(msg)"

## Seed the database with admin account + sample data
seed:
	$(COMPOSE) exec $(API_SERVICE) python -m scripts.seed

## Configure Cloudflare R2 bucket (run once: creates bucket, applies CORS, verifies folders)
setup-r2:
	$(COMPOSE) exec $(API_SERVICE) python -m scripts.setup_r2

# ── Testing ───────────────────────────────────────────────────────────────

## Run pytest (single pass, no watch mode)
test:
	$(COMPOSE) exec $(API_SERVICE) python -m pytest tests/ -v

## Run pytest with HTML coverage report
test-cov:
	$(COMPOSE) exec $(API_SERVICE) python -m pytest tests/ -v \
		--cov=api --cov-report=term-missing --cov-report=html:htmlcov
	@echo "Coverage report: apps/api/htmlcov/index.html"

# ── Shells ────────────────────────────────────────────────────────────────

## Open bash inside the api container
shell-api:
	$(COMPOSE) exec $(API_SERVICE) bash

## Open psql inside the postgres container
shell-db:
	$(COMPOSE) exec postgres psql -U $${POSTGRES_USER:-postgres} -d $${POSTGRES_DB:-promptvault}

# ── Build ─────────────────────────────────────────────────────────────────

## Rebuild all Docker images (no cache)
build:
	$(COMPOSE) build --no-cache

build-api:
	$(COMPOSE) build --no-cache $(API_SERVICE)

build-web:
	$(COMPOSE) build --no-cache $(WEB_SERVICE)
