.DEFAULT_GOAL := help
.PHONY: help install setup env dev dev-server dev-web build lint typecheck \
        db-create db-generate db-migrate db-deploy db-seed db-reset db-studio clean

DB_HOST ?= 127.0.0.1
DB_PORT ?= 3306
DB_USER ?= root
DB_PASS ?= 1234
DB_NAME ?= learn_mern_poultry

help: ## Show this list of commands
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

install: ## Install all dependencies (pnpm)
	pnpm install

env: ## Copy .env.example to .env if .env is missing
	@test -f apps/server/.env || cp apps/server/.env.example apps/server/.env
	@grep -q '^SESSION_SECRET=.' apps/server/.env || printf '\nSESSION_SECRET=%s\n' "$$(openssl rand -hex 32)" >> apps/server/.env
	@test -f apps/web/.env || cp apps/web/.env.example apps/web/.env
	@echo ".env ready"

setup: install env db-create db-migrate db-seed ## First-time setup: install, env, create DB, migrate, seed

dev: ## Run server and web together
	pnpm dev

dev-server: ## Run the server only
	pnpm dev:server

dev-web: ## Run the web app only
	pnpm dev:web

build: ## Build every app
	pnpm build

lint: ## Lint every app
	pnpm lint

typecheck: ## Type-check every app
	pnpm --filter server exec tsc --noEmit
	pnpm --filter web exec tsc -b

db-create: ## Create the MySQL database if it doesn't exist
	mysql -h$(DB_HOST) -P$(DB_PORT) -u$(DB_USER) -p$(DB_PASS) -e "CREATE DATABASE IF NOT EXISTS $(DB_NAME) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

db-generate: ## Generate the Prisma client
	pnpm db:generate

db-migrate: ## Create/apply migrations (dev). Usage: make db-migrate name=add_chicken
	pnpm --filter server exec prisma migrate dev $(if $(name),--name $(name),)

db-deploy: ## Apply migrations (production)
	pnpm --filter server exec prisma migrate deploy

db-seed: ## Sync static roles & permissions into the database
	pnpm db:seed

db-reset: ## Reset the database (DELETES ALL DATA)
	pnpm --filter server exec prisma migrate reset

db-studio: ## Open Prisma Studio
	pnpm db:studio

clean: ## Remove node_modules, dist, and the generated Prisma client
	rm -rf node_modules apps/*/node_modules packages/*/node_modules apps/*/dist apps/server/src/generated
