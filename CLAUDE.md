# Social Previews (Mac app)

Tauri 2 app: an editor page in a WKWebView plus a Rust side. Start with `docs/STATUS.md`, `docs/INDEX.md`, `docs/GLOSSARY.md`.

- The editor is `src/index.html`, `src/app.css`, `src/app.js`: edit them directly ([decision 0004](docs/decisions/0004-src-is-the-source.md)). It came from a Claude artifact (`context/archive/artifact-v120.html`), which no longer exists.
- Native side: `src-tauri/src/lib.rs`; bridge: `src/native.js`. API keys never reach the page.
- Build: `pnpm build` (signed with the user's Apple Development identity). It ends with `scripts/install.sh`: the app goes into `/Applications` and is restarted. After every rebuild the user expects exactly that (user, 2026-11-30); `pnpm build:only` skips it. Builds need the updater key `~/.tauri/social-previews.key`.
- Release (self-update for installed apps): bump `version` in `src-tauri/tauri.conf.json` and `Cargo.toml`, commit, `pnpm release "notes"`. See `docs/features/updates.md`. Tests: `cd src-tauri && cargo test`, `scripts/selftest.sh` (needs the Mac in use). See `docs/testing.md`.
