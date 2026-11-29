#!/bin/sh
# Puts a built app into /Applications and restarts it: quits the running copy, replaces the one in
# /Applications, opens the new one. The dev and release apps are separate and never replace each other.
# usage: scripts/install.sh dev|release
set -e
case "$1" in
  dev) APP="Social Previews Dev.app"; ID=pro.ihar.social-previews.dev ;;
  release) APP="Social Previews.app"; ID=pro.ihar.social-previews ;;
  *) echo "usage: scripts/install.sh dev|release"; exit 1 ;;
esac
SRC="$(dirname "$0")/../src-tauri/target/release/bundle/macos/$APP"
DST="/Applications/$APP"
[ -d "$SRC" ] || { echo "install: no build at $SRC"; exit 1; }
osascript -e "tell application id \"$ID\" to quit" >/dev/null 2>&1 || true
i=0; while pgrep -f "/$APP/Contents/MacOS/social-previews" >/dev/null && [ $i -lt 50 ]; do sleep 0.2; i=$((i+1)); done
rm -rf "$DST"
ditto "$SRC" "$DST"
# LaunchServices sometimes refuses right after the copy (error -600): try again shortly
open "$DST" 2>/dev/null || { sleep 1; open "$DST"; }
echo "install: $DST (restarted)"
