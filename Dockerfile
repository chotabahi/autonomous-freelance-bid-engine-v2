# Bid Engine API — Google Cloud Run
FROM node:24-bookworm-slim AS builder

RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json tsconfig.json ./
COPY lib ./lib
COPY artifacts/api-server ./artifacts/api-server
COPY artifacts/bid-engine ./artifacts/bid-engine

RUN pnpm install --frozen-lockfile --filter @workspace/api-server... --filter @workspace/bid-engine...
RUN pnpm --filter @workspace/api-server run build
# Same-origin API: web app calls /api on this host (no external VITE_API_BASE_URL)
ENV VITE_API_BASE_URL=
RUN pnpm --filter @workspace/bid-engine run build

FROM node:24-bookworm-slim AS runner

WORKDIR /app

ENV NODE_ENV=production

# API bundle + web dashboard static assets
COPY --from=builder /app/artifacts/api-server/dist ./dist
COPY --from=builder /app/artifacts/bid-engine/dist/public ./dist/public

EXPOSE 8080

CMD ["node", "--enable-source-maps", "./dist/index.mjs"]
