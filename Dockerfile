# Imagen oficial Node.js 24.24.0, manifiesto linux/amd64 verificado.
FROM node:24.24.0-bookworm-slim@sha256:987aaf3d2df4ec9686fff519d7a4f88b30843b1eed8576c14a045db49fcced96 AS base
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

FROM base AS runtime-rootfs
# Directed Debian security transaction: exact versions, signed official indexes.
# Keep the related util-linux/PAM binaries coherent; never run a general upgrade.
RUN set -eu; \
    packages='libc6=2.36-9+deb12u15 libc-bin=2.36-9+deb12u15 \
    bsdutils=1:2.38.1-5+deb12u4 libblkid1=2.38.1-5+deb12u4 \
    libmount1=2.38.1-5+deb12u4 libsmartcols1=2.38.1-5+deb12u4 \
    libuuid1=2.38.1-5+deb12u4 mount=2.38.1-5+deb12u4 \
    util-linux=2.38.1-5+deb12u4 util-linux-extra=2.38.1-5+deb12u4 \
    libpam0g=1.5.2-6+deb12u3 libpam-modules=1.5.2-6+deb12u3 \
    libpam-modules-bin=1.5.2-6+deb12u3 libpam-runtime=1.5.2-6+deb12u3 \
    zlib1g=1:1.2.13.dfsg-1+deb12u1 libzstd1=1.5.4+dfsg2-5+deb12u1 \
    login=1:4.13.1+dfsg1-0+deb12u1 passwd=1:4.13.1+dfsg1-0+deb12u1'; \
    apt-get update --error-on=any; \
    for spec in $packages; do \
      apt-cache show "$spec" | grep -E '^(Package|Version|Filename|SHA256):'; \
    done; \
    DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      --only-upgrade --no-remove $packages; \
    for spec in $packages; do \
      test "$(dpkg-query -W -f='${Version}' "${spec%%=*}")" = "${spec#*=}"; \
    done; \
    apt-get clean; \
    rm -rf /var/lib/apt/lists/* /var/cache/apt/archives/*
# Keep build tooling in builder stages, never in final or ancestral layers.
# Preserve Debian package metadata, native libraries, certificates and node UID.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
    /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
    /usr/local/bin/yarn /usr/local/bin/yarnpkg /opt/yarn-v* \
    /usr/local/include/node /usr/local/share/doc/node \
    /usr/local/share/man/man1/node.1

FROM scratch AS runner
COPY --from=runtime-rootfs / /
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=8080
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
