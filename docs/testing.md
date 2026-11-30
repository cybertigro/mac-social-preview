---
created: 2026-11-29
updated: 2026-12-01
---
# Testing

## Contents
- [Run](#run)
- [Self-test](#self-test)
- [Manual checklist](#manual-checklist)
- [Gaps](#gaps)

Last test review: 2026-11-29 (initial).

## Run
- Rust unit tests: `cd src-tauri && cargo test` — percent-decoding of paths, `~` expansion, key validation, keys only reach their provider's host, the bundle path is found from the binary path, the Settings window is kept inside the screen's work area, export files get their pasteboard type (PNG, JPEG, GIF, MP4), a PNG lands on a private named pasteboard and reads back (never the user's clipboard).
- JS syntax: `node --check src/app.js src/native.js src/selftest.js`.
- Self-test of the real window: `scripts/selftest.sh [report-dir]`.
- The editor in a browser: `.claude/launch.json` config `editor` serves `src/` at http://localhost:8765 (no native side: no saving, copy falls back to a PNG, the browser pane blocks the clipboard). Reload with a query string to skip the cached CSS.

## Self-test
- `scripts/selftest.sh` builds with the dev identity (`TAURI_CONFIG` = `tauri.dev.conf.json`), so a run touches only the dev app's data.
- `SP_SELFTEST_OUT=/path/report.json` starts the background test mode (`src-tauri/src/lib.rs`, `src/selftest.js`); it has no effect on normal launches.
- The app becomes an accessory app (no Dock icon, never focused), its window sits under all other windows, unfocusable and click-through, WebKit's occlusion check is off. It never takes the user's screen or input.
- Never touches the Keychain: `key_status` answers false and `key_set` / `ai_request` refuse in this mode.
- Checks: vendor libraries load, a module worker imports gifenc, one GIF frame encodes, WebCodecs H.264 1080×1920, `ImageDecoder` presence, Google Fonts, the desktop shim, `home_dir`, `key_status`, a write with a non-ASCII path, 10 frames rendered, `ai_request` refuses a foreign host, canvas `letterSpacing` exists, installed font families are listed, offered under System in the picker and drawn by name (`system_fonts`), the font combo filters (System group included) and Esc keeps the font (`font_combo`), a visible label cut with … carries its full text as a hover hint, every visible sidebar row starts its control at the same x, the label column is no wider than its widest label or 30%, a visible frame is really drawn after start, a sidebar section folds and opens on its header, every visible sidebar section has equal space above and below, the typography controls exist, Settings has its three tabs and keeps one height on each, version and build reach General, the canvas hint line is centred and not capped at half the canvas, the text style levels (a default reaches a following global key, a changed key and a frame override stay, reset follows again; state put back after) (`text_style_levels`), Settings opens as its own window sized to its panel and a change made there (Hide hints, there and back) is applied by the editor (`settings_window`), every app menu state entry has an action, `menu_state` accepts the state, Show Networks Panel flips and flips back from the menu, a PNG is typed from its bytes (`app_menu`), a dropped or pasted image is refused while an export runs (through `window.__spTest`, the only test hook into the block-scoped editor). Files go next to the report (`selftest-files/`).
- The report is JSON; any `FAIL:` value fails the script.
- Needs someone using the Mac: while it is idle (display dimmed or asleep, screen saver, lock) WebKit runs no page script. The script checks input idle time first and skips with exit 2 above `SP_SELFTEST_MAX_IDLE` seconds (default 240) instead of timing out. Exit codes: 0 pass, 1 fail, 2 skipped.
- A run neither restores nor saves the window state (the window-state plugin is off in this mode), so it never overwrites the user's window size and place.

## Manual checklist
Needs real interaction; unverified until someone does it:
- App menu ([app-menu](features/app-menu.md)): each item does what the table says; items go grey with no selection, during an export and while a dialog is open; ⌘E/⇧⌘E/⇧⌘C/⌘O/⌘0/⌘1/⌘2/⌘=/⌘-/⌘\\ work, also with focus in a text field (and typing `)`, `!`, `+`, `-` there types them); ticks of Show Networks Panel, Show Hints and Theme follow the sidebar and Settings; Replace Image… opens the file dialog and replaces the image; Check for Updates… toasts the result in the release app and is grey in the dev app; GitHub and Release Notes open the browser.
- Font combo: click a Font field, type part of a name (also with the Russian layout on), ↑/↓, Enter applies, Esc and Tab keep the font; ⌘Z right after a pick (focus still in the field) undoes it; a current font already in sight is not scrolled to the top; the list stays under the field when the sidebar scrolls and opens above it near the window bottom; works in the Settings window.
- System fonts: the Font combo shows a System group after the own fonts; a system font (e.g. one from ~/Library/Fonts) draws on the canvas and exports with no "Font not loaded" question; Settings → Fonts → Font list ends with "System fonts · N".
- ⌘Z / ⇧⌘Z undo the canvas; in a text field they undo text.
- Drop and paste an image, an animated GIF.
- Export each format at 1x and 2x; Show folder brings Finder to the front with the file selected.
- Save folder: the picker opens at the current folder; Open folder.
- AI: save a key, generate, edit, remove the key; error text from the provider.
- Window size and place come back after quit and relaunch.
- Light and dark themes; toasts inverted.
- Frame right-click → Copy to clipboard in each format (JPG, PNG, GIF, MP4) and scale: the toast names the frame, settings and size; paste into Preview / a chat gives the same image as Export; with several frames selected the item is off.
- Settings window: only the red button in the title bar; stays above the editor window when the editor is clicked, never above other apps; opens from the gear and ⌘,; a second open brings it forward; no focus ring until Tab; Esc and ⌘W close it; theme, hints, font defaults, adding/uploading/removing a font, keys and Check for updates / Update in it take effect in the editor at once and survive a relaunch.
- Launch maximized and in each theme (app theme ≠ system theme too): no small window that grows, no white or light flash; the window appears at its size in its theme.
- Update through the Update button (needs a release newer than the one installed, which must itself have the `lsappinfo` wait in `RELAUNCH_SH`, i.e. after 0.1.10): the app comes back on the same Dock icon, in front.
- Dragging a sidebar label changes nothing; dragging a value field or a padding letter does.

## Gaps
- No automated test of the editor's own behavior (rendering, export output, undo); it was verified in the artifact before the port; changes since then are checked by hand.
- AI requests are not tested against the real APIs automatically (cost).
