#!/bin/sh
# Release build of the .app plus its update archive (.app.tar.gz + .sig). The update archive is signed
# with the updater key that stays on this Mac (~/.tauri/social-previews.key, never in the repo); the app
# itself is signed with the Apple Development identity from tauri.conf.json.
set -e
cd "$(dirname "$0")/.."
KEY="${TAURI_SIGNING_PRIVATE_KEY:-$HOME/.tauri/social-previews.key}"
[ -f "$KEY" ] || { echo "build: no updater key at $KEY (see docs/features/updates.md)"; exit 1; }
node scripts/vendor.mjs
TAURI_SIGNING_PRIVATE_KEY="$KEY" TAURI_SIGNING_PRIVATE_KEY_PASSWORD="${TAURI_SIGNING_PRIVATE_KEY_PASSWORD:-}" \
  pnpm exec tauri build --bundles app
