#!/bin/sh
# Puts the release build into /Applications and restarts it: quits the running copy (wherever it
# runs from), replaces /Applications/Social Previews.app, opens the new one.
# `pnpm build` runs this after every successful build.
set -e
APP="Social Previews.app"
SRC="$(dirname "$0")/../src-tauri/target/release/bundle/macos/$APP"
DST="/Applications/$APP"
[ -d "$SRC" ] || { echo "install: no build at $SRC"; exit 1; }
osascript -e 'tell application id "pro.ihar.social-previews" to quit' >/dev/null 2>&1 || true
i=0; while pgrep -f "$APP/Contents/MacOS/social-previews" >/dev/null && [ $i -lt 50 ]; do sleep 0.2; i=$((i+1)); done
rm -rf "$DST"
ditto "$SRC" "$DST"
open "$DST"
echo "install: $DST (restarted)"
