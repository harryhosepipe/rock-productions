#!/usr/bin/env bash
# Vercel "Ignored Build Step" for the website project: exit 0 skips the build, anything else builds.
#
# Skips Git pushes that only change studio/, unless Studio's Website updates panel requested a
# rebuild in the last 15 minutes. Deploy Hook builds reuse the same commit, so without that check
# they would always be skipped. If the request time cannot be read, the build continues.
set -u

state=$(curl -fsS --max-time 10 \
  https://youin7wv.api.sanity.io/v1/data/doc/production/websiteDeploymentState) || exit 1
requested=$(printf '%s' "$state" | grep -o '"requestedAt": *"[^"]*"' | head -n 1 | cut -d'"' -f4)
[ -n "$requested" ] || exit 1
requested_seconds=$(date -d "$requested" +%s) || exit 1
[ $(($(date +%s) - requested_seconds)) -gt 900 ] || exit 1

git diff --quiet "${VERCEL_GIT_PREVIOUS_SHA:-}" HEAD -- . ":!studio"
