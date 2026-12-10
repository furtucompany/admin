# syntax=docker/dockerfile:1.7
# Furtu admin: production image for a VPS (static SPA served by Caddy on $PORT, 80 by default).
# AletCloud app hosting does not use this file: it builds with buildpacks and runs `npm start`.
#
#   docker build -t furtu-admin .
#   docker run -p 8080:80 furtu-admin
#
# VITE_* values are compiled into the bundle, so they are build args, not runtime env.
# The defaults are the live AletCloud addresses; pass others for a custom domain:
#   docker build -t furtu-admin --build-arg VITE_API_URL=https://api.example.com --build-arg VITE_WEB_URL=https://example.com .

ARG NODE_VERSION=24-alpine

FROM node:${NODE_VERSION} AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
ARG VITE_API_URL=https://furtu-api.app.aletcloud.com
ARG VITE_WEB_URL=https://furtuweb.app.aletcloud.com
ENV VITE_API_URL=${VITE_API_URL} \
    VITE_WEB_URL=${VITE_WEB_URL}
RUN npm run build

FROM caddy:2-alpine AS runner
# CSP defaults: the API and website this build talks to, and the object storage host.
ARG VITE_API_URL=https://furtu-api.app.aletcloud.com
ARG VITE_WEB_URL=https://furtuweb.app.aletcloud.com
ARG STORAGE_ORIGIN=https://s3.aletcloud.com
ENV API_ORIGIN=${VITE_API_URL} \
    WEB_ORIGIN=${VITE_WEB_URL} \
    STORAGE_ORIGIN=${STORAGE_ORIGIN}
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT:-80}/healthz" >/dev/null || exit 1
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
