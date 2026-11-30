---
created: 2026-12-01
updated: 2026-12-01
status: accepted
---
# The app menu carries every editor action
Context: the menu bar had only the app menu, Edit and Window; the editor's actions lived in buttons, the frame context menu and bare-key shortcuts. The user asked for a full menu and a rule to keep it current (2026-12-01).
Decision: every user-facing action gets a menu item ([app-menu.md](../features/app-menu.md)); Rust builds the menu and forwards ids, the page owns actions (`MENU_ACT`) and state (`menuState` → `menu_state`: enabled, tick, title). Accelerators always include ⌘. Replace Image… uses the native file dialog (`pick_image`).
Rejected: bare-key accelerators matching the page (Shift+0, +, −) — the menu sees keys first and would eat them in text fields; state kept in Rust — it would duplicate the editor's selection, dialogs and export lock; the page's file input from a menu event — WebKit opens it only on a user click.
Consequences: a new or changed action updates `menu()`, `MENU_ACT`, `menuState()` and app-menu.md in the same change (project CLAUDE.md); state changes must reach `menuSync()`; the self-test fails on a state entry without an action.
