---
created: 2026-11-30
updated: 2026-11-30
status: accepted
---
# Self-update from public GitHub Releases
Context: the user wants the app to update itself when a new version is on GitHub (2026-11-30).
Decision: Tauri's updater plugin reads `latest.json` from the latest release of the public repo `cybertigro/mac-social-preview`; releases are built and published locally by `scripts/release.sh` with `gh`; updates are signed with a local updater key; the app checks on launch and installs and restarts by itself.
Rejected: a private repo (the app would need a token to download); building in GitHub Actions (the Apple certificate and the updater key would have to live in CI secrets); asking before installing (the user asked for it to update by itself).
Consequences: the source is public. Every release needs a version bump. The updater key on this Mac is a single point of failure; back it up.
