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
- Updates from GitHub Releases (`cybertigro/mac-social-preview`): auto-check after launch (optional), Check for updates in Settings → General, green Update button in the top bar, install on click. Release with `pnpm release`. v0.1.0 is published with the older install-without-asking behaviour; the full update flow is not tested yet (needs a newer release).
- Two apps installed: Social Previews Dev (local builds) and Social Previews (release, currently a local release build of 0.1.0 with the new update UI, ready to receive 0.1.1).
- 0.1.2 released (separate alignment, icon segments, switches, Hints section, Defaults sizes, proportional sidebar columns, DEV icon for the dev app). Update from 0.1.1 → 0.1.2 through the Update button not yet confirmed by the user.
- Title and subtitle have separate alignment (Title align, Subtitle align; global and per frame). Older saved settings copy the one Align into both.
- The artifact is gone; `src/` is now edited directly and the port script is deleted ([decision 0004](decisions/0004-src-is-the-source.md)).
- Keychain: the app no longer reads key values to show status (no prompt on start); the self-test never touches the Keychain. Release builds are now signed with the user's Apple Development identity, so "Always Allow" should hold across rebuilds (not yet confirmed by the user).
- Nothing committed yet.

## Next
- Manual checklist in [testing.md](testing.md) on the real app.
- Signing and notarization if the app is to be shared.

## Blocked / open questions
- None.
