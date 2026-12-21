# syntax=docker/dockerfile:1
FROM node:22-slim AS dependencies
WORKDIR /app
RUN npm install --global pnpm@11.17.0 --no-audit --no-fund && npm cache clean --force
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/bff/package.json apps/bff/
COPY packages/core/package.json packages/core/
RUN pnpm install --frozen-lockfile --prod --filter @fiets/bff... && rm -rf /root/.local/share/pnpm /root/.cache

FROM node:22-slim
ENV NODE_ENV=production PORT=10000 FIETS_DATA_DIR=/tmp/fiets-data
WORKDIR /app
COPY --from=dependencies /app ./
COPY packages/core/src packages/core/src
COPY apps/bff/src apps/bff/src
USER node
EXPOSE 10000
CMD ["node", "apps/bff/src/server.ts"]
