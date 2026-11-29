---
created: 2026-11-29
updated: 2026-11-29
status: accepted
---
# API keys and AI requests live in Rust
Context: a page can never hold a secret safely: any script in it can read it. The artifact kept keys in the Keychain but read them back into JS to pass to curl.
Decision: Rust stores keys in the Keychain (`keyring`, service `social-previews`), makes the HTTPS request (`reqwest`, rustls) and attaches the key itself. The page only learns whether a key exists and sends the request body. A key goes only to its provider's API host.
Rejected: keys in localStorage or JS memory (readable by any script); curl via a shell (needs a generic command runner in the page).
Consequences: no generic `exec` in the bridge. Changing request shapes or models stays in `app.js`; adding a provider needs a host in `url_allowed` and an auth header in `ai_request`.
