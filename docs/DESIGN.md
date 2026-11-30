---
created: 2026-11-29
updated: 2026-11-30
---
# DESIGN

## Contents
- [Concept](#concept)
- [Principles](#principles)
- [Tokens](#tokens)
- [Interface](#interface)
- [Components](#components)

Source of the look: `src/app.css` (edited directly, [decision 0004](decisions/0004-src-is-the-source.md)); it started as the Social Previews artifact's styles.

## Concept
A design-tool file: layers left, infinite canvas centre, inspector right — modelled on Figma's editor. For people who need one picture as previews for every social network and export them in one go.

## Principles
- Dense, quiet chrome; the frames on the canvas are the only colour.
- One accent, `--blue`, only for selection, primary buttons, focus and progress.
- Toasts are the one inverted surface: dark on the light theme, light on the dark theme. The top bar and its menus are dark in both themes.
- Colours only through tokens; shadows are black at an alpha (`rgb(0 0 0/…)`), the one literal allowed. Exception: data-URI icons (select chevron, checkbox marks) cannot read variables and repeat the `--mute` / `--ink` values; change them together.
- Toasts sit above every dialog (z 60/61); a message shown while the export result is up goes above it instead of replacing it.
- Disabled buttons fade (buttons 45%, segments 40%), keep the default cursor and do not react to hover. Segmented buttons and the folder field ease their hover in .15s; the drop zone and history cards have no hover, they ease their selected border in .15s.
- During an export the inspector and the networks panel fade to 55% (`body.exporting`) and are inert.
- The canvas hint line is centred and may use the canvas width less 12px a side; it wraps to two lines, then is cut.
- Every control has a hint in the bottom hint line (`.hud`).
- The interface is not selectable (`html{user-select:none}`); only text fields (`input`, `textarea`, `[contenteditable]`) are. Text worth copying gets a Copy button (bug report email).

## Tokens
All on `:root` in `src/app.css`, light/dark through `light-dark()`; `data-theme` forces one.

| Token | Light / dark | For |
|---|---|---|
| `--bar`, `--barInk` | #2c2c2c / #fff | top bar (same in both themes) |
| `--panel` | #fff / #2c2c2c | sidebars, dialogs, export footer |
| `--canvas` | #f5f5f5 / #1e1e1e | canvas and page background; also the native window background (`CANVAS_LIGHT` / `CANVAS_DARK` in `src-tauri/src/lib.rs` mirror it) |
| `--ink`, `--mute` | #1e1e1e·#757575 / #fff·#b3b3b3 | text, secondary text |
| `--line` | #e6e6e6 / #444 | separators, borders |
| `--field`, `--hover` | #f5f5f5·#f0f0f0 / #383838 | inputs, hover fills |
| `--blue`, `--blueSoft` | #0d99ff, #e5f4ff / #0c3a5c | selection, primary, focus; selected rows |
| `--knob` | #fff | the switch knob only |
| `--blueHover` | #0b8eeb | hover of filled blue buttons (`.btn.blue`, `.dtbtn`) |
| `--green`, `--greenHover` | #14ae5c, #12a457 | only the Update buttons (top bar `.tb.updbtn`, Settings `.btn.green`) when a new version is ready; nowhere else |
| `--onAccent` | #fff | text and icons on filled colour (blue, green buttons, menus, editor size tag) |
| `--barLine`, `--barMute`, `--barHover` | #2c2c2c/#444, #b3b3b3, #383838 | top bar border, secondary text, button hover |
| `--menu`, `--menuLine` | #1e1e1e, #444 | the zoom and context menus: dark in both themes, like the top bar (deliberate). Items start 12px in; the info at the right (export settings, shortcut) sits at least 16px from the item text; a 16px check column is reserved only in a menu with checkable items (zoom levels). Frame menu: Export ("Export N frames" for several; export settings) · Copy to clipboard (the same file as Export, same settings shown; in a plain browser a PNG; off for several frames) | Actual size (Shift+0) · Focus (fit the selection, Shift+2, as `#zSel`) | Reset overrides |
| `--guide`, `--guideFill`, `--guideSoft` | #ff3b30, 22% of it, 30% of it | padding and gap guides on the canvas only (`--guideSoft`: the dashed outline of an active padding guide) |
| `--thumb` | = `--ink` | slider thumb; set on `input[type=range]` |
| `--danger`, `--dangerHover` | #c5221f/#ff6b5e, #e5484d | error text (AI note), delete hover |
| `--switchOff` | #cfcfcf / #4a4a4a | switch track when off |
| `--checkA`, `--checkB` | #ccc, #fff | transparency checker under colour swatches |
| `--toast`, `--toastInk`, `--toastTrack` | #1e1e1e·#fff / #fff·#1e1e1e | toasts (inverted) |

Type: Inter 12px/1.4 UI, 13px fields and toasts; antialiased font smoothing on `body`. Breakpoint: 820px — below it the canvas (60vh) and inspector stack, the networks panel overlays, the export button pins to the screen bottom. Motion: toasts slide 24px + fade, .28s; none under reduced motion.

## Interface
48px top bar (name, undo/redo, zoom, settings, bug report, and the green Update button at the right when an update is found) · networks panel (resizable) · canvas (pan, zoom, marquee select, row labels select a network) · inspector (resizable 320–600px, default 320; every section has 12px above its header and below its last row, open or folded; every section folds on its header (title button `.phb`, no icon, fades to 60% on hover; `.sec.closed`; folded titles kept in `X.closedSecs`, so the global and frame Export settings fold together); every row shares one label column `--lc` = 30% of the inspector width but no wider than its widest visible label plus 4px (`--lcMax`, measured by `fitLabels`), so widening the inspector widens the controls and the labels only as far as they need; a label that does not fit is cut with … and shows its full text on hover (`fitLabels`); Title and Subtitle style each have Font, Weight, Size, Align, Line height (80–200%, title 110%, subtitle 130%), Letter spacing (−10…30%, 0), Color; a global text style row that no longer follows its Settings default has a blue label (`.ovr`, as frame overrides; double-click it to restore the default); every blue (overridden) label shows the `pointer` cursor, the sign that it can be restored (double-click or right-click); a blue padding letter keeps `ew-resize`, since it still scrubs; dragging sideways changes a value only on its value field (`.num`), slider, padding letter (`.pcell span`) or opacity field (`.opw`), never on the label column (cursor `ew-resize` only there); typography rows use `.prow.typo` (96px label column in Settings only); global settings or the selected frames; export settings (section "Export settings"); pinned export button) · dialogs: AI image (full window, fixed 52px header), Settings (in the app its own window, see [architecture](features/architecture.md): the panel fills it, no title row or close button of its own, the title bar has only the close button; in a plain browser the in-page dialog; tabs General | Fonts | AI on the shared `.seg` control, sticky with the title in `.dlg-top`; General has three sections, Appearance (theme), Hints (Hide hints — turns off the canvas hint line `.hud`, `X.hideHints`) and Version (version with Check for updates at the right — replaced there by a green Update to x when an update is found — build, auto-check after launch); Fonts has two sections, Defaults (per text: font and weight, Size, Line height, Letter spacing — the global text style follows them until changed, see [text-style levels](features/text-style-levels.md)) and Font list (the user's fonts, then one row "System fonts" with their count; the font pickers are font combos with the system fonts under a "System" header); all panels share one grid cell (`.setpanes`), inactive ones `visibility:hidden` + `inert`, so the dialog keeps the tallest tab's height), Bug report, Ask — dialog content scrolls under a sticky header (`.dlg-h`), at most the window height minus 40px. States: empty image drop zone, empty canvas (every frame hidden: `#vpEmpty` in the canvas centre, eye-off icon, "All frames are hidden" and a line pointing to the eye buttons in the networks panel, or first to the panel toggle `#lt` while the panel is closed; `applyEmpty`), export progress toast, error toasts.

## Components
<!-- components-index:start -->
### Atoms
| Name | Path | Figma node | Variants / props | Updated |
|---|---|---|---|---|
| btn | src/app.css `.btn` | — | `blue`, `full`, `link`; every button eases its hover colour in .15s (none under reduced motion); filled ones darken a little (`--blueHover`, `--greenHover`) | 2026-11-30 |
| switch | src/app.css `.switch`, `.prow.tog` | — | on/off: label on the left, switch (34×20, 16px knob) at the right edge (Title / Subtitle shadow, Hide hints, auto-check for updates). Markup `<label class="switch"><input type="checkbox"><span></span></label>`: the invisible checkbox keeps clicks, focus and state, the span draws track and knob (`--knob`) | 2026-11-30 |
| seg | src/app.css `.seg` | — | segmented control, `data-s`/`data-k`; text or 16px stroke icons (Align: three lines left/center/right; Position: frame with a bar top/middle/bottom), icons carry `aria-label` and `title` | 2026-11-30 |
| toast | src/app.css `.toast` | — | plain message | 2026-11-29 |
| dtoast | src/app.css `.dtoast` | — | `busy` (spinner), `folder` (Show folder), result; a running counter (update download %) sits in `.dtnum`, 5ch wide, tabular digits, right-aligned, so the toast keeps its width (`dtShow` 4th argument) | 2026-11-30 |

### Components
| Name | Path | Figma node | Built from | Updated |
|---|---|---|---|---|
| frame | src/app.js frames render | — | canvas, label, open button | 2026-11-29 |
| row label | src/app.css `.rlbl` | — | text button | 2026-11-29 |
| export footer | src/app.css `.xfoot` | — | btn | 2026-11-29 |
| folder picker row | src/app.css `.fpick` | — | `.fpath`, btn | 2026-11-29 |
| font combo | src/app.js `fcOpen`/`fcRender`, src/app.css `.fcin`, `.fmenu` | — | a search field (`input.fcin`, role combobox, looks like a select) over each font select (Title/Subtitle style Font, Settings Defaults), the select hidden and keeping the value; one shared list `#fontMenu` in the dark menu style (`.zmenu`), fixed under the field or above it when there is more room, up to 320px, scrolls: the user's fonts, then a "System" header and the system fonts; ✓ on the current font, the active row blue; typing filters by substring (Russian-layout keys read as English), ↑/↓ move, Enter or click applies, Esc or leaving the field keeps the current font; ⌘Z/⇧⌘Z in the field undo/redo the editor, not its text; the list scrolls only when the active row is out of sight, and only as far as needed; "No fonts found" when nothing matches | 2026-11-30 |
<!-- components-index:end -->
