---
created: 2026-11-29
updated: 2026-11-29
status: accepted
---
# Tauri shell around the artifact page
Context: the user asked for a Mac app on Rust with the same features as the Social Previews Claude artifact (canvas editor, 10 formats, JPG/PNG/GIF/MP4/ZIP export, AI backgrounds, fonts, undo, save folder).
Decision: Tauri 2. The editor page (HTML/CSS/JS) runs in WKWebView as is; Rust takes over everything the artifact did through the Claude desktop API.
Rejected: a pure-Rust UI (egui/iced) — a rewrite of the canvas text layout, GIF/MP4 encoding, fonts and every control, many days of work and visibly different from the artifact; Electron — not Rust, ~10× the bundle.
Consequences: WebKit, not Chromium: no `ImageDecoder` (omggif fallback), WebCodecs H.264 present. The editor code stays one source shared with the artifact (see 0003). macOS-only native side.
