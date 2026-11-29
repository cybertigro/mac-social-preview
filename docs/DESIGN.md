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
- Toasts are the one inverted surface: dark on the light theme, light on the dark theme.
- Every control has a hint in the bottom hint line (`.hud`).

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
| `--green`, `--greenHover` | #14ae5c, #0f9950 | only the top bar's Update button (a new version is ready); nowhere else |
| `--toast`, `--toastInk`, `--toastTrack` | #1e1e1e·#fff / #fff·#1e1e1e | toasts (inverted) |

Type: Inter 12px/1.4 UI, 13px fields and toasts; antialiased font smoothing on `body`. Breakpoint: 820px — below it the canvas (60vh) and inspector stack, the networks panel overlays, the export button pins to the screen bottom. Motion: toasts slide 24px + fade, .28s; none under reduced motion.

## Interface
48px top bar (name, undo/redo, zoom, settings, bug report, and the green Update button at the right when an update is found) · networks panel (resizable) · canvas (pan, zoom, marquee select, row labels select a network) · inspector (resizable 320–600px, default 320; Title and Subtitle style each have Font, Weight, Size, Line height (80–200%, title 110%, subtitle 130%), Letter spacing (−10…30%, 0), Color; typography rows use `.prow.typo` with a 96px label column; global settings or the selected frames; export settings; pinned export button) · dialogs: AI image (full window, fixed 52px header), Settings (tabs General | Fonts | AI on the shared `.seg` control, sticky with the title in `.dlg-top`; General holds theme, version, build and updates (auto-check after launch, Check for updates, Update to x); Fonts has two sections, Defaults and Font list; all panels share one grid cell (`.setpanes`), inactive ones `visibility:hidden` + `inert`, so the dialog keeps the tallest tab's height), Bug report, Ask — dialog content scrolls under a sticky header (`.dlg-h`), at most the window height minus 40px. States: empty image drop zone, export progress toast, error toasts.

## Components
<!-- components-index:start -->
### Atoms
| Name | Path | Figma node | Variants / props | Updated |
|---|---|---|---|---|
| btn | src/app.css `.btn` | — | `blue`, `full`, `link` | 2026-11-29 |
| seg | src/app.css `.seg` | — | segmented control, `data-s`/`data-k` | 2026-11-29 |
| toast | src/app.css `.toast` | — | plain message | 2026-11-29 |
| dtoast | src/app.css `.dtoast` | — | `busy` (spinner), `folder` (Show folder), result | 2026-11-29 |

### Components
| Name | Path | Figma node | Built from | Updated |
|---|---|---|---|---|
| frame | src/app.js frames render | — | canvas, label, open button | 2026-11-29 |
| row label | src/app.css `.rlbl` | — | text button | 2026-11-29 |
| export footer | src/app.css `.xfoot` | — | btn | 2026-11-29 |
| folder picker row | src/app.css `.fpick` | — | `.fpath`, btn | 2026-11-29 |
<!-- components-index:end -->
