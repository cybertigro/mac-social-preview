---
created: 2026-11-29
updated: 2026-11-30
---
# Status

## In progress
- Nothing running.

## Stopped at
- `Social Previews.app` (release, 13.8 MB) builds; Rust tests pass; the background self-test passes every check while the Mac is in use (skips when idle).
- Independent QA (code reading) found 4 minor bugs, all fixed: Show folder selects a file only for one saved file; AI requests follow no redirects; one ⌘Z text-field rule for menu and keys; the export button says "Save all to folder" from the first paint.
- Title and subtitle have Line height and Letter spacing (global style and the Settings defaults used by Reset to defaults); rendered through `ctx.letterSpacing`, export included.
- Settings has tabs General | Fonts | AI; General shows version and build.
- Self-update from GitHub Releases (`cybertigro/mac-social-preview`): checks on launch, installs, restarts. Release with `pnpm release`.
- The artifact is gone; `src/` is now edited directly and the port script is deleted ([decision 0004](decisions/0004-src-is-the-source.md)).
- Keychain: the app no longer reads key values to show status (no prompt on start); the self-test never touches the Keychain. Release builds are now signed with the user's Apple Development identity, so "Always Allow" should hold across rebuilds (not yet confirmed by the user).
- Nothing committed yet.

## Next
- Manual checklist in [testing.md](testing.md) on the real app.
- Signing and notarization if the app is to be shared.

## Blocked / open questions
- None.
