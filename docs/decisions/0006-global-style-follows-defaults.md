---
created: 2026-11-30
updated: 2026-11-30
status: accepted
---
# Global text style follows the Settings defaults through an explicit list of changed keys
Context: the user wants three levels, Defaults > Global > Overrides: a global value not changed by hand must take a new default at once. `G` is read directly in many places (drawing, fonts, UI) and is saved and undone as one object.
Decision: `G` keeps concrete values; `G.own` lists the global keys changed by hand. A default change copies itself into every key not in `G.own` (`followDefaults`). Reset clears the list; the context-menu reset removes the key.
Rejected: storing `undefined` in `G` for inherited keys (every reader of `G` would need a resolver); treating a key as inherited when it equals the old default (a value chosen by hand that happens to equal the default would start following it). The equality rule is used only once, to migrate settings saved before `G.own`.
Consequences: every write to a `DMAP` key in the global scope must go through `set('g',…)` or update `G.own` itself. Docs: [text-style-levels](../features/text-style-levels.md).
