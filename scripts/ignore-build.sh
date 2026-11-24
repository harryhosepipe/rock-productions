#!/usr/bin/env bash
# Vercel "Ignored Build Step" for the website project: exit 0 skips the build, exit 1 builds.
# Vercel fails the deployment on any other exit code, so every error path exits 1.
#
# Skips Git pushes that only change studio/, unless Studio's Website updates panel requested a
# rebuild in the last 15 minutes. Deploy Hook builds reuse the same commit, so without that check
# they would always be skipped. If the request time or the previous commit cannot be read, the
# build continues.
set -u

state=$(curl -fsS --max-time 10 \
  https://youin7wv.api.sanity.io/v1/data/doc/production/websiteDeploymentState) || exit 1
# Studio only writes this document to request a rebuild, so Sanity's server-set _updatedAt is the
# request time. The panel's requestedAt comes from the editor's clock, which may be wrong.
requested=$(printf '%s' "$state" | grep -o '"_updatedAt": *"[^"]*"' | head -n 1 | cut -d'"' -f4)
[ -n "$requested" ] || exit 1
requested_seconds=$(date -d "$requested" +%s) || exit 1
[ $(($(date +%s) - requested_seconds)) -gt 900 ] || exit 1

# A branch's first deployment has no previous SHA, and a shallow clone may lack it: build.
previous=${VERCEL_GIT_PREVIOUS_SHA:-}
[ -n "$previous" ] || exit 1
git diff --quiet "$previous" HEAD -- . ":!studio" || exit 1
