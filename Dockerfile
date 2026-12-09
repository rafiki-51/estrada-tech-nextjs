# Imagen oficial Node.js 24.23.0, manifiesto linux/amd64 verificado.
FROM node:24.23.0-bookworm-slim@sha256:8e12e31d005d7c14673383bdc64449a483168ec397230792c493fce5c28013e8 AS base
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1

FROM base AS dependencies
ARG APP_BUILD_PROFILE
RUN case "$APP_BUILD_PROFILE" in public|review) ;; *) exit 1 ;; esac
COPY package.json package-lock.json ./
RUN --mount=type=cache,id=estrada-npm-${APP_BUILD_PROFILE},target=/root/.npm,sharing=locked \
    npm ci --include=dev --no-audit --no-fund

FROM base AS builder
ARG APP_ENV
ARG APP_BUILD_PROFILE
ARG APP_ORIGIN
ARG APP_SOURCE_REVISION
ENV APP_CONTAINER_BUILD=1
COPY --from=dependencies /app/node_modules ./node_modules
COPY Dockerfile .dockerignore package.json package-lock.json next.config.ts tsconfig.json eslint.config.mjs postcss.config.mjs build-context.json ./
COPY scripts/ ./scripts/
COPY tests/ ./tests/
COPY src/ ./src/
COPY public/ ./public/
RUN APP_ENV="$APP_ENV" APP_BUILD_PROFILE="$APP_BUILD_PROFILE" APP_ORIGIN="$APP_ORIGIN" \
    APP_SOURCE_REVISION="$APP_SOURCE_REVISION" node scripts/container-build.mjs

FROM base AS runner
ENV HOSTNAME=0.0.0.0 PORT=8080
COPY --from=builder --chown=root:root /app/.app-next/standalone/ ./
COPY --from=builder --chown=root:root /app/.app-next/static/ ./.app-next/static/
COPY --from=builder --chown=root:root /app/public/ ./public/
COPY --from=builder --chown=root:root /app/.app-build/manifest.json /app/.app-build/ready.json /app/.app-build/container-inspection.json ./.app-build/
COPY --from=builder --chown=root:root /app/scripts/container-entrypoint.mjs /app/scripts/app-config.mjs /app/scripts/artifact-validation.mjs ./scripts/
RUN test "$(id -u node)" = 1000 && test "$(id -g node)" = 1000 \
    && chmod -R a-w /app \
    && mkdir -p /app/.app-next/cache \
    && chown node:node /app/.app-next/cache \
    && chmod 700 /app/.app-next/cache
USER node
EXPOSE 8080
STOPSIGNAL SIGTERM
ENTRYPOINT ["node", "scripts/container-entrypoint.mjs"]
