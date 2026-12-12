# Same authenticated OS root as control; never execute this under Publisher.
FROM scratch AS os
ADD rootfs.tar.gz /
COPY packages/ /tmp/packages/
RUN --network=none DEBIAN_FRONTEND=noninteractive apt-get -o Dir::Etc::sourcelist=/dev/null -o Dir::Etc::sourceparts=- -o Acquire::Retries=0 --no-install-recommends -y install /tmp/packages/*.deb \
    && dpkg --purge apt libapt-pkg6.0t64 \
    && dpkg --audit \
    && rm -rf /tmp/packages /var/lib/apt/lists/* /var/cache/apt/*

FROM scratch
COPY --from=os / /
ENV PATH=/usr/local/bin:/usr/bin:/bin SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt
COPY --chmod=0555 assets/buildctl assets/buildkitd assets/buildkit-runc /usr/bin/
COPY --chmod=0555 entrypoint.sh remount-cgroup.sh /usr/local/bin/
COPY inputs.json /opt/estrada-ci/inputs.json
RUN --network=none mkdir -p /etc/buildkit /etc/cdi /var/run/cdi /var/lib/buildkit
VOLUME /var/lib/buildkit
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
