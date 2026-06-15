# ── Etapa 1: Instalar dependencias ───────────────────────────────────────────
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate
WORKDIR /app

COPY package.json pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY packages/shared/package.json  ./packages/shared/
COPY packages/web/package.json     ./packages/web/
# Mobile no es necesario para el build de web, pero pnpm workspace lo requiere
COPY packages/mobile/package.json  ./packages/mobile/

RUN pnpm install --frozen-lockfile

# ── Etapa 2: Build ────────────────────────────────────────────────────────────
FROM node:22-alpine AS builder
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate
WORKDIR /app

COPY --from=deps /app/node_modules             ./node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules
COPY --from=deps /app/packages/web/node_modules    ./packages/web/node_modules

COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm turbo build --filter=@logyx/web

# ── Etapa 3: Runner (imagen mínima de producción) ─────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser  --system --uid 1001 nextjs

# Next.js standalone output incluye solo lo necesario para correr el servidor
COPY --from=builder --chown=nextjs:nodejs /app/packages/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/packages/web/.next/static      ./packages/web/.next/static
COPY --from=builder --chown=nextjs:nodejs /app/packages/web/public            ./packages/web/public

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

CMD ["node", "packages/web/server.js"]
