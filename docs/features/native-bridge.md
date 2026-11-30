---
created: 2026-11-29
updated: 2026-12-01
---
# Native bridge

## Contents
- [How the page reaches Rust](#how-the-page-reaches-rust)
- [Commands](#commands)
- [API keys](#api-keys)
- [AI requests](#ai-requests)
- [Menu events](#menu-events)

## How the page reaches Rust
`src/native.js` runs before `app.js` and sets `window.claude = {use}` so the editor code works unchanged:
- `use('desktop')` → `{native:true, fs:{writeFile,mkdir,exists}, os:{platform→'darwin', homedir}, shell:{openPath, showItemInFolder}, app.dock.setIcon (no-op)}`.
- `use('downloads')` → `{save({filename,data})}` → `save_download`.
- `window.__native = {invoke, listen}` for code that calls commands directly (keys, AI, picker, reveal, mail, menu).
Binary data goes as the raw IPC body; paths and names go percent-encoded in headers (`x-path`, `x-name`), decoded in Rust. `~/` expands to `$HOME` in Rust.

## Commands
All in `src-tauri/src/lib.rs`.

| Command | Args | Does |
|---|---|---|
| `home_dir` | — | `$HOME` |
| `fs_mkdir` | `path` | `create_dir_all` |
| `fs_exists` | `path` | bool |
| `fs_write` | raw bytes, `x-path` | writes the file, creating parent folders |
| `save_download` | raw bytes, `x-name` | writes to `~/Downloads/<name>`, `name 2.ext`… if taken; returns the path |
| `reveal` | `path`, `file?` | `open -R path/file` or `open path`, then `open -a Finder` (Finder to the front). Show folder passes the file only when one was saved |
| events `settings` / `editor` | — | Settings window → editor: settings keys and flags (`toMain`); editor → Settings window: update state ([decision 0007](../decisions/0007-settings-window.md)) |
| `copy_file` | raw bytes of an exported file | puts them on the general pasteboard under the type read from their first bytes (`uti_of`: `public.png`, `public.jpeg`, `com.compuserve.gif`, `public.mpeg-4`; NSPasteboard via the Objective-C runtime, on the main thread); refuses anything else |
| `font_families` | — | installed font family names, sorted, hidden (`.`-prefixed) and unquotable names dropped (CoreText); the page draws them by name ([decision 0008](../decisions/0008-system-fonts-by-name.md)) |
| `open_mail` | `url` | `open mailto:…`; refuses other schemes; fails when no mail app is set up |
| `pick_folder` | `start?` | native folder dialog titled "Save previews to"; returns the path or null |
| `key_status` | — | `{openai:bool, google:bool}` from the items' attributes (`security find-generic-password` without `-w`), so no Keychain password prompt; the secret is read only by `ai_request` |
| `key_set` | `provider`, `value` | saves to Keychain; empty removes; validates the key shape |
| `ai_request` | `provider`, `url`, `json?`, `form?` | POST with the provider's key; see below |
| `menu_state` | `state` | enables, ticks and renames app menu items ([app-menu](app-menu.md)) |
| `pick_image` | — | system file dialog for images; returns the file's raw bytes, empty when cancelled |
| `open_settings` | — | opens the Settings window (or brings it forward); see [architecture](architecture.md) |
| `fit_window` | `width`, `height`, `center` | Settings window only: inner size in points; `center` places it on the editor window |
| `close_window` | — | closes the calling window; refused for the editor window |
| `window_ready` | — | the page has painted: makes the transparent launch window visible and focuses it (once; nothing in a self-test) |
| `set_window_theme` | `theme?`, `rgb?` | title bar theme (`light`/`dark`, null = system) and window background = the page's computed background; called by `applyTheme`, so resizing never shows white strips |
| `app_info` | — | `{version, build, channel}` (`channel` = `dev` for Social Previews Dev, else `release`): version from `tauri.conf.json`, build = local build time `YYYYMMDD.HHMM` stamped by `build.rs` (re-stamped when `src/` or `src-tauri/src` change) |
| `update_check` | — | `{version, notes}` of a newer release or null; keeps it for `update_install` ([updates.md](updates.md)) |
| `update_install` | — | downloads (events `update-progress` [got, total]), installs, restarts; on failure the found update stays for another try |
| `selftest_target` / `selftest_log` / `selftest_done` | — | self-test mode only ([testing.md](../testing.md)) |

## API keys
- macOS asks for the login password when the app reads a key and remembers "Always Allow" per code signature. Release builds are signed with a stable Apple Development identity, so the answer holds across rebuilds; an ad-hoc build (plain `cargo build`, the self-test binary) would ask again each time.
- Keychain service `social-previews`, accounts `openai` and `google` — the same items the artifact's desktop version wrote with `security`, so keys saved there are found by the app.
- The page shows `KEY_MASK` (12 bullets) in a field whose key exists. A changed value is sent to `key_set`; clearing the field removes the key; the mask itself is ignored.
- Validation: 8–300 chars of `[A-Za-z0-9_-.:]`, checked in the page (hint) and in Rust (`key_ok`, the rule that counts).
- A key left in localStorage by the browser version moves into the Keychain once on start (`keysInit`).

## AI requests
- `ai_request` takes `provider` `openai` | `google`; the URL must start with that provider's API host (`url_allowed`), so a key cannot be sent elsewhere.
- OpenAI: `Authorization: Bearer`; Google: `x-goog-api-key`.
- `json` is sent as JSON; `form` is multipart: `{name, text}` or `{name, png: base64}` (OpenAI image edits).
- No redirects are followed (a custom auth header would follow one to any host). Timeout 300 s. A non-2xx answer becomes the provider's `error.message` (or `error.status`, or `HTTP n`).
- Models, prices and request shapes live in `app.js` (`AIM`, `SHAPE`, `aiRun`).

## Menu events
The full menu, its items and states: [app-menu.md](app-menu.md). Bridge parts:
- event `menu` (Rust → page) carries the item id; Undo/Redo go to the focused window, every other editor action to `main`.
- `menu_state` (page → Rust) `{state: {id: {on?, check?, text?}}}`: enables, ticks and renames items; unknown ids are ignored.
- `pick_image` → raw bytes of the picked image (empty when cancelled): Replace Image… from the menu.
- Undo/Redo: `app.js` runs `document.execCommand` when `editingText()` (a textarea or a text, password or search input has focus), else the canvas `undo()` / `redo()`. The page's own ⌘Z keydown handler uses the same `editingText()`.
