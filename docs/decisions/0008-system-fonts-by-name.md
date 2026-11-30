---
created: 2026-11-30
updated: 2026-11-30
status: accepted
---
# System fonts are drawn by family name; only names cross the bridge
Context: the user wants the fonts installed on the Mac (macOS's own, `/Library/Fonts`, `~/Library/Fonts`) in the font pickers. Safari hides user-installed fonts from web pages, and WebKit has no Local Font Access API. A probe (headless WKWebView, canvas widths against fallbacks, macOS 27.2) showed that the app's WebKit draws every installed family by name, weights included; only hidden names (`.AppleSystemUIFont`) are not drawn.
Decision: Rust lists the family names (`font_families`: CoreText `CTFontManagerCopyAvailableFontFamilyNames`, hidden and unquotable names dropped, sorted). The page offers them under an optgroup "System" after its own fonts and draws them by name. Nothing is stored; the list is read on every start. Settings → Fonts → Font list shows one summary row "System fonts · N" (user, 2026-11-30).
Rejected: reading font files in Rust and registering them as `FontFace` (needed only if WebKit refused installed fonts; `.ttc` collections give only their first face, weights need mapping); scanning the font folders (CoreText already knows every family, including macOS's own).
Consequences: a system family has no `FontFace`, so the export font check counts it as present. A font removed from the Mac falls back to Inter on the next start. A font installed while the app runs appears after a relaunch. Docs: [architecture](../features/architecture.md), [native-bridge](../features/native-bridge.md).
