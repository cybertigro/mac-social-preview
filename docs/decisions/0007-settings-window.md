---
created: 2026-11-30
updated: 2026-11-30
status: accepted
---
# Settings is its own window, the editor window owns the state
Context: the user wants Settings as a separate window with only the close button. All editor state (`G`, `X`, frames) lives in one page and is saved as one localStorage record; fonts live in IndexedDB; both windows share the app's WebKit data store.
Decision: a second webview window `settings` loads the same page with `?settings` (`SETWIN`). It shows only the Settings panel, never saves the editor's record, and sends every settings change to the editor window as a `settings` event (`toMain`: the settings keys `SETK` of `X`, plus `fonts`, `keys`, `upd`, `install`, `hello`). The editor applies them through its own paths (`fromSettings`: `set('x',…)`, Google font links, `reloadUpFonts`, `keysInit`, `updInstall`) and saves. The editor sends update state back (`editor` event). Uploaded font files are written to IndexedDB by the Settings window; the editor reads them again.
Rejected: two pages saving the same record (each would overwrite the other's stale copy); a separate settings page with its own code (duplicates the font, key and update logic); `storage` events between webviews (not dependable across WKWebViews, still one shared record).
Consequences: a new settings control must add its key to `SETK` (or send its own flag) and be applied in `fromSettings`. The in-page dialog stays for a plain browser. Docs: [architecture](../features/architecture.md), [native-bridge](../features/native-bridge.md).
