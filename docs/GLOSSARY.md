---
created: 2026-11-29
updated: 2026-12-01
---
# Glossary

| Term | User says | Meaning | Code / docs |
|---|---|---|---|
| app menu | меню, меню в менюбаре, менюбар, верхнее меню | the macOS menu bar of the app: every editor action as an item, enabled and ticked by the page | `menu()`, `menu_state` in `lib.rs`; `MENU_ACT`, `menuState`, `menuRun` in `app.js`; [app-menu](features/app-menu.md) |
| frame | превью, картинка, фрейм | one output format on the canvas (e.g. Instagram · Post 1080×1080) | `app.js` `F`, `.frame` |
| network | сеть, соцсеть, лейбл сети | a group of frames for one social network; its row label selects them all | `.rlbl`, `#nets` |
| marquee | рамка, выделять рамкой | drag on empty canvas to select frames | `marqMove` in `app.js` |
| overlay | оверлей, затемнение, цвет оверлея | color layer under the text: a gradient from the text's edge (top/bottom) or a flat fill (center). Own sidebar section Overlay (global and per frame): Opacity (`dim`) and Color (`dimColor`, default black); both can be overridden per frame | `overlay()`, `G.dim`, `G.dimColor`, `drawNow` in `app.js`; `#gOverlay`, `#oOverlay` |
| export toast | тост, тост экспорта | bottom toast with progress, then the result and Show folder | `.dtoast`, `dtShow` |
| copy to clipboard | copy to clipboard, копировать в буфер | frame context-menu item: the same file Export would save (format, scale, quality of the frame's export settings) onto the system clipboard (`copy_file`); one frame at a time | `copyFrame` in `app.js`, `copy_file` in `lib.rs` |
| export footer | кнопка экспорта в футере, подложка | export button pinned to the bottom of the inspector | `.xfoot` |
| save folder | папка, локация папки | where exports are written | `X.folder`, `pick_folder` |
| line height | line height, межстрочный | title / subtitle line box as % of the font size (`G.lh`, `G.subLh`; defaults `X.dlh`, `X.dsubLh`) | `drawNow` in `app.js` |
| letter spacing | letter spacing, трекинг | extra space between letters as % of the font size, may be negative (`G.ls`, `G.subLs`; defaults `X.dls`, `X.dsubLs`) | `ctx.letterSpacing` in `drawNow` |
| text style levels | дефолты, глобал, оверрайды, 3 уровня оверрайда | Defaults (Settings → Fonts, `X.d*`) > Global style (`G`) > frame overrides (`c.ov`); a global key in `G.own` no longer follows its default | `DMAP`, `followDefaults`, `G.own` in `app.js`, [text-style-levels](features/text-style-levels.md) |
| settings window | сеттинги, окно сеттингов, настройки | Settings as its own native window (`settings`, the page with `?settings`), only the close button; changes go to the editor window | `SETWIN`, `toMain`, `fromSettings` in `app.js`; `open_settings` in `lib.rs`; [decision 0007](decisions/0007-settings-window.md) |
| font list | список шрифтов | Settings → Fonts section listing built-in, Google and uploaded fonts (plus one System fonts summary row), with adding by Google name and uploading files | `#fontList`, `renderFonts` |
| font combo | комбо, поиск по шрифтам | the searchable font picker: a text field over a hidden font select with a filtered list | `.fcin`, `#fontMenu`, `fcOpen` in `app.js`, [DESIGN](DESIGN.md#components) |
| system fonts | шрифты из системы, папка Fonts, системные шрифты | fonts installed on the Mac, offered under "System" in the font combos, drawn by family name | `sysFonts`, `sysOnly`, `font_families` in `lib.rs`, [decision 0008](decisions/0008-system-fonts-by-name.md) |
| update button | зелёная кнопка обновления | top bar button shown when a newer release is found; installs it and restarts | `#updBtn`, `updInstall` |
| align | align, выравнивание | horizontal alignment, set separately for the title (`align`, "Title align") and the subtitle (`subAlign`, "Subtitle align"); both global ("Align" in Title style / Subtitle style) and per frame ("Title align" / "Subtitle align" next to the sizes) | `drawNow`, `shared()` in `app.js` |
| networks panel | слои, слои в сайдбаре, левый сайдбар | the left sidebar listing networks and their frames, with drag to reorder and an eye button per network and frame to hide or show it on the canvas; toggled by `#lt` | `#left`, `#nets`, `renderNets` |
| canvas empty state | хинт, что нет артбордов | centre-of-canvas note shown when every frame is hidden; points to the eye buttons in the networks panel (or to the panel toggle while it is closed) | `#vpEmpty`, `applyEmpty` |
| hint line | хинты, хинты на экране снизу | the line at the bottom of the canvas that explains what the pointer is over; Settings → General → Hide hints turns it off | `#hud`, `HINTS`, `applyHints` |
| fold a section | колапсить секции | hide a sidebar section's contents by clicking its header | `.phb`, `applySecs`, `X.closedSecs` |
| export settings | export, export settings | the sidebar section with format, scale, quality and the save folder (global and per frame) | `#pGlobal`, `#pFrame` sections in `index.html` |
| artifact | артефакт | the Claude artifact the app came from; gone, kept only as history | `context/archive/artifact-v120.html` |
| self-test | — | background check of the real app window | `scripts/selftest.sh`, [testing.md](testing.md) |
