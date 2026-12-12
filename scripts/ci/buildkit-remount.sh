#!/bin/sh
set -eu
# Preserve the runtime's cgroup mount options in a new mount/cgroup namespace.
options="$(awk '$2 == "/sys/fs/cgroup" { print $4 }' /proc/self/mounts)"
test -n "$options"
umount /sys/fs/cgroup
mount -t cgroup2 -o "$options" cgroup2 /sys/fs/cgroup
exec "$@"
