# syntax=docker/dockerfile:1
# Build context: /web (Coolify base directory = /web, Dockerfile = Dockerfile)
# Multi-stage: cached npm ci → Next standalone build → slim runtime with migrate-on-start

ARG NODE_VERSION=24

# -----------------------------------------------------------------------------
FROM node:${NODE_VERSION}-alpine AS base
RUN apk add --no-cache libc6-compat
WORKDIR /app

# -----------------------------------------------------------------------------
FROM base AS deps
COPY package.json package-lock.json ./
# Include devDependencies: Next build needs typescript, tailwind, drizzle-kit types, etc.
RUN npm ci

# -----------------------------------------------------------------------------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# next build collects page data and imports modules that parse process.env
# (src/lib/env.ts). Write throwaway placeholders for that step only — never as
# image ENV/ARG (so Coolify build-args with real secrets are not required and
# are not baked into layers). No NEXT_PUBLIC_* vars today; all secrets stay
# runtime-only on the runner stage.
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

RUN printf '%s\n' \
      'DATABASE_URL=postgres://build:build@127.0.0.1:5432/build' \
      'S3_ENDPOINT=http://127.0.0.1:9000' \
      'S3_REGION=us-east-1' \
      'S3_ACCESS_KEY=build' \
      'S3_SECRET_KEY=build' \
      'S3_BUCKET=build' \
      'ADMIN_PASSWORD=build-password' \
      'SESSION_SECRET=build-only-session-secret-min-32-chars' \
      'OPENAI_API_KEY=' \
      'OPENAI_MODEL=gpt-5.4-mini' \
      'STORAGE_ORPHAN_HOURS=24' \
      > .env.production.local \
  && npm run build \
  && rm -f .env.production.local

# -----------------------------------------------------------------------------
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

# Standalone server + static assets
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# sharp is serverExternalPackages — not traced into standalone; copy native bits
COPY --from=builder /app/node_modules/sharp ./node_modules/sharp
COPY --from=builder /app/node_modules/@img ./node_modules/@img

# Migrations run at container start (needs DB); never at image build.
# drizzle-orm + postgres are not always in the standalone trace (migrate is
# separate from the Next server graph); both packages have no runtime deps.
COPY --from=builder /app/node_modules/drizzle-orm ./node_modules/drizzle-orm
COPY --from=builder /app/node_modules/postgres ./node_modules/postgres
COPY --from=builder /app/drizzle ./drizzle
COPY --from=builder /app/scripts/migrate.mjs ./scripts/migrate.mjs
COPY --from=builder /app/docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh

USER nextjs

EXPOSE 3000

ENTRYPOINT ["./docker-entrypoint.sh"]
