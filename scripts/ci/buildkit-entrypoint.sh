#!/bin/sh
# Reviewed local adaptation of upstream v0.35.2 cgroup namespace handling.
# Docker-container driver supplies an isolated privileged worker, never Publisher.
set -eu
if [ -e /sys/fs/cgroup/cgroup.controllers ] && [ "$(cut -d: -f3 /proc/self/cgroup)" != / ]; then
  /usr/bin/unshare --cgroup --mount /usr/local/bin/remount-cgroup.sh true
  exec /usr/bin/unshare --cgroup --mount /usr/local/bin/remount-cgroup.sh /usr/bin/buildkitd "$@"
fi
exec /usr/bin/buildkitd "$@"
