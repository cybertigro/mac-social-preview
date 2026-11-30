# Social Previews (Mac app)

Tauri 2 app: an editor page in a WKWebView plus a Rust side. Start with `docs/STATUS.md`, `docs/INDEX.md`, `docs/GLOSSARY.md`.

- The editor is `src/index.html`, `src/app.css`, `src/app.js`: edit them directly ([decision 0004](docs/decisions/0004-src-is-the-source.md)). It came from a Claude artifact (`context/archive/artifact-v120.html`), which no longer exists.
- App menu (user, 2026-12-01): every user-facing editor action has a menu bar item. Adding, renaming, moving or removing an action (button, context-menu item, shortcut, toggle) updates `menu()` in `lib.rs`, `MENU_ACT` / `menuState()` in `app.js` and `docs/features/app-menu.md` in the same change.
- Native side: `src-tauri/src/lib.rs`; bridge: `src/native.js`. API keys never reach the page.
- Two apps (user, 2026-11-30): **Social Previews Dev** (`pro.ihar.social-previews.dev`, `src-tauri/tauri.dev.conf.json`) for every local build, never updates; **Social Previews** (`pro.ihar.social-previews`) only from releases, updates from GitHub. They never replace each other, so updates can be tested on the release app.
- After every rebuild the user expects the app in `/Applications`, restarted (user, 2026-11-30): `pnpm build` = dev build + `scripts/install.sh dev`. `pnpm build:only` skips installing.
- Release: bump `version` in `src-tauri/tauri.conf.json` and `Cargo.toml`, commit, `pnpm release "notes"` (needs the updater key `~/.tauri/social-previews.key`); it publishes; the installed release app gets it through its Update button. See `docs/features/updates.md`. Tests: `cd src-tauri && cargo test`, `scripts/selftest.sh` (needs the Mac in use). See `docs/testing.md`.
