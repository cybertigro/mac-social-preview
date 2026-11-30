---
created: 2026-11-29
updated: 2026-12-01
---
# Docs index

Last full review: 2026-11-29 (initial).

- [STATUS.md](STATUS.md) — where work stopped, what is next
- [GLOSSARY.md](GLOSSARY.md) — the user's words → project terms
- [DESIGN.md](DESIGN.md) — tokens, principles, component index
- [testing.md](testing.md) — tests, background self-test, manual checklist

## Features
- [features/architecture.md](features/architecture.md) — Tauri shell, files, build, what differs from the artifact, limits
- [features/updates.md](features/updates.md) — self-update from GitHub Releases, publishing a release, keys
- [features/text-style-levels.md](features/text-style-levels.md) — Defaults > Global > Overrides for title and subtitle text style
- [features/app-menu.md](features/app-menu.md) — the macOS menu bar: every editor action, states, how to add an item
- [features/native-bridge.md](features/native-bridge.md) — page ↔ Rust commands, Keychain keys, AI requests, menu events

## Decisions
- [0001](decisions/0001-tauri-shell-around-the-artifact-page.md) — Tauri shell around the artifact page
- [0002](decisions/0002-keys-and-ai-requests-in-rust.md) — API keys and AI requests live in Rust
- [0003](decisions/0003-port-script-from-the-artifact.md) — the page is produced from the artifact by a script (superseded by 0004)
- [0004](decisions/0004-src-is-the-source.md) — `src/` is the source; the artifact is history
- [0005](decisions/0005-updates-from-github-releases.md) — self-update from public GitHub Releases
- [0007](decisions/0007-settings-window.md) — Settings is its own window; the editor window owns and saves the state
- [0008](decisions/0008-system-fonts-by-name.md) — system fonts are drawn by family name; Rust lists only names
- [0009](decisions/0009-app-menu-with-every-action.md) — the app menu carries every editor action; ⌘ accelerators only; state from the page
- [0006](decisions/0006-global-style-follows-defaults.md) — global text style follows the Settings defaults through an explicit list of changed keys

## Marketing
- [marketing/BRANDING.md](marketing/BRANDING.md) — draft
- [marketing/TONE-OF-VOICE.md](marketing/TONE-OF-VOICE.md) — draft
