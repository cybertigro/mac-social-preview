#!/bin/sh
# Publishes the version in src-tauri/tauri.conf.json as a GitHub release that installed apps update to.
# usage: scripts/release.sh ["release notes"]
# Needs: a clean committed tree on main, the version not released yet (bump it first), `gh` logged in.
set -e
cd "$(dirname "$0")/.."
REPO=cybertigro/mac-social-preview
V=$(node -p "require('./src-tauri/tauri.conf.json').version")
TAG="v$V"
NOTES="${1:-Social Previews $V}"
[ -z "$(git status --porcelain)" ] || { echo "release: commit your changes first"; exit 1; }
git rev-parse -q --verify "refs/tags/$TAG" >/dev/null && { echo "release: $TAG exists; bump the version in tauri.conf.json"; exit 1; }
sh scripts/build.sh release
B=src-tauri/target/release/bundle/macos
OUT=$(mktemp -d)
# GitHub turns spaces in asset names into dots, so the archive gets a name without them
cp "$B/Social Previews.app.tar.gz" "$OUT/Social-Previews.app.tar.gz"
SIG=$(cat "$B/Social Previews.app.tar.gz.sig")
node -e '
const [v,notes,sig,url,out]=process.argv.slice(1);
require("fs").writeFileSync(out,JSON.stringify({version:v,notes,pub_date:new Date().toISOString(),
  platforms:{"darwin-aarch64":{signature:sig,url}}},null,2));
' "$V" "$NOTES" "$SIG" "https://github.com/$REPO/releases/download/$TAG/Social-Previews.app.tar.gz" "$OUT/latest.json"
git tag "$TAG"
git push origin main "$TAG"
gh release create "$TAG" --repo "$REPO" --title "Social Previews $V" --notes "$NOTES" \
  "$OUT/Social-Previews.app.tar.gz" "$OUT/latest.json"
# the installed release app is not replaced here: it updates itself from this release (Update button)
echo "release: $TAG published"
