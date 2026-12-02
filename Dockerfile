# Satu image: Express melayani API (/api) sekaligus hasil build web.
FROM node:22-slim AS base
# openssl dibutuhkan Prisma
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
RUN corepack enable
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
# Dummy: "prisma generate" butuh variabel ini, tapi tidak konek ke DB
ARG DATABASE_URL=mysql://build:build@127.0.0.1:3306/build

FROM base AS web
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --filter web
COPY apps/web apps/web
RUN VITE_API_URL=/api pnpm --filter web build

FROM base AS runtime
COPY apps/server/package.json apps/server/prisma.config.ts apps/server/
COPY apps/server/prisma apps/server/prisma
# Dev dependencies ikut dipasang: Prisma CLI dipakai untuk migrate saat start
RUN pnpm install --frozen-lockfile --filter server
COPY apps/server/tsconfig.json apps/server/
COPY apps/server/src apps/server/src
RUN pnpm --filter server prisma:generate && pnpm --filter server build
COPY --from=web /app/apps/web/dist /app/web

ENV NODE_ENV=production PORT=4000 WEB_DIR=/app/web UPLOAD_DIR=/app/uploads
WORKDIR /app/apps/server
EXPOSE 4000
# Migrasi + sinkron role/permission (idempotent), lalu jalankan server
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && node dist/db/seed.js && exec node dist/index.js"]
