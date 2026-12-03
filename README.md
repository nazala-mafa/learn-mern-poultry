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
│   │       ├── constants/       # static roles & permissions mappers
│   │       ├── db/seed.ts       # syncs static roles & permissions to DB
│   │       ├── docs/openapi.ts  # OpenAPI spec (Swagger)
│   │       ├── lib/prisma.ts    # Prisma client + MySQL adapter
│   │       ├── mappers/         # DTO mappers (user, role)
│   │       ├── middlewares/     # error handler, 404
│   │       ├── routes/          # /api/health, /users, /uploads, /roles, /permissions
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

To log in to the web app, create an administrator (see below).

## Seed, admin and SPMS import

Run them in this order.

| Step | Local | VPS (production) |
| --- | --- | --- |
| 1. Sync roles & permissions | `make db-seed` | `make prod-seed` (also runs on every container start) |
| 2. Create an administrator | `make create-admin` | `make prod-create-admin` |
| 3. Add the other users | web app, **Users** menu | web app, **Users** menu |
| 4. Import the SPMS data | `make import` | `make prod-import` |

- **Create the users before importing.** History is linked to users by email. Unmatched records are left without a user, and re-running the import does not fill them in, because existing records are skipped.
- `create-admin` asks for the email and password. Running it again for the same email resets the password.
- To reset any user's password, run `pnpm user:reset-password user@example.com`. It asks for the new password twice and leaves the roles alone. In production: `docker exec -it mern-poultry node dist/db/reset-password.js user@example.com`.
- `make import` runs `treatments`, `pakan`, `telur`, `populasi`, `sampling`. Run a single one with, for example, `make import-pakan`.
- The SPMS database (`SPMS_DATABASE_NAME`) must be on the same database server and readable by `DATABASE_USER`. It is only read. Uploaded files are not copied.
- Back up the application database before importing in production.

### Without Make on the VPS

```bash
docker exec mern-poultry node dist/db/seed.js

read -rsp 'Password: ' ADMIN_PASSWORD; echo; export ADMIN_PASSWORD
docker exec -e ADMIN_EMAIL=you@example.com -e ADMIN_PASSWORD mern-poultry node dist/db/create-admin.js
unset ADMIN_PASSWORD

for x in treatments pakan telur populasi sampling; do
  docker exec mern-poultry node dist/db/import-spms-$x.js || break
done
```

The `prod-*` targets need this `Makefile` on the VPS. Server setup is described in [docs/deployment.md](docs/deployment.md).

## Environment variables

**`apps/server/.env`**

