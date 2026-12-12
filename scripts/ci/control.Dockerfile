# Authenticated rootfs + frozen signed-repository packages; no network at build.
# Rebuild inputs, package lock and context inventory are prepared owner-locally.
FROM scratch AS os
ADD rootfs.tar.gz /
COPY packages/ /tmp/packages/
# Empty sources + network none: permit APT's local file copy/order machinery,
# without the 2.8.3 --no-download pathname bug or any remote package source.
RUN --network=none DEBIAN_FRONTEND=noninteractive apt-get -o Dir::Etc::sourcelist=/dev/null -o Dir::Etc::sourceparts=- -o Acquire::Retries=0 --no-install-recommends -y install /tmp/packages/*.deb \
    && dpkg --purge apt libapt-pkg6.0t64 \
    && dpkg --audit \
    && rm -rf /tmp/packages /var/lib/apt/lists/* /var/cache/apt/*

FROM scratch
COPY --from=os / /
ENV PATH=/usr/local/bin:/usr/bin:/bin SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt
WORKDIR /opt/estrada-ci
COPY --chmod=0555 assets/node /usr/local/bin/node
COPY --chown=root:root scripts/ ./scripts/
COPY --chmod=0555 assets/trivy /usr/local/bin/trivy
COPY --chmod=0555 assets/docker /usr/local/bin/docker
COPY --chmod=0555 assets/buildx /usr/local/lib/docker/cli-plugins/docker-buildx
COPY inputs.json /opt/estrada-ci/inputs.json
RUN --network=none chmod -R a-w /opt/estrada-ci
# No metadata token or credentials are provided to experimental local runs.
ENTRYPOINT ["/usr/local/bin/node", "/opt/estrada-ci/scripts/ci/run.mjs"]
