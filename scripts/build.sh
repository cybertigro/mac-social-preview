#!/bin/sh
# Builds one of the two apps (docs/features/updates.md):
#   dev      "Social Previews Dev" (pro.ihar.social-previews.dev): every local build, never updates itself
#   release  "Social Previews" (pro.ihar.social-previews): what GitHub releases carry, plus its update
#            archive (.app.tar.gz + .sig) signed with the updater key that stays on this Mac
# Both are code-signed with the Apple Development identity from tauri.conf.json.
# usage: scripts/build.sh dev|release
set -e
cd "$(dirname "$0")/.."
node scripts/vendor.mjs
case "$1" in
  dev) pnpm exec tauri build --bundles app --config src-tauri/tauri.dev.conf.json ;;
  release)
    KEY="${TAURI_SIGNING_PRIVATE_KEY:-$HOME/.tauri/social-previews.key}"
    [ -f "$KEY" ] || { echo "build: no updater key at $KEY (see docs/features/updates.md)"; exit 1; }
    TAURI_SIGNING_PRIVATE_KEY="$KEY" TAURI_SIGNING_PRIVATE_KEY_PASSWORD="${TAURI_SIGNING_PRIVATE_KEY_PASSWORD:-}" \
      pnpm exec tauri build --bundles app ;;
  *) echo "usage: scripts/build.sh dev|release"; exit 1 ;;
esac
