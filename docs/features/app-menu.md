---
created: 2026-12-01
updated: 2026-12-01
---
# App menu

## Contents
- [Rule](#rule)
- [Items](#items)
- [How it works](#how-it-works)
- [Adding an item](#adding-an-item)
- [Limits](#limits)

## Rule
Every user-facing editor action has an item in the macOS menu bar (user, 2026-12-01). A change that adds, renames, moves or removes an action (a button, a context-menu item, a shortcut, a setting worth a toggle) updates the menu in the same change: the item in `menu()`, its action and state in `app.js`, this doc. Per-field controls (a slider, a color, a font) are not menu items; their sections are reached in the sidebar.

## Items
`menu()` in `src-tauri/src/lib.rs`. "page" = the editor window's `MENU_ACT`; "native" = macOS or Rust.

| Menu | Item | Key | Does | Off when |
|---|---|---|---|---|
| Social Previews | About | — | native About panel | — |
| | Check for Updates… / Update to x… | — | `updCheck`, result as a toast; with a found update installs it (`updInstall`) | dev app, a check or install running, busy |
| | Settings… | ⌘, | `openSet` (Settings window) | export running |
| | Services, Hide, Hide Others, Show All, Quit | native | | |
| File | Replace Image… | ⌘O | system file dialog (`pick_image`), then `setFile` | busy |
| | Edit Image with AI… | — | `openAI` | busy, no API key |
| | Export Frame / Export N Frames | ⌘E | `exportSel` | busy, nothing selected |
| | Save All to Folder | ⇧⌘E | `dlAll` | busy, all frames hidden |
| | Copy Frame to Clipboard | ⇧⌘C | `copyFrame(sel)` | busy, not exactly one frame selected |
| | Choose Save Folder… | — | `pickFolder` | busy |
| | Open Save Folder | — | `#openFolder` | busy |
| | Close Window | ⌘W | native | |
| Edit | Undo / Redo | ⌘Z / ⇧⌘Z | text field: `execCommand`; else canvas `undo`/`redo`; sent to the window in front | never |
| | Cut, Copy, Paste, Select All | native | | |
| | Position Image… | — | `openEd(sel)` (frame editor) | busy, editor open, not exactly one frame |
| | Reset Frame Overrides | — | clears `ov` and `exp` of the selected frames (as the frame context menu) | busy, no selected frame has overrides |
| | Reset All Overrides… | — | `#resetAll` (asks) | busy, no frame has overrides |
| | Reset to Defaults… | — | `#resetG` (asks) | busy |
| View | Show Networks Panel ✓ | ⌘\ | `#lt` | busy |
| | Show Hints ✓ | — | `X.hideHints` | a dialog is open |
| | Theme ▸ Match System / Light / Dark ✓ | — | `X.theme` | — |
| | Zoom In / Zoom Out | ⌘= / ⌘- | `zoomAt` ×1.25 around the canvas centre | busy, editor open |
| | Actual Size | ⌘0 | 100% on the selection, else the centre | busy, editor open |
| | Zoom to Fit | ⌘1 | `fitAll` | busy, editor open, all hidden |
| | Zoom to Selection | ⌘2 | `zoomToSel` | busy, editor open, nothing selected |
| | Enter Full Screen | native | | |
| Window | Minimize, Zoom | native | | |
| Help | Report a Bug… | — | `#bugBtn` | busy |
| | Social Previews on GitHub, Release Notes | — | Rust `open` of the repo / its releases (`REPO_URL`) | — |

"Busy" = an export or copy runs (`exporting`), a dialog is open (`modalOpen`: AI, bug report, ask), or an update installs.

## How it works
- Rust: custom items are `MenuItem` / `CheckMenuItem` kept by id in `MenuItems`. `on_menu_event`: `undo`/`redo` → `menu` event to the focused window; `github`/`releases` (`menu_native`) → `open`; every other id → `menu` event to the editor window `main`.
- Page: `menuRun(id)` runs `MENU_ACT[id]` only if `menuState()[id].on`; a stale click does nothing. After any run, and from `syncUI`, `histUI`, `applyLeft`, `applyHints`, `applyTheme`, `exportLock`, `updUI`, `aiUI`, `openEd`, `closeEd` and a `hidden` change of a dialog, `menuSync()` sends `menuState()` to `menu_state` (once per frame, only when it changed). Each entry: `on` (enabled), `check` (tick), `text` (title).
- macOS flips a check item's tick on click; the re-sync after the run puts the page's value back, so a theme item never shows two ticks.
- Theme and Show Hints from the menu are also sent to an open Settings window (`editor` event with `x`), which shows them at once.
- Replace Image… uses the native dialog: WebKit opens a file input only from a click in the page, and a menu event is not one. `imgType` reads the type from the first bytes.

## Adding an item
1. `menu()`: `item(id, "Title", accelerator)` or `tick(...)` in the right submenu (Apple's order: app, File, Edit, View, Window, Help).
2. `app.js`: the action in `MENU_ACT`, its `on` (and `check`/`text`) in `menuState()`. The self-test (`app_menu`) fails when a state entry has no action.
3. If the state depends on something new, call `menuSync()` where it changes.
4. This doc's table; the shortcut in the page's own hint or tooltip if it has one.

## Limits
- Accelerators always use ⌘: the menu sees keys before the page, so a bare key (Shift+0, +, −, ↑/↓) would fire while typing in a text field. The page keeps its own bare-key shortcuts (Shift+0/1/2, +/−, ↑/↓) in `keydown`.
- The menu was not opened by hand in this change (no Accessibility access for a script read, no synthetic clicks): the self-test checks the page side and `menu_state`; the manual checklist in [testing.md](../testing.md) covers the rest.
- Related: [native-bridge.md](native-bridge.md#menu-events), [architecture.md](architecture.md).
