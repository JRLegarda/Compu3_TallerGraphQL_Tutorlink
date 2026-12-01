# ---------- Etapa 1: build ----------
FROM node:22-slim AS build
WORKDIR /app
RUN npm install -g pnpm@12.15.0

# Primero los manifiestos para aprovechar la caché de capas
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build && pnpm prune --prod

# ---------- Etapa 2: runtime ----------
FROM node:22-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

EXPOSE 9000
USER node
CMD ["node", "dist/main.js"]
