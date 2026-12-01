# 🐔 MERN Poultry

A **pnpm** monorepo, written entirely in **TypeScript**:

- **Backend:** Express 5, Prisma 7, and MySQL
- **Frontend:** React 19, Vite, Tailwind v4, and shadcn/ui (Radix)

## Tech stack

| Layer | Library |
| --- | --- |
| Monorepo | pnpm workspaces, concurrently, Make |
| Server | Express 5, Prisma 7 (`@prisma/adapter-mariadb`), Zod, Helmet, CORS, Morgan, tsx |
| Database | MySQL 8 |
| Web | React 19, Vite, Tailwind CSS v4, shadcn/ui (radix-nova), TanStack Query, Axios, Sonner, lucide-react |

## Folder structure

```
mern-poultry/
├── apps/
│   ├── server/
│   │   ├── prisma/              # schema.prisma and migrations
│   │   ├── prisma.config.ts
│   │   └── src/
│   │       ├── config/env.ts    # .env validation (Zod)
│   │       ├── lib/prisma.ts    # Prisma client + MySQL adapter
│   │       ├── middlewares/     # error handler, 404
│   │       ├── docs/openapi.ts  # OpenAPI spec (Swagger)
│   │       ├── routes/          # /api/health, /api/users
│   │       ├── schemas/         # Zod schemas (validation + docs)
│   │       ├── app.ts
│   │       └── index.ts
│   └── web/
│       ├── components.json      # shadcn config
│       └── src/
│           ├── components/ui/   # shadcn components
│           ├── lib/             # api client (axios), utils
│           ├── App.tsx
│           └── main.tsx
├── packages/                    # shared packages (later)
├── Makefile
└── pnpm-workspace.yaml
```

## Requirements

- Node.js ≥ 20
- pnpm ≥ 10
- MySQL 8 (local or Docker)

## Quick start

```bash
make setup   # pnpm install + copy .env + create the database + migrate
make dev     # server http://localhost:4000, web http://localhost:5173
```

Or by hand:

```bash
pnpm install
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env
pnpm db:migrate
pnpm dev
```

## Environment variables

**`apps/server/.env`**

| Variable | Example |
| --- | --- |
| `PORT` | `4000` |
| `CORS_ORIGIN` | `http://localhost:5173` |
| `DATABASE_URL` | `mysql://root:1234@127.0.0.1:3306/learn_mern_poultry` |
| `DATABASE_HOST` / `PORT` / `USER` / `PASSWORD` / `NAME` | used by the Prisma adapter at runtime |

**`apps/web/.env`**

| Variable | Example |
| --- | --- |
| `VITE_API_URL` | `/api` |
| `VITE_PROXY_TARGET` | `http://localhost:4000` |

> If MySQL runs in Docker, use `127.0.0.1` instead of `localhost` so the connection goes over TCP rather than a socket.

## Make commands

Run `make help` for the full list.

| Command | What it does |
| --- | --- |
| `make setup` | First-time setup |
| `make dev` | Run server and web |
| `make build` | Build every app |
| `make typecheck` | Type-check every app |
| `make db-create` | Create the database |
| `make db-migrate name=xxx` | Create/apply a migration |
| `make db-deploy` | Apply migrations (production) |
| `make db-reset` | Reset the database (deletes all data) |
| `make db-studio` | Prisma Studio |
| `make clean` | Remove node_modules, dist, generated |

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | API and database status |
| GET | `/api/users` | List users |
| POST | `/api/users` | Create a user `{ email, name? }` |
| GET | `/api/docs` | Swagger UI (interactive API docs and "Try it out") |
| GET | `/api/docs.json` | Raw OpenAPI 3.1 spec |

The spec is generated from the Zod schemas in `apps/server/src/schemas/` by
[`@asteasolutions/zod-to-openapi`](https://github.com/asteasolutions/zod-to-openapi).
When you add an endpoint, register it in `apps/server/src/docs/openapi.ts`.

## Adding a shadcn component

```bash
cd apps/web
pnpm dlx shadcn@latest add dialog table form
```
