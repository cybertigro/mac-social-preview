---
created: 2026-11-30
updated: 2026-11-30
---
# Updates

## Contents
- [How the app updates](#how-the-app-updates)
- [Publishing a release](#publishing-a-release)
- [Keys](#keys)
- [Limits](#limits)

## How the app updates
- `tauri-plugin-updater`, configured in `src-tauri/tauri.conf.json` → `plugins.updater`: endpoint `https://github.com/cybertigro/mac-social-preview/releases/latest/download/latest.json` and the update public key.
- `check_for_update` in `src-tauri/src/lib.rs` runs 3 s after launch (never in a self-test): if `latest.json` names a newer version, it downloads the signed archive, replaces the installed app and restarts it. The page shows "Updating to x…" (event `update`); a failure shows "Update failed: …" (event `update-failed`). No network or no newer version: nothing happens.
- Only launch triggers a check; an app left open does not update until it is restarted.
- Versions are compared by `version` in `tauri.conf.json` (semver), not by the build number.

## Publishing a release
1. Bump `version` in `src-tauri/tauri.conf.json` (and `Cargo.toml`, kept the same).
2. Commit on `main`.
3. `pnpm release "notes"` (`scripts/release.sh`): builds (`scripts/build.sh`), writes `latest.json` (`darwin-aarch64`: signature + URL), tags `vX.Y.Z`, pushes `main` and the tag, creates the GitHub release with `Social-Previews.app.tar.gz` and `latest.json`, installs the build locally.
The script stops when the tree is dirty or the tag exists.

## Keys
- Update signing key: `~/.tauri/social-previews.key` (no password), public part in `tauri.conf.json`. Only this Mac has the private key; losing it means installed apps can no longer verify new updates (a new key needs a manual reinstall). Back it up outside the repo.
- `scripts/build.sh` passes it to Tauri as `TAURI_SIGNING_PRIVATE_KEY`; the build fails without it.
- Separate from the Apple Development code signature (`bundle.macOS.signingIdentity`).

## Limits
- Apple Silicon only (`darwin-aarch64`); an Intel Mac gets no update.
- Not notarized: a first install on another Mac needs System Settings → Privacy & Security → Open Anyway; updates after that install without it.
