---
created: 2026-11-30
updated: 2026-11-30
---
# Text style levels

## Contents
- [Levels](#levels)
- [Keys](#keys)
- [Behaviour](#behaviour)
- [Code](#code)

## Levels
Defaults > Global > Overrides (user, 2026-11-30).
1. **Defaults**: Settings → Fonts → Defaults, stored in `X` (`dfont`, `dweight`, `dsize`, `dlh`, `dls`, `dsubFont`, `dsubWeight`, `dsubSize`, `dsubLh`, `dsubLs`). Not part of undo.
2. **Global**: Title style / Subtitle style in the inspector, stored in `G`. A key follows its default until it is changed here; changed keys are listed in `G.own` and their row label is blue (`.ovr`).
3. **Overrides**: per-frame values in `c.ov` (title text, sizes, align, layout); a frame without one uses the global value (`eff`).

## Keys
Only the keys in `DMAP` have a default: font, weight, size, line height, letter spacing for title and subtitle. Colours, align, layout keep fixed defaults from `DEF`.

## Behaviour
- Changing a default copies it at once into every global key not in `G.own`, redraws, and reloads fonts when a font or weight changed. Frames with an override keep it.
- Changing a global value adds its key to `G.own`.
- Double-click a blue global label, or right-click it → Reset to default: the value goes back to the default and the key follows it again (`resetGlobal`).
- Reset to defaults clears `G.own`.
- Undo/redo restore `G` with `G.own`; keys that follow take the current defaults (defaults are not in the history).
- Settings saved before this feature have no `G.own`: a global key that differs from its default counts as changed.

## Code
`src/app.js`: `DMAP`, `defOf`, `GDK`, `ownG`, `followDefaults`, `resetGlobal`; `set()` (scopes `g` and `x`), `restore`, `loadSettings`, `#resetG`, the `#pGlobal` context menu and double-click, the `.ovr` mark in `syncUI`. Decision: [0006](../decisions/0006-global-style-follows-defaults.md). Terms: [GLOSSARY](../GLOSSARY.md).
