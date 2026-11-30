---
created: 2026-11-30
updated: 2026-11-30
---
# Updates

## Contents
- [Dev and release apps](#dev-and-release-apps)
- [How the app updates](#how-the-app-updates)
- [Publishing a release](#publishing-a-release)
- [Keys](#keys)
- [Limits](#limits)

## Dev and release apps
| | Social Previews Dev | Social Previews |
|---|---|---|
| Identifier | `pro.ihar.social-previews.dev` | `pro.ihar.social-previews` |
| Config | `tauri.conf.json` + `tauri.dev.conf.json` | `tauri.conf.json` |
| Built by | `pnpm build` (`scripts/build.sh dev`) | `pnpm release` (`scripts/build.sh release`); reaches the installed app as an update |
| Installed to | `/Applications/Social Previews Dev.app` | `/Applications/Social Previews.app` |
| Icon | the app mark on orange (`src-tauri/icons-dev`, from `scripts/make-icon.py --dev`) | the app icon (`src-tauri/icons`) |
| Updates | never (`update_check` refuses; General shows a dev note instead of update controls; build number marked `· dev`) | from GitHub Releases |
| Data | its own localStorage, IndexedDB, window state | its own |

Both are signed with the Apple Development identity; the Keychain items are shared (service `social-previews`), so each app asks once for access. The self-test builds with the dev identity.

## How the app updates
- `tauri-plugin-updater`, configured in `src-tauri/tauri.conf.json` → `plugins.updater`: endpoint `https://github.com/cybertigro/mac-social-preview/releases/latest/download/latest.json` and the update public key.
- Check: `update_check` (Rust) reads `latest.json`; a newer version is kept in `PendingUpdate` and returned as `{version, notes}`.
  - Automatically 3 s after launch when Settings → General → "Check automatically after launch" is on (`X.autoUpdate`, default on); quiet: errors and "up to date" show nothing.
  - By hand: Settings → General → "Check for updates"; the status just left of the button says Checking… / You have the latest version / Version x is available / Could not check: … (cut with …, full text on hover)
- Found: the green "Update to x" button appears at the right of the top bar, and in Settings → General a green "Update to x" takes the place of "Check for updates".
- Install only on a click of either: `update_install` downloads (progress in the bottom toast, `update-progress` events), replaces the installed app and restarts it as one instance (`relaunch`, script `RELAUNCH_SH`: a detached `sh` waits up to 10 s for the old process to end (still running: `open -n`), then up to 5 s until LaunchServices no longer lists the bundle id (`lsappinfo find`), then `open`s the bundle and checks within 3 s that a process runs from it, up to 3 tries; the app quits). The LaunchServices wait matters: it drops a quit app ~0.1 s after the process ends, and an `open` in that gap sends "reopen" to the dead process (CoreServicesUIAgent: `-600 procNotFound`) and launches nothing; this is why 0.1.9 → 0.1.10 did not come back. Tauri's own `restart` runs `open -n -g` while the old process lives, which leaves the new instance on a second Dock icon and in the background; it is used only when the binary is not inside an `.app`. A failure shows "Update failed" and the reason in General.
- Versions are compared by `version` in `tauri.conf.json` (semver), not by the build number.
- A self-test never checks: the updater plugin is off and `update_check` refuses.

## Publishing a release
1. Bump `version` in `src-tauri/tauri.conf.json` (and `Cargo.toml`, kept the same).
2. Commit on `main`.
3. `pnpm release "notes"` (`scripts/release.sh`): builds the release app (`scripts/build.sh release`), writes `latest.json` (`darwin-aarch64`: signature + URL), tags `vX.Y.Z`, pushes `main` and the tag, creates the GitHub release with `Social-Previews.app.tar.gz` and `latest.json`. It does not touch the installed release app: that one updates itself through its Update button. `scripts/install.sh release` installs a local release build by hand (e.g. the first install).
The script stops when the tree is dirty or the tag exists.

## Keys
- Update signing key: `~/.tauri/social-previews.key` (no password), public part in `tauri.conf.json`. Only this Mac has the private key; losing it means installed apps can no longer verify new updates (a new key needs a manual reinstall). Back it up outside the repo.
- `scripts/build.sh release` passes it to Tauri as `TAURI_SIGNING_PRIVATE_KEY`; the build fails without it.
- Separate from the Apple Development code signature (`bundle.macOS.signingIdentity`).

## Limits
- Apple Silicon only (`darwin-aarch64`); an Intel Mac gets no update.
- Not notarized: a first install on another Mac needs System Settings → Privacy & Security → Open Anyway (or the `curl … | tar` install in `README.md`, which sets no quarantine flag); updates after that install without it. The README install commands rely on the asset name `Social-Previews.app.tar.gz` and its `Social Previews.app` root; keep them in sync with `scripts/release.sh`.
