# syntax=docker/dockerfile:1
# Multi-arch: build for the OCI VM with `docker buildx build --platform linux/arm64 --target runner .`

FROM node:24-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN corepack enable && corepack prepare pnpm@11.7.0 --activate

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store pnpm install --frozen-lockfile

# ---- local development (bind-mounted source) ----
FROM deps AS dev
COPY . .
EXPOSE 3000
CMD ["pnpm", "dev", "--hostname", "0.0.0.0"]

# ---- production build ----
FROM deps AS builder
COPY . .
RUN mkdir -p /app/public
# Cloud name is public and gets inlined into the client bundle at build time.
ARG NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=""
# Build-only placeholders: modules are imported during `next build`, real values come at runtime.
ENV NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=$NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME \
    SKIP_ENV_VALIDATION=1 \
    BETTER_AUTH_SECRET=build-time-placeholder-never-used-at-runtime \
    BETTER_AUTH_URL=http://localhost:3000
RUN pnpm build

# ---- one-shot migrations + seed (has dev deps: tsx) ----
FROM deps AS tools
COPY tsconfig.json ./
COPY drizzle ./drizzle
COPY scripts ./scripts
COPY src/lib ./src/lib
COPY src/server/db ./src/server/db
CMD ["sh", "-c", "node_modules/.bin/tsx scripts/migrate.ts && node_modules/.bin/tsx scripts/seed.ts"]

# ---- minimal runtime ----
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null || exit 1
CMD ["node", "server.js"]
