FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY lib/ ./lib/
COPY scripts/ ./scripts/
COPY artifacts/api-server/package.json ./artifacts/api-server/
COPY artifacts/snapquest-pro/package.json ./artifacts/snapquest-pro/

RUN pnpm install --frozen-lockfile

# ── Stage 1: build libs ──────────────────────────────────────────────────────
FROM base AS libs-builder
COPY lib/ ./lib/
RUN pnpm --filter @workspace/db run build 2>/dev/null || true
RUN pnpm --filter @workspace/api-zod run build 2>/dev/null || true
RUN pnpm --filter @workspace/api-client-react run build 2>/dev/null || true

# ── Stage 2: build frontend ──────────────────────────────────────────────────
FROM libs-builder AS frontend-builder
COPY artifacts/snapquest-pro/ ./artifacts/snapquest-pro/
RUN pnpm --filter @workspace/snapquest-pro exec vite build --config vite.config.prod.ts

# ── Stage 3: build API server ────────────────────────────────────────────────
FROM libs-builder AS api-builder
COPY artifacts/api-server/ ./artifacts/api-server/
RUN pnpm --filter @workspace/api-server run build

# ── Stage 4: production image ─────────────────────────────────────────────────
FROM node:22-alpine AS runner
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

ENV NODE_ENV=production

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY lib/ ./lib/
COPY artifacts/api-server/package.json ./artifacts/api-server/
COPY artifacts/snapquest-pro/package.json ./artifacts/snapquest-pro/

RUN pnpm install --prod --frozen-lockfile

COPY --from=api-builder /app/artifacts/api-server/dist ./artifacts/api-server/dist
COPY --from=frontend-builder /app/artifacts/snapquest-pro/dist/public ./artifacts/snapquest-pro/dist/public

EXPOSE 8080
CMD ["node", "--enable-source-maps", "./artifacts/api-server/dist/index.mjs"]
