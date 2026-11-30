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
- Latest release 0.1.7 (QA fixes: 1x export from the original photo, image locked during export, safe AI history, a11y; canvas empty state). Update through the Update button confirmed working by the user (2026-11-30).
- Title and subtitle have separate alignment (Title align, Subtitle align; global and per frame). Older saved settings copy the one Align into both.
- QA pass (interface, logic, resources) on 0.1.6 and a re-QA: every finding of both rounds fixed (1x export from the original photo, image locked during export, hint line width, safe AI history migration, font check, animation idle, focus stack, a11y), released in 0.1.7.
- The artifact is gone; `src/` is now edited directly and the port script is deleted ([decision 0004](decisions/0004-src-is-the-source.md)).
- Keychain: the app no longer reads key values to show status (no prompt on start); the self-test never touches the Keychain. Release builds are now signed with the user's Apple Development identity, so "Always Allow" should hold across rebuilds (not yet confirmed by the user).
- Canvas empty state: when every frame is hidden, the canvas centre says so and points to the eye buttons in the networks panel (or to its toggle while it is closed). Checked in a browser; not released.
- Public release page: `README.md` (description, screenshot, install, build from source), `LICENSE` (MIT), screenshots in `docs/screenshots/` (light + dark, 2880×1800). Screenshots were taken with an offscreen WKWebView of a copy of `src/` with `window.__TAURI__` stubbed, zoom 11.5%; no script for it in the repo.
- Nothing committed yet.

## Next
- Manual checklist in [testing.md](testing.md) on the real app.
- Signing and notarization if the app is to be shared (README tells users to use Open Anyway / `xattr` meanwhile).
- GitHub repo description and topics are empty (set on GitHub).

## Blocked / open questions
- None.
