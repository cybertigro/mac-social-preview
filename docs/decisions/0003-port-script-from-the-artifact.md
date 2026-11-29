---
created: 2026-11-29
updated: 2026-11-29
status: superseded by 0004
---
# The page is produced from the artifact by a script
Context: the artifact keeps evolving in Claude; the app should be able to take a newer version without hand-merging.
Decision: `scripts/port-artifact.py` turns `context/archive/artifact-*.html` (a newer version arrives in `context/`) into `src/index.html`, `app.css`, `app.js` with exact, count-checked replacements; it fails if the artifact moved code it touches, and checks that no CDN, curl, shell or old key code is left.
Rejected: hand-editing a copy (drifts, can't be re-run); a runtime shim that emulates `childProcess.exec` (would let the page run any command).
Consequences: fixes to editor behavior belong in the artifact first, then a re-port; app-only changes go into the port script or `native.js` / `lib.rs`. Editing `src/app.js` by hand is lost on the next port.