| Variable | Example |
| --- | --- |
| `PORT` | `4000` |
| `CORS_ORIGIN` | `http://localhost:5173` |
| `DATABASE_URL` | `mysql://root:1234@127.0.0.1:3306/learn_mern_poultry` |
| `DATABASE_HOST` / `PORT` / `USER` / `PASSWORD` / `NAME` | used by the Prisma adapter at runtime |
| `SPMS_DATABASE_NAME` | `md25_spms` (strain data, read-only) |
| `SESSION_SECRET` | at least 32 random characters, signs the session cookie |
| `UPLOAD_DIR` | `uploads` |
| `UPLOAD_MAX_SIZE_MB` | `5` |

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
| `make db-seed` | Sync static roles & permissions to DB |
| `make create-admin` | Create an admin or reset their password |
| `make import` | Copy all SPMS data (safe to re-run) |
| `make import-<name>` | Copy one SPMS data set |
| `make prod-seed` / `prod-create-admin` / `prod-import` | The same inside the production container |
| `make prod-logs` | Follow the production container logs |
| `make db-reset` | Reset the database (deletes all data) |
| `make db-studio` | Prisma Studio |
| `make clean` | Remove node_modules, dist, generated |

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | API and database status |
| POST | `/api/auth/login`, `/api/auth/logout` | Log in `{ email, password }` / log out |
| GET | `/api/auth/me` | Logged in account, permissions and impersonator |
| POST | `/api/auth/impersonate/:id` | Act as another user (needs `user.impersonate`) |
| DELETE | `/api/auth/impersonate` | Return to your own account |
| GET | `/api/users?page=&perPage=&search=&sort=&order=&role=` | List users as `{ data, meta, summary }` |
| POST | `/api/users` | Create a user `{ email, name?, password, avatarUri?, roles? }` |
| GET | `/api/users/:id` | Get a user by id |
| GET | `/api/users/:id/permissions` | Effective permission codes for a user |
| PATCH | `/api/users/:id` | Update a user (partial) |
| DELETE | `/api/users/:id` | Delete a user |
| POST | `/api/uploads` | Upload a single file (`multipart/form-data`, field `file`) |
| GET | `/api/roles?page=&perPage=&search=&sort=&order=&permission=` | List static roles & their permissions as `{ data, meta, summary }` |
| GET | `/api/roles/:code` | Get a single role by code |
| GET | `/api/permissions` | List all static permissions |
| GET | `/api/master-kandang/strains` | List chicken strains from the SPMS database |
| GET | `/api/master-kandang/strains/:id/metrics` | Standard metrics of a strain per week of age |
| GET, POST | `/api/master-kandang/kandang` | List kandang / create (optionally generating flocks and pipa) |
| GET, PATCH | `/api/master-kandang/kandang/:id` | Kandang detail with flocks / update |
| POST | `/api/master-kandang/kandang/:id/flocks` | Add a flock |
| GET, PATCH | `/api/master-kandang/kandang/:id/flocks/:flockId` | Flock detail with pipa / rename |
| POST | `/api/master-kandang/kandang/:id/flocks/:flockId/pipas` | Add a pipa |
| PATCH, DELETE | `/api/master-kandang/kandang/:id/flocks/:flockId/pipas/:pipaId` | Update / delete a pipa |
| GET, POST | `/api/master-kandang/jenis-pakan`, `/api/master-kandang/jenis-treatment`, `/api/master-kandang/metode-treatment` | List / create master data `{ nama }` |
| GET, POST | `/api/master-kandang/customer-ayam-afkir?aktif=` | List / create `{ nama, telepon?, alamat?, catatan?, aktif? }` |
| PATCH, DELETE | the four master data paths above + `/:id` | Update / delete |
| GET | `/api/treatments?page=&perPage=&search=&sort=&order=&kandangId=` | Months that have treatments, per kandang |
| GET | `/api/treatments/calendar/:kandangId/:bulan` | Treatments of a kandang in one month (`YYYY-MM`) |
| POST | `/api/treatments` | Create a treatment task |
| PATCH, DELETE | `/api/treatments/:id` | Replace / delete a task |
| PATCH | `/api/treatments/:id/status` | Mark done or not done `{ selesai }` |
| GET, POST | `/api/sampling-bobot-ayam?kandangId=&dateStart=&dateEnd=` | List body weight samplings with uniformity / create |
| GET | `/api/sampling-bobot-ayam/draft?kandangId=&tanggal=` | Age and living birds of a day |
| GET, PUT, DELETE | `/api/sampling-bobot-ayam/:id` | Detail with weights / replace / delete |
| GET | `/api/docs` | Swagger UI (interactive API docs and "Try it out") |
| GET | `/api/docs.json` | Raw OpenAPI 3.1 spec |

The spec is generated from the Zod schemas in `apps/server/src/schemas/` by
[`@asteasolutions/zod-to-openapi`](https://github.com/asteasolutions/zod-to-openapi).
When you add an endpoint, register it in `apps/server/src/docs/openapi.ts`.

## PWA

The web app is installable. The service worker (`vite-plugin-pwa`, see `apps/web/vite.config.ts`) caches the app shell only, never `/api`, so data still needs a connection. After a deploy, open tabs get a "new version" toast with a reload button.

The service worker runs only in a production build (`pnpm --filter web build`, then `pnpm --filter web preview`), and needs HTTPS or `localhost`. The manifest is `apps/web/public/site.webmanifest`.

## Access control

Every endpoint except `/api/health`, `/api/auth/*` and `/api/docs*` needs a session, including reading uploaded files.

- Each route declares its permission with `requirePermission(...)` (`apps/server/src/middlewares/auth.ts`).
- Roles and their permissions live in `apps/server/src/constants/`; run `pnpm db:seed` after changing them.
- The web app hides menus, pages and actions with `useCan()` and the `permission` field in `apps/web/src/lib/routes.tsx`.
- A user cannot edit, delete or impersonate an account that has access they do not have.

## Documentation

- [API conventions](docs/api-conventions.md) (Indonesian): list response shape and pagination
- [UI guidelines](docs/ui-guidelines.md) (Indonesian): menu index pages, datatables, and add/edit modals

## Adding a shadcn component

```bash
cd apps/web
pnpm dlx shadcn@latest add dialog table form
```
