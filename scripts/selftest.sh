#!/bin/sh
# Background self-test of the real app window (WebKit): builds a debug binary with the page
# embedded, starts it under every other window with no Dock icon and no focus, waits for
# src/selftest.js to write its report, prints it. Never touches the user's screen or input.
# usage: scripts/selftest.sh [report-dir]   (default: a temp dir)
set -e
# WebKit runs no page script while nobody uses the Mac (idle display, screen saver, lock): every run
# then times out. Check first and skip with exit 2 instead of reporting a false failure.
IDLE=$(ioreg -c IOHIDSystem | awk '/HIDIdleTime/ {print int($NF/1000000000); exit}')
if [ "${IDLE:-0}" -gt "${SP_SELFTEST_MAX_IDLE:-240}" ]; then
  echo "SELFTEST SKIPPED: no input for ${IDLE} s; run it while the Mac is in use"; exit 2
fi
cd "$(dirname "$0")/../src-tauri"
node ../scripts/vendor.mjs
# the dev identity, so a test run uses the dev app's data, never the release app's
TAURI_CONFIG="$(cat tauri.dev.conf.json)" cargo build --features tauri/custom-protocol --quiet
OUT="${1:-$(mktemp -d)}"; mkdir -p "$OUT"; rm -f "$OUT/report.json"
SP_SELFTEST_OUT="$OUT/report.json" ./target/debug/social-previews >"$OUT/log.txt" 2>&1 &
PID=$!
i=0; while [ ! -f "$OUT/report.json" ] && [ $i -lt 60 ]; do sleep 0.5; i=$((i+1)); done
kill $PID 2>/dev/null || true
if [ ! -f "$OUT/report.json" ]; then echo "no report after 30 s; log:"; cat "$OUT/log.txt"; exit 1; fi
cat "$OUT/report.json"
grep -q '"FAIL' "$OUT/report.json" && { echo; echo "SELFTEST FAILED"; exit 1; } || { echo; echo "SELFTEST OK ($OUT)"; }
