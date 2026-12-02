.DEFAULT_GOAL := help
.PHONY: help install setup env dev dev-server dev-web build lint typecheck \
        db-create db-generate db-migrate db-deploy db-seed db-reset db-studio clean \
        create-admin import prod-seed prod-create-admin prod-import prod-logs

DB_HOST ?= 127.0.0.1
DB_PORT ?= 3306
DB_USER ?= root
DB_PASS ?= 1234
DB_NAME ?= learn_mern_poultry

APP_CONTAINER ?= mern-poultry
# Order of the SPMS import scripts
IMPORTS := treatments pakan telur populasi sampling

# Asks for ADMIN_EMAIL / ADMIN_PASSWORD when not given, so the password can stay out of shell history
define ask_admin
if [ -z "$$ADMIN_EMAIL" ]; then printf 'Admin email: '; read -r ADMIN_EMAIL; fi; \
if [ -z "$$ADMIN_PASSWORD" ]; then printf 'Admin password (min 8): '; stty -echo; read -r ADMIN_PASSWORD; stty echo; echo; fi; \
export ADMIN_EMAIL ADMIN_PASSWORD
endef

help: ## Show this list of commands
	@grep -E '^[a-zA-Z_%-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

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

create-admin: ## Create an admin or reset their password (run db-seed first)
	@$(ask_admin); pnpm --filter server db:create-admin

import: ## Import all SPMS data (create the users first)
	@set -e; for x in $(IMPORTS); do pnpm --filter server db:import-$$x; done

import-%: ## One SPMS import: make import-pakan
	pnpm --filter server db:import-$*

prod-seed: ## [VPS] Sync roles & permissions in the app container
	docker exec $(APP_CONTAINER) node dist/db/seed.js

prod-create-admin: ## [VPS] Create an admin or reset their password
	@$(ask_admin); docker exec -e ADMIN_EMAIL -e ADMIN_PASSWORD $(APP_CONTAINER) node dist/db/create-admin.js

prod-import: ## [VPS] Import all SPMS data (back up and create the users first)
	@set -e; for x in $(IMPORTS); do docker exec $(APP_CONTAINER) node dist/db/import-spms-$$x.js; done

prod-logs: ## [VPS] Follow the app container logs
	docker logs -f --tail 100 $(APP_CONTAINER)

db-reset: ## Reset the database (DELETES ALL DATA)
	pnpm --filter server exec prisma migrate reset

db-studio: ## Open Prisma Studio
	pnpm db:studio

clean: ## Remove node_modules, dist, and the generated Prisma client
	rm -rf node_modules apps/*/node_modules packages/*/node_modules apps/*/dist apps/server/src/generated
