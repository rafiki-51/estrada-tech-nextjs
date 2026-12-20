# Same verified linux/amd64 Node base as the web runtime.
FROM node:24.24.0-bookworm-slim@sha256:987aaf3d2df4ec9686fff519d7a4f88b30843b1eed8576c14a045db49fcced96 AS base

FROM base AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --omit=optional --ignore-scripts --no-audit --no-fund

FROM base AS runtime-files
# Only libraries shipped in the Job are staged into scratch.
RUN set -eu; \
    packages='libc6=2.36-9+deb12u15 libc-bin=2.36-9+deb12u15 zlib1g=1:1.2.13.dfsg-1+deb12u1'; \
    apt-get update --error-on=any; \
    for package in $packages; do \
      apt-cache show "$package" | grep -E '^(Package|Version|Filename|SHA256):'; \
    done; \
    DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends --only-upgrade $packages; \
    for package in $packages; do \
      test "$(dpkg-query -W -f='${Version}' "${package%%=*}")" = "${package#*=}"; \
    done; \
    mkdir -p /runtime/etc; \
    ldd /usr/local/bin/node > /tmp/node-libs; \
    if grep -q 'not found' /tmp/node-libs; then exit 1; fi; \
    awk '$2 == "=>" && $3 ~ /^\// { print $3 } $1 ~ /^\// { print $1 }' /tmp/node-libs > /tmp/runtime-libs; \
    test -s /tmp/runtime-libs; \
    while IFS= read -r library; do cp -L --parents "$library" /runtime; done < /tmp/runtime-libs; \
    cp -L --parents /usr/local/bin/node /lib/x86_64-linux-gnu/libnss_dns.so.2 /lib/x86_64-linux-gnu/libnss_files.so.2 /runtime; \
    printf 'hosts: files dns\n' > /runtime/etc/nsswitch.conf; \
    printf 'node:x:1000:1000:Node:/nonexistent:/sbin/nologin\n' > /runtime/etc/passwd; \
    printf 'node:x:1000:\n' > /runtime/etc/group

FROM scratch AS runner
COPY --from=runtime-files /runtime/ /
WORKDIR /app
COPY --from=dependencies --chown=0:0 /app/node_modules/ ./node_modules/
COPY --chown=0:0 --chmod=0444 contact-notification-job.mjs contact-notification-email.mjs contact-notification-event.mjs ./
ENV NODE_ENV=production
USER 1000:1000
RUN ["/usr/local/bin/node", "--input-type=module", "-e", "await import('./contact-notification-job.mjs')"]
STOPSIGNAL SIGTERM
ENTRYPOINT ["/usr/local/bin/node", "/app/contact-notification-job.mjs"]
