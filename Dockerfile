# syntax=docker/dockerfile:1.7
# One image for every target: VPS, Fly.io, Render, Railway, Kubernetes, Yandex Cloud, PS Cloud.

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Minimal deps for running migrations on start-up.
FROM node:22-alpine AS migrator
WORKDIR /m
RUN npm init -y >/dev/null && npm install --omit=dev drizzle-orm@0.45 postgres@4 >/dev/null

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
COPY --from=build --chown=app:app /app/drizzle ./drizzle
COPY --from=build --chown=app:app /app/scripts/migrate.mjs ./scripts/migrate.mjs
COPY --from=migrator --chown=app:app /m/node_modules ./migrate_modules
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
# Migrations are idempotent; running them on boot keeps deploys one-step.
CMD ["sh", "-c", "NODE_PATH=/app/migrate_modules node scripts/migrate.mjs && node server.js"]
