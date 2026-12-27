# ---- Build stage: compila el bundle de Angular con Node 22 ----
FROM node:22-alpine AS build
WORKDIR /app

# Primero las dependencias para aprovechar la caché de capas de Docker
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# El build de producción usa src/environments/environment.production.ts,
# que apunta el API a https://test-backend-8s8o.onrender.com
RUN npm run build

# ---- Runtime stage: nginx sirve el estático ----
FROM nginx:1.29-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --retries=3 --start-period=10s \
  CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]
