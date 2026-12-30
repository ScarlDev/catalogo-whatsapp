# Etapa 1: Dependencias
FROM docker.io/library/node:22-alpine AS deps
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# Etapa 2: Build de producción
FROM docker.io/library/node:22-alpine AS builder
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
RUN npx prisma generate
RUN npm run build

# Etapa 3: Imagen final liviana (standalone)
FROM docker.io/library/node:22-alpine AS runner
RUN apk add --no-cache openssl wget
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME="0.0.0.0"
ENV PORT=3000

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

# Prisma CLI disponible para ejecutar migraciones en producción (prisma migrate deploy)
RUN npm install -g prisma@6.19.3 && npm cache clean --force

COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/scripts/crear-superadmin.js ./scripts/crear-superadmin.js
COPY --from=builder /app/scripts/seed-demo-prod.js ./scripts/seed-demo-prod.js
COPY --from=builder /app/scripts/check-prod-env.js ./scripts/check-prod-env.js
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/bcryptjs ./node_modules/bcryptjs
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "server.js"]

FROM runner AS heroku-release
CMD ["prisma", "migrate", "deploy"]

FROM runner AS web
