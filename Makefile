# Map Data: one-command local setup.
#   make all     -> install, start Postgres, load IBGE data, run every service
#   make help    -> list all targets

SHELL := /bin/bash
.DEFAULT_GOAL := help

PNPM ?= pnpm
COMPOSE ?= docker compose

API_PORT ?= 8000
WEB_PORT ?= 3000
DAGSTER_PORT ?= 3001

# Dagster keeps runs, events and schedules in Postgres (database "dagster"), so runs
# launched from the CLI (`make ingest`) also show up in the UI (`make dagster`).
export DAGSTER_HOME := $(CURDIR)/pipeline/dagster_home

# Run psql inside the Postgres container, using the credentials it was started with.
PSQL = $(COMPOSE) exec -T postgres sh -c

.PHONY: help all setup env install db db-init ingest dev api web dagster \
        test lint stop reset-db

help: ## Show this help
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z_-]+:.*## / {printf "  \033[1m%-10s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

all: setup db ingest dev ## Everything from scratch: install, database, data load, run all services

setup: env install ## Create missing .env files and install all dependencies

env: ## Create .env files from the examples (existing files are kept)
	@for dir in . backend pipeline; do \
		if [ ! -f $$dir/.env ]; then cp $$dir/.env.example $$dir/.env && echo "created $$dir/.env"; fi; \
	done
	@if [ ! -f frontend/.env.local ]; then cp frontend/.env.example frontend/.env.local && echo "created frontend/.env.local"; fi

install: ## Install backend, pipeline (uv) and frontend (pnpm) dependencies
	cd backend && uv sync
	cd pipeline && uv sync
	cd frontend && $(PNPM) install

db: ## Start Postgres and make sure databases and tables exist
	$(COMPOSE) up -d --wait
	@$(MAKE) --no-print-directory db-init

db-init: ## Create the "dagster" database and the indicator tables if missing (idempotent)
	@$(PSQL) 'psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB" -tAc "SELECT 1 FROM pg_database WHERE datname = '"'"'dagster'"'"'" | grep -q 1 \
		|| createdb -U "$$POSTGRES_USER" dagster && echo "database dagster ok"'
	@$(PSQL) 'for f in /docker-entrypoint-initdb.d/*.sql; do PGOPTIONS="-c client_min_messages=warning" psql -q -U "$$POSTGRES_USER" -d "$$POSTGRES_DB" -v ON_ERROR_STOP=1 -f "$$f"; done && echo "indicator tables ok"'

ingest: ## Run the Dagster job ibge_job (fetch IBGE series and load them into Postgres)
	cd pipeline && uv run dg launch --job ibge_job

dev: ## Run API, frontend and Dagster UI together (Ctrl+C stops all)
	@echo "API      http://localhost:$(API_PORT)/docs"
	@echo "Frontend http://localhost:$(WEB_PORT)"
	@echo "Dagster  http://localhost:$(DAGSTER_PORT)"
	@$(MAKE) --no-print-directory -j3 api web dagster

api: ## Run only the FastAPI backend
	cd backend && uv run fastapi dev app/main.py --port $(API_PORT)

web: ## Run only the Next.js frontend
	cd frontend && $(PNPM) dev --port $(WEB_PORT)

dagster: ## Run only the Dagster UI
	cd pipeline && uv run dg dev -p $(DAGSTER_PORT)

test: ## Run backend and pipeline tests
	cd backend && uv run pytest -q
	cd pipeline && uv run pytest -q

lint: ## Lint backend (ruff) and frontend (eslint + tsc)
	cd backend && uv run ruff check app tests && uv run ruff format --check app tests
	cd frontend && $(PNPM) lint && $(PNPM) exec tsc --noEmit

stop: ## Stop Postgres (data is kept)
	$(COMPOSE) down

reset-db: ## Delete the Postgres volume and all its data, then recreate it
	@read -p "This deletes all Postgres data. Continue? [y/N] " ans && [ "$$ans" = y ]
	$(COMPOSE) down -v
	@$(MAKE) --no-print-directory db
