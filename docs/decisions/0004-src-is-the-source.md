---
created: 2026-11-29
updated: 2026-11-30
status: accepted
---
# `src/` is the source; the artifact is history
Context: the Claude artifact the app was ported from is gone; the user develops the app from here on (2026-11-29).
Decision: `src/index.html`, `src/app.css`, `src/app.js` are edited directly. `scripts/port-artifact.py`, the one-off converter, was deleted (2026-11-30). `context/archive/artifact-v120.html` stays as the raw origin.
Rejected: keeping the port script as the way to change the editor — there is no newer artifact to port, and every editor change would have to be written as a text replacement.
Consequences: supersedes [0003](0003-port-script-from-the-artifact.md). Editor fixes go straight into `src/`. The editor is one large `app.js`; splitting it into modules is open work, not done.
