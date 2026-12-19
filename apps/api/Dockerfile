FROM node:22-alpine AS base
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@12.29.0 --activate

COPY pnpm-workspace.yaml package.json pnpm-lock.yaml* .npmrc ./
COPY tsconfig.base.json ./
COPY packages/shared-types/package.json packages/shared-types/
COPY packages/contracts/package.json packages/contracts/
COPY packages/validation/package.json packages/validation/
COPY apps/api/package.json apps/api/

RUN pnpm install --frozen-lockfile --filter @smart-note/api...

COPY packages ./packages
COPY apps/api ./apps/api

RUN pnpm --filter "./packages/*" build
RUN pnpm --filter @smart-note/api db:generate
RUN pnpm --filter @smart-note/api build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/packages ./packages
COPY --from=base /app/apps/api/dist ./apps/api/dist
COPY --from=base /app/apps/api/package.json ./apps/api/package.json
COPY --from=base /app/apps/api/prisma ./apps/api/prisma

EXPOSE 4000
CMD ["node", "apps/api/dist/server.js"]
