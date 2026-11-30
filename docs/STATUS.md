---
created: 2026-11-29
updated: 2026-12-01
---
# Status

## In progress
- Nothing running.

## Stopped at
- App menu (released in 0.1.13): File, Edit, View, Help menus with every editor action, items enabled and ticked by the page, ⌘ shortcuts ([app-menu](features/app-menu.md), [decision 0009](decisions/0009-app-menu-with-every-action.md)); the rule is in `CLAUDE.md`. Self-test `app_menu` and Rust tests pass, the dev app is installed and starts; the menu itself was not opened by hand (checklist in [testing.md](testing.md)).
- Restore cursor (released in 0.1.12): every blue (overridden) label shows the `pointer` cursor; blue padding letters keep `ew-resize`. Checked computed cursors in a browser.
- Font combo (released in 0.1.12): every font picker is a search field with a filtered list; checked in a browser (light/dark, desktop/mobile) and by the self-test (`font_combo`); not tried by hand in the app or the Settings window.
- System fonts (released in 0.1.12): fonts installed on the Mac are in the font pickers under System, drawn by name ([decision 0008](decisions/0008-system-fonts-by-name.md)). Rust test and self-test pass (276 families); the picker, the Font list row and an export with a system font were not seen by hand.
- `Social Previews.app` (release, 13.8 MB) builds; Rust tests pass; the background self-test passes every check while the Mac is in use (skips when idle).
- Independent QA (code reading) found 4 minor bugs, all fixed: Show folder selects a file only for one saved file; AI requests follow no redirects; one ⌘Z text-field rule for menu and keys; the export button says "Save all to folder" from the first paint.
- Text shadow per text (released in 0.1.12): `shadow` (title) and `subShadow` (subtitle) are separate switches: Shadow in Title style / Subtitle style (global), Title shadow / Subtitle shadow in a frame's Overrides; Layout no longer has Text shadow. Older settings and overrides copy the one Text shadow into both. Controls checked in a browser; the rendered shadow was not compared (the browser pane was hidden, so the canvas did not redraw); check by eye in the app.
- Color swatch fix (released in 0.1.12): the swatch paints its color and the checkerboard as one layer (`.sw i`, color in `--swc`), so the light checker no longer shows on the rounded corners on a dark field. Not checked at pixel level (the browser screenshot is too coarse); check by eye in the dark theme.
- Overlay section (released in 0.1.12): Overlay is its own sidebar section in Global settings and in the frame panel, with Opacity and Color (swatch + hex, default black); both override per frame (blue label, double-click or right-click restores). Frame-panel per-frame rows share the `.oscope` class. Checked in a browser (override colors only the selected frame, restore works); not seen in the app.
- Title and subtitle have Line height and Letter spacing; rendered through `ctx.letterSpacing`, export included.
- Text style has three levels, Defaults > Global > Overrides ([text-style-levels](features/text-style-levels.md)): a global font, weight, size, line height or letter spacing follows Settings → Fonts → Defaults until it is changed in the global style (then its label is blue). Checked in a browser; released in 0.1.8.
- Settings has tabs General | Fonts | AI; General shows version and build.
- Updates from GitHub Releases (`cybertigro/mac-social-preview`): auto-check after launch (optional), Check for updates in Settings → General, green Update button in the top bar, install on click. Release with `pnpm release`. v0.1.0 is published with the older install-without-asking behaviour; the full update flow is not tested yet (needs a newer release).
- Two apps installed: Social Previews Dev (local builds) and Social Previews (release, currently a local release build of 0.1.0 with the new update UI, ready to receive 0.1.1).
- Latest release 0.1.13: app menu with every editor action. 0.1.12: font combo, system fonts, per-text shadow, Overlay section, swatch fix, pointer on overridden labels. 0.1.11: relaunch after an update waits for LaunchServices. 0.1.10: Settings window, code review fixes, update toast counter. 0.1.9: one-instance relaunch after an update, transparent launch until the page paints. 0.1.8: text style levels, Copy to clipboard, frame menu, no scrubbing on labels. Update through the Update button confirmed working on 0.1.7 (2026-11-30).
- Title and subtitle have separate alignment (Title align, Subtitle align; global and per frame). Older saved settings copy the one Align into both.
- QA pass (interface, logic, resources) on 0.1.6 and a re-QA: every finding of both rounds fixed (1x export from the original photo, image locked during export, hint line width, safe AI history migration, font check, animation idle, focus stack, a11y), released in 0.1.7.
- The artifact is gone; `src/` is now edited directly and the port script is deleted ([decision 0004](decisions/0004-src-is-the-source.md)).
- Keychain: the app no longer reads key values to show status (no prompt on start); the self-test never touches the Keychain. Release builds are now signed with the user's Apple Development identity, so "Always Allow" should hold across rebuilds (not yet confirmed by the user).
- Canvas empty state: when every frame is hidden, the canvas centre says so and points to the eye buttons in the networks panel (or to its toggle while it is closed). Released in 0.1.7.
- Public release page: `README.md` (description, screenshot, install, build from source), `LICENSE` (MIT), screenshots in `docs/screenshots/` (light + dark, 2880×1800). Screenshots were taken with an offscreen WKWebView of a copy of `src/` with `window.__TAURI__` stubbed, zoom 11.5%; no script for it in the repo.
- Frame context menu has Copy to clipboard: the same file as Export (format, scale, quality), native pasteboard; Rust tests pass, real paste not checked by hand.
- Sidebar labels no longer scrub values; value fields, sliders and padding letters still do.
- Settings is its own window (only the close button, floating over the editor while the app is active, kept on screen, closes with the editor; changes applied by the editor window, [decision 0007](decisions/0007-settings-window.md)); self-test checks its size and a change round trip; the title-bar buttons and window behaviour were not seen by hand. Toast counter fixed width. Code review (10 findings) fixed. Released in 0.1.10.
- Launch: the window stays transparent until the page has painted, so a maximized window no longer grows on screen and no light flash shows before the dark theme; probed with the window list (zoom runs at alpha 0, shown at full size). Released in 0.1.9.
- Restart after an update relaunches one instance (no second Dock icon), since 0.1.9. 0.1.9 → 0.1.10 quit and did not come back: its `open` ran before LaunchServices dropped the old process (log: `-600 procNotFound`). Fixed in 0.1.11: the helper waits until `lsappinfo` no longer lists the app, then opens and retries up to 3 times. Checked on the dev app in the background (9 runs, all came back); the foreground race itself was not reproduced (would take focus). Takes effect from the update after 0.1.11 (the installing app's code restarts): check it when updating 0.1.11 → the next release.

## Next
- Postponed (user, 2026-11-30): Copy to clipboard for several frames. Preferred way: export them with the frame's export settings to a temp folder and put file URLs on the pasteboard (as Finder does; Finder, chats and Mail paste all), plus the first frame as image data for apps that take one image. One frame stays as image data, as now. Check pasting by hand in Finder, Telegram, Slack, Preview, Figma.
- Manual checklist in [testing.md](testing.md) on the real app.
- Signing and notarization if the app is to be shared (README tells users to use Open Anyway / `xattr` meanwhile).
- GitHub repo description and topics are empty (set on GitHub).

## Blocked / open questions
- None.
