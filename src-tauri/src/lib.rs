//! Native side of Social Previews. The page (src/) is the editor, which started
//! as a Claude artifact; everything it needs from the system goes through these
//! commands: files in the save folder, the folder picker, Finder, mail, the
//! Keychain and the HTTP requests to OpenAI and Google.

use base64::Engine;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::process::Command;
use std::collections::HashMap;
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::{Emitter, Manager};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_window_state::StateFlags;

const KEYCHAIN_SERVICE: &str = "social-previews";
const PROVIDERS: [&str; 2] = ["openai", "google"];

fn home() -> PathBuf {
    std::env::var_os("HOME").map(PathBuf::from).unwrap_or_else(|| PathBuf::from("/"))
}

/// `~/x` and `~` resolve against the home folder; anything else is taken as given.
fn expand(p: &str) -> PathBuf {
    if p == "~" {
        home()
    } else if let Some(rest) = p.strip_prefix("~/") {
        home().join(rest)
    } else {
        PathBuf::from(p)
    }
}

fn err<E: std::fmt::Display>(e: E) -> String {
    e.to_string()
}

/// Header values must be ASCII, so the page sends paths percent-encoded.
fn percent_decode(s: &str) -> String {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn header_path(req: &tauri::ipc::Request, name: &str) -> Result<String, String> {
    let v = req
        .headers()
        .get(name)
        .ok_or_else(|| format!("EINVAL: missing {name}"))?
        .to_str()
        .map_err(err)?;
    Ok(percent_decode(v))
}

fn raw_body(req: &tauri::ipc::Request) -> Result<Vec<u8>, String> {
    match req.body() {
        tauri::ipc::InvokeBody::Raw(b) => Ok(b.clone()),
        _ => Err("EINVAL: expected raw bytes".into()),
    }
}

// ---------- files ----------

#[tauri::command]
fn home_dir() -> String {
    home().to_string_lossy().into_owned()
}

#[tauri::command]
fn fs_mkdir(path: String) -> Result<(), String> {
    std::fs::create_dir_all(expand(&path)).map_err(err)
}

#[tauri::command]
fn fs_exists(path: String) -> bool {
    expand(&path).exists()
}

/// Bytes arrive as the raw request body; the path in the `x-path` header.
#[tauri::command]
fn fs_write(request: tauri::ipc::Request) -> Result<(), String> {
    let path = expand(&header_path(&request, "x-path")?);
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir).map_err(err)?;
    }
    std::fs::write(&path, raw_body(&request)?).map_err(err)
}

/// What a browser download does: the file lands in ~/Downloads under a free name.
#[tauri::command]
fn save_download(request: tauri::ipc::Request) -> Result<String, String> {
    let name = header_path(&request, "x-name")?;
    let name = Path::new(&name)
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| "download".into());
    let dir = home().join("Downloads");
    std::fs::create_dir_all(&dir).map_err(err)?;
    let (stem, ext) = match name.rsplit_once('.') {
        Some((s, e)) if !s.is_empty() => (s.to_string(), format!(".{e}")),
        _ => (name.clone(), String::new()),
    };
    let mut path = dir.join(&name);
    let mut n = 1;
    while path.exists() {
        n += 1;
        path = dir.join(format!("{stem} {n}{ext}"));
    }
    std::fs::write(&path, raw_body(&request)?).map_err(err)?;
    Ok(path.to_string_lossy().into_owned())
}

// ---------- Finder, mail, folder picker ----------

/// Opens the folder in Finder (with `file` selected when given) and brings
/// Finder to the front: macOS keeps it behind this app otherwise.
#[tauri::command]
fn reveal(path: String, file: Option<String>) -> Result<(), String> {
    let dir = expand(&path);
    let status = match file {
        Some(f) => Command::new("open").arg("-R").arg(dir.join(f)).status(),
        None => Command::new("open").arg(&dir).status(),
    }
    .map_err(err)?;
    if !status.success() {
        return Err(format!("ENOENT: cannot open {}", dir.display()));
    }
    let _ = Command::new("open").args(["-a", "Finder"]).status();
    Ok(())
}

/// The pasteboard type of an exported file, read from its first bytes: PNG, JPEG, GIF or MP4.
fn uti_of(data: &[u8]) -> Option<&'static std::ffi::CStr> {
    if data.starts_with(b"\x89PNG\r\n\x1a\n") {
        Some(c"public.png")
    } else if data.starts_with(&[0xFF, 0xD8, 0xFF]) {
        Some(c"public.jpeg")
    } else if data.starts_with(b"GIF87a") || data.starts_with(b"GIF89a") {
        Some(c"com.compuserve.gif")
    } else if data.len() > 8 && &data[4..8] == b"ftyp" {
        Some(c"public.mpeg-4")
    } else {
        None
    }
}

/// Puts an exported file (the same bytes Export would save) on the system clipboard under its
/// own type (NSPasteboard). WKWebView's navigator.clipboard takes PNG only, so the page sends the bytes here.
#[tauri::command]
fn copy_file(app: tauri::AppHandle, request: tauri::ipc::Request) -> Result<(), String> {
    let data = raw_body(&request)?;
    let uti = uti_of(&data).ok_or("EINVAL: not a PNG, JPEG, GIF or MP4")?;
    let (tx, rx) = std::sync::mpsc::channel();
    app.run_on_main_thread(move || {
        let _ = tx.send(pasteboard_put(&data, uti, None));
    })
    .map_err(err)?;
    rx.recv().map_err(err)?
}

#[cfg(target_os = "macos")]
/// `name`: a named pasteboard instead of the general one (the tests use it, so they never touch the user's clipboard).
fn pasteboard_put(data: &[u8], uti: &std::ffi::CStr, name: Option<&std::ffi::CStr>) -> Result<(), String> {
    use std::ffi::{c_char, c_void};
    #[link(name = "objc")]
    extern "C" {
        fn objc_getClass(name: *const c_char) -> *mut c_void;
        fn sel_registerName(name: *const c_char) -> *const c_void;
        fn objc_msgSend();
    }
    #[link(name = "AppKit", kind = "framework")]
    extern "C" {}
    unsafe {
        let send0: extern "C" fn(*mut c_void, *const c_void) -> *mut c_void = std::mem::transmute(objc_msgSend as *const ());
        let data_of: extern "C" fn(*mut c_void, *const c_void, *const c_void, usize) -> *mut c_void =
            std::mem::transmute(objc_msgSend as *const ());
        let str_of: extern "C" fn(*mut c_void, *const c_void, *const c_char) -> *mut c_void =
            std::mem::transmute(objc_msgSend as *const ());
        let set: extern "C" fn(*mut c_void, *const c_void, *mut c_void, *mut c_void) -> bool =
            std::mem::transmute(objc_msgSend as *const ());
        let pbc = objc_getClass(c"NSPasteboard".as_ptr());
        let pb = match name {
            None => send0(pbc, sel_registerName(c"generalPasteboard".as_ptr())),
            Some(n) => {
                let ns = str_of(objc_getClass(c"NSString".as_ptr()), sel_registerName(c"stringWithUTF8String:".as_ptr()), n.as_ptr());
                let named: extern "C" fn(*mut c_void, *const c_void, *mut c_void) -> *mut c_void =
                    std::mem::transmute(objc_msgSend as *const ());
                named(pbc, sel_registerName(c"pasteboardWithName:".as_ptr()), ns)
            }
        };
        if pb.is_null() {
            return Err("EIO: no pasteboard".into());
        }
        let bytes = data_of(
            objc_getClass(c"NSData".as_ptr()),
            sel_registerName(c"dataWithBytes:length:".as_ptr()),
            data.as_ptr() as *const c_void,
            data.len(),
        );
        let kind = str_of(
            objc_getClass(c"NSString".as_ptr()),
            sel_registerName(c"stringWithUTF8String:".as_ptr()),
            uti.as_ptr(),
        );
        send0(pb, sel_registerName(c"clearContents".as_ptr()));
        if set(pb, sel_registerName(c"setData:forType:".as_ptr()), bytes, kind) {
            Ok(())
        } else {
            Err("EIO: the clipboard refused the image".into())
        }
    }
}

#[cfg(not(target_os = "macos"))]
fn pasteboard_put(_: &[u8], _: &std::ffi::CStr, _: Option<&std::ffi::CStr>) -> Result<(), String> {
    Err("ENOSYS: clipboard is macOS only".into())
}

/// Font families installed on this Mac (macOS's own, /Library/Fonts, ~/Library/Fonts), sorted, for the font pickers.
/// WebKit draws them by family name, so only names cross the bridge, never font files.
/// Hidden families (a leading dot, e.g. `.AppleSystemUIFont`) are dropped: WebKit does not draw them by name;
/// so are names a CSS font string could not quote safely.
#[tauri::command]
fn font_families() -> Vec<String> {
    let mut v: Vec<String> = system_families()
        .into_iter()
        .filter(|n| !n.is_empty() && !n.starts_with('.') && !n.chars().any(|c| c == '"' || c == '\\' || c.is_control()))
        .collect();
    v.sort_by_key(|n| n.to_lowercase());
    v.dedup();
    v
}

#[cfg(target_os = "macos")]
fn system_families() -> Vec<String> {
    use std::ffi::{c_char, c_void};
    #[link(name = "CoreText", kind = "framework")]
    extern "C" {
        fn CTFontManagerCopyAvailableFontFamilyNames() -> *const c_void;
    }
    #[link(name = "CoreFoundation", kind = "framework")]
    extern "C" {
        fn CFArrayGetCount(a: *const c_void) -> isize;
        fn CFArrayGetValueAtIndex(a: *const c_void, i: isize) -> *const c_void;
        fn CFStringGetCString(s: *const c_void, buf: *mut c_char, size: isize, encoding: u32) -> bool;
        fn CFRelease(o: *const c_void);
    }
    const UTF8: u32 = 0x0800_0100;
    let mut out = Vec::new();
    unsafe {
        let a = CTFontManagerCopyAvailableFontFamilyNames();
        if a.is_null() {
            return out;
        }
        let mut buf = [0 as c_char; 512];
        for i in 0..CFArrayGetCount(a) {
            let s = CFArrayGetValueAtIndex(a, i);
            if !s.is_null() && CFStringGetCString(s, buf.as_mut_ptr(), buf.len() as isize, UTF8) {
                out.push(std::ffi::CStr::from_ptr(buf.as_ptr()).to_string_lossy().into_owned());
            }
        }
        CFRelease(a);
    }
    out
}

#[cfg(not(target_os = "macos"))]
fn system_families() -> Vec<String> {
    Vec::new()
}

/// Only `mailto:` links: the bug report opens the user's mail app.
#[tauri::command]
fn open_mail(url: String) -> Result<(), String> {
    if !url.starts_with("mailto:") {
        return Err("EINVAL: only mailto links".into());
    }
    let status = Command::new("open").arg(url).status().map_err(err)?;
    if status.success() {
        Ok(())
    } else {
        Err("ENOENT: no mail app is set up".into())
    }
}

#[tauri::command]
async fn pick_folder(app: tauri::AppHandle, start: Option<String>) -> Option<String> {
    let mut d = app.dialog().file().set_title("Save previews to");
    if let Some(s) = start {
        let p = expand(&s);
        if p.is_dir() {
            d = d.set_directory(p);
        }
    }
    d.blocking_pick_folder()
        .and_then(|f| f.into_path().ok())
        .map(|p| p.to_string_lossy().into_owned())
}

// ---------- API keys (Keychain) ----------

fn entry(provider: &str) -> Result<keyring::Entry, String> {
    if !PROVIDERS.contains(&provider) {
        return Err("EINVAL: unknown provider".into());
    }
    keyring::Entry::new(KEYCHAIN_SERVICE, provider).map_err(err)
}

fn key_of(provider: &str) -> Option<String> {
    entry(provider).ok()?.get_password().ok().filter(|k| !k.is_empty())
}

#[derive(Serialize)]
struct KeyStatus {
    openai: bool,
    google: bool,
}

/// Whether a Keychain item exists, read by its attributes only (`security` without `-w`):
/// macOS asks for a password only when the secret itself is read, which happens on an AI request.
fn key_exists(provider: &str) -> bool {
    Command::new("security")
        .args(["find-generic-password", "-s", KEYCHAIN_SERVICE, "-a", provider])
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null())
        .status()
        .map(|s| s.success())
        .unwrap_or(false)
}

/// Which providers have a key. The keys themselves never leave this process.
/// A self-test run never touches the Keychain.
#[tauri::command]
fn key_status() -> KeyStatus {
    if selftest_out().is_some() {
        return KeyStatus { openai: false, google: false };
    }
    KeyStatus { openai: key_exists("openai"), google: key_exists("google") }
}

/// The same rule the page checks before sending: 8–300 characters of letters, digits and `_-.:`.
fn key_ok(v: &str) -> bool {
    (8..=300).contains(&v.len()) && v.chars().all(|c| c.is_ascii_alphanumeric() || "_-.:".contains(c))
}

/// An empty value removes the key.
#[tauri::command]
fn key_set(provider: String, value: String) -> Result<(), String> {
    if selftest_out().is_some() {
        return Err("EPERM: no Keychain in a self-test".into());
    }
    let e = entry(&provider)?;
    let v = value.trim();
    if v.is_empty() {
        return match e.delete_credential() {
            Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
            Err(x) => Err(err(x)),
        };
    }
    if !key_ok(v) {
        return Err("EINVAL: that does not look like an API key".into());
    }
    e.set_password(v).map_err(err)
}

// ---------- AI requests ----------

#[derive(Deserialize)]
struct FormPart {
    name: String,
    text: Option<String>,
    /// base64 PNG
    png: Option<String>,
}

/// A key may only go to its own provider's API.
fn url_allowed(provider: &str, url: &str) -> Result<(), String> {
    let host = match provider {
        "openai" => "https://api.openai.com/",
        "google" => "https://generativelanguage.googleapis.com/",
        _ => return Err("EINVAL: unknown provider".into()),
    };
    if url.starts_with(host) {
        Ok(())
    } else {
        Err("EINVAL: URL is not on the provider's API".into())
    }
}

/// POSTs to the provider with its key attached here. The URL must belong to
/// that provider, so a key can only ever reach its own API.
#[tauri::command]
async fn ai_request(
    provider: String,
    url: String,
    json: Option<serde_json::Value>,
    form: Option<Vec<FormPart>>,
) -> Result<serde_json::Value, String> {
    url_allowed(&provider, &url)?;
    if selftest_out().is_some() {
        return Err("EPERM: no Keychain in a self-test".into());
    }
    let key = key_of(&provider).ok_or("Add an API key in Settings")?;
    // no redirects: a custom auth header (Google's x-goog-api-key) would follow one to any host
    let client = reqwest::Client::builder()
        .redirect(reqwest::redirect::Policy::none())
        .timeout(std::time::Duration::from_secs(300))
        .build()
        .map_err(err)?;
    let mut rb = client.post(&url);
    rb = if provider == "openai" {
        rb.bearer_auth(&key)
    } else {
        rb.header("x-goog-api-key", &key)
    };
    if let Some(parts) = form {
        let mut f = reqwest::multipart::Form::new();
        for p in parts {
            if let Some(b64) = p.png {
                let bytes = base64::engine::general_purpose::STANDARD.decode(b64).map_err(err)?;
                let part = reqwest::multipart::Part::bytes(bytes)
                    .file_name(format!("{}.png", p.name))
                    .mime_str("image/png")
                    .map_err(err)?;
                f = f.part(p.name, part);
            } else {
                f = f.text(p.name, p.text.unwrap_or_default());
            }
        }
        rb = rb.multipart(f);
    } else if let Some(j) = json {
        rb = rb.json(&j);
    }
    let res = rb.send().await.map_err(|e| format!("Network error: {e}"))?;
    let code = res.status();
    let body = res.text().await.map_err(err)?;
    let data: Option<serde_json::Value> = serde_json::from_str(&body).ok();
    if !code.is_success() {
        let msg = data
            .as_ref()
            .and_then(|d| d.get("error"))
            .and_then(|e| e.get("message").or_else(|| e.get("status")))
            .and_then(|m| m.as_str())
            .map(String::from)
            .unwrap_or_else(|| format!("HTTP {}", code.as_u16()));
        return Err(msg);
    }
    data.ok_or_else(|| "The provider returned no JSON".into())
}

// ---------- about ----------

#[derive(Serialize)]
struct AppInfo {
    version: String,
    build: String,
    /// "dev" for Social Previews Dev (local builds, no updates), "release" otherwise
    channel: String,
}

/// The dev app (tauri.dev.conf.json) never updates itself: only the release app follows GitHub.
fn is_dev(app: &tauri::AppHandle) -> bool {
    app.config().identifier.ends_with(".dev")
}

/// Version from tauri.conf.json and the build number stamped by build.rs (Settings → General).
#[tauri::command]
fn app_info(app: tauri::AppHandle) -> AppInfo {
    AppInfo {
        version: app.package_info().version.to_string(),
        build: env!("SP_BUILD").to_string(),
        channel: if is_dev(&app) { "dev" } else { "release" }.into(),
    }
}

// ---------- updates ----------

/// The update found by the last check, kept until the person installs it.
struct PendingUpdate(std::sync::Mutex<Option<tauri_plugin_updater::Update>>);

#[derive(Serialize)]
struct UpdateInfo {
    version: String,
    notes: Option<String>,
}

/// Reads `latest.json` of the latest GitHub release (`plugins.updater` in tauri.conf.json).
/// `None` when this version is the newest. The page calls it after launch (if Settings → General
/// allows) and from "Check for updates".
#[tauri::command]
async fn update_check(
    app: tauri::AppHandle,
    pending: tauri::State<'_, PendingUpdate>,
) -> Result<Option<UpdateInfo>, String> {
    use tauri_plugin_updater::UpdaterExt;
    // the updater plugin is not registered in a self-test (it would panic, and must not go online)
    if selftest_out().is_some() {
        return Err("EPERM: no updates in a self-test".into());
    }
    if is_dev(&app) {
        return Err("EPERM: the dev build does not update; the release app does".into());
    }
    let update = app.updater().map_err(err)?.check().await.map_err(err)?;
    let info = update.as_ref().map(|u| UpdateInfo { version: u.version.clone(), notes: u.body.clone() });
    *pending.0.lock().map_err(err)? = update;
    Ok(info)
}

/// Downloads the checked update (progress as `update-progress` [received, total]), installs it
/// over this app and restarts into it. Only on the person's click.
#[tauri::command]
async fn update_install(app: tauri::AppHandle, pending: tauri::State<'_, PendingUpdate>) -> Result<(), String> {
    // a copy: a failed download or install leaves the found update in place for another try
    let update = pending.0.lock().map_err(err)?.clone().ok_or("EINVAL: check for updates first")?;
    let progress = app.clone();
    let mut got: u64 = 0;
    update
        .download_and_install(
            move |chunk, total| {
                got += chunk as u64;
                let _ = progress.emit("update-progress", (got, total));
            },
            || {},
        )
        .await
        .map_err(err)?;
    relaunch(&app)
}

/// The .app bundle a binary runs from: `<bundle>.app/Contents/MacOS/<binary>`.
fn bundle_of(exe: &Path) -> Option<PathBuf> {
    let macos = exe.parent()?;
    let contents = macos.parent()?;
    let bundle = contents.parent()?;
    (macos.file_name()? == "MacOS" && contents.file_name()? == "Contents" && bundle.extension()? == "app")
        .then(|| bundle.to_path_buf())
}

/// The detached helper `relaunch` runs: `$1` this pid, `$2` the bundle, `$3` the bundle id.
/// 1. Waits up to 10 s for the process to end; still running then, `open -n` starts a new instance
///    (a plain `open` would only reach the dying one).
/// 2. Waits up to 5 s until LaunchServices no longer lists the app: it drops a quit app ~0.1 s after
///    the process ends, and an `open` in that gap sends "reopen" to the dead process (procNotFound,
///    -600) and launches nothing; 0.1.9 → 0.1.10 did not come back for this.
/// 3. Opens the bundle and checks that a process runs from it within 3 s; up to 3 tries.
const RELAUNCH_SH: &str = r#"
listed() { [ -n "$(/usr/bin/lsappinfo find bundleid="$3")" ]; }
running() { /usr/bin/pgrep -f "$2/Contents/MacOS/" >/dev/null; }
i=0; while kill -0 "$1" 2>/dev/null && [ $i -lt 100 ]; do sleep 0.1; i=$((i+1)); done
if kill -0 "$1" 2>/dev/null; then exec /usr/bin/open -n "$2"; fi
i=0; while listed "$@" && [ $i -lt 50 ]; do sleep 0.1; i=$((i+1)); done
n=0; while [ $n -lt 3 ]; do
  /usr/bin/open "$2"
  i=0; while [ $i -lt 30 ]; do running "$@" && exit 0; sleep 0.1; i=$((i+1)); done
  n=$((n+1))
done
"#;

/// Restarts the updated app as one instance. Tauri's `restart` runs `open -n` while this process
/// still lives, so macOS shows the new instance as a second Dock icon. Instead a detached helper
/// (`RELAUNCH_SH`) waits for this process to end and for LaunchServices to drop it, then opens the
/// bundle the usual way; this process quits.
fn relaunch(app: &tauri::AppHandle) -> Result<(), String> {
    use std::os::unix::process::CommandExt;
    let Some(bundle) = std::env::current_exe().ok().and_then(|e| bundle_of(&e)) else {
        app.restart()
    };
    Command::new("/bin/sh")
        .args(["-c", RELAUNCH_SH, "relaunch"])
        .arg(std::process::id().to_string())
        .arg(&bundle)
        .arg(&app.config().identifier)
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null())
        .process_group(0)
        .spawn()
        .map_err(err)?;
    app.exit(0);
    Ok(())
}

// ---------- window colours ----------

/// Whether the main window has been revealed. It starts shown but fully transparent, so the page runs
/// (WebKit runs no script in a window never shown) while the saved size, zoom and theme settle unseen.
struct Revealed(std::sync::atomic::AtomicBool);

/// NSWindow alphaValue: 0 hides the window while it is on screen, 1 shows it.
#[cfg(target_os = "macos")]
fn set_alpha(w: &tauri::WebviewWindow, a: f64) {
    use std::ffi::{c_char, c_void};
    #[link(name = "objc")]
    extern "C" {
        fn sel_registerName(name: *const c_char) -> *const c_void;
        fn objc_msgSend();
    }
    if let Ok(ns) = w.ns_window() {
        if !ns.is_null() {
            unsafe {
                let set: extern "C" fn(*mut c_void, *const c_void, f64) = std::mem::transmute(objc_msgSend as *const ());
                set(ns, sel_registerName(c"setAlphaValue:".as_ptr()), a);
            }
        }
    }
}
#[cfg(not(target_os = "macos"))]
fn set_alpha(_: &tauri::WebviewWindow, _: f64) {}

/// Makes a window visible: the main window once (the page's first paint, or the fallback timer),
/// the Settings window each time its page has loaded.
fn reveal_window(w: &tauri::WebviewWindow) {
    if w.label() == "main" && w.state::<Revealed>().0.swap(true, std::sync::atomic::Ordering::SeqCst) {
        return;
    }
    set_alpha(w, 1.0);
    let _ = w.set_ignore_cursor_events(false);
    // Settings takes focus only while the app is still in front: the user may have switched away meanwhile
    let active = w.app_handle().webview_windows().values().any(|x| x.is_focused().unwrap_or(false));
    if w.label() == "main" || active {
        let _ = w.set_focus();
    }
}

// ---------- Settings window ----------

/// Hides a window's minimize and zoom buttons (NSWindowMiniaturizeButton = 1, NSWindowZoomButton = 2),
/// so its title bar shows only the close button.
#[cfg(target_os = "macos")]
fn only_close_button(w: &tauri::WebviewWindow) {
    use std::ffi::{c_char, c_void};
    #[link(name = "objc")]
    extern "C" {
        fn sel_registerName(name: *const c_char) -> *const c_void;
        fn objc_msgSend();
    }
    let Ok(ns) = w.ns_window() else { return };
    if ns.is_null() {
        return;
    }
    unsafe {
        let button: extern "C" fn(*mut c_void, *const c_void, usize) -> *mut c_void = std::mem::transmute(objc_msgSend as *const ());
        let hide: extern "C" fn(*mut c_void, *const c_void, bool) = std::mem::transmute(objc_msgSend as *const ());
        for kind in [1usize, 2] {
            let b = button(ns, sel_registerName(c"standardWindowButton:".as_ptr()), kind);
            if !b.is_null() {
                hide(b, sel_registerName(c"setHidden:".as_ptr()), true);
            }
        }
    }
}
#[cfg(not(target_os = "macos"))]
fn only_close_button(_: &tauri::WebviewWindow) {}

/// Settings stays over the editor without ever being covered by it: while the app is active its window
/// level is floating (3), when another app comes forward it drops to normal (0), so it never floats over other
/// apps. Reordering after the editor came forward instead made Settings blink. Checked a moment after any focus
/// change of either window, once focus has settled.
#[cfg(target_os = "macos")]
fn sync_settings_level(app: &tauri::AppHandle) {
    use std::ffi::{c_char, c_void};
    #[link(name = "objc")]
    extern "C" {
        fn sel_registerName(name: *const c_char) -> *const c_void;
        fn objc_msgSend();
    }
    let Some(set) = app.get_webview_window("settings") else { return };
    let active = app.webview_windows().values().any(|w| w.is_focused().unwrap_or(false));
    let Ok(sn) = set.ns_window() else { return };
    if sn.is_null() {
        return;
    }
    unsafe {
        let level: extern "C" fn(*mut c_void, *const c_void, isize) = std::mem::transmute(objc_msgSend as *const ());
        level(sn, sel_registerName(c"setLevel:".as_ptr()), if active { 3 } else { 0 });
    }
}
#[cfg(not(target_os = "macos"))]
fn sync_settings_level(_: &tauri::AppHandle) {}

/// Runs `sync_settings_level` 50 ms after a focus change, on the main thread.
fn settings_level_soon(app: &tauri::AppHandle) {
    let app = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_millis(50));
        let a = app.clone();
        let _ = app.run_on_main_thread(move || sync_settings_level(&a));
    });
}

/// Opens the Settings window (the editor page with `?settings`), or brings it forward. It starts
/// transparent; its page sizes it (`fit_window`) and reveals it (`window_ready`).
#[tauri::command]
fn open_settings(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(w) = app.get_webview_window("settings") {
        w.show().map_err(err)?;
        if selftest_out().is_some() {
            return Ok(());
        }
        return w.set_focus().map_err(err);
    }
    // not a child window (macOS drags a child window in jerks); its window level holds it over the editor
    let w = tauri::WebviewWindowBuilder::new(&app, "settings", tauri::WebviewUrl::App("index.html?settings".into()))
        .title("Settings")
        .inner_size(560.0, 560.0)
        .resizable(false)
        .minimizable(false)
        .maximizable(false)
        .disable_drag_drop_handler()
        .visible(false)
        .build()
        .map_err(err)?;
    only_close_button(&w);
    if selftest_out().is_some() {
        // a test run: under every window, never focused, click-through (as the editor window)
        w.set_always_on_bottom(true).map_err(err)?;
        w.set_focusable(false).map_err(err)?;
        w.set_ignore_cursor_events(true).map_err(err)?;
        w.show().map_err(err)?;
        #[cfg(target_os = "macos")]
        keep_page_running(&w);
        return Ok(());
    }
    let handle = app.clone();
    w.on_window_event(move |e| {
        if let tauri::WindowEvent::Focused(_) = e {
            settings_level_soon(&handle);
        }
    });
    set_alpha(&w, 0.0);
    w.set_ignore_cursor_events(true).map_err(err)?;
    w.show().map_err(err)?;
    settings_level_soon(&app);
    let late = w.clone();
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_secs(3));
        let w2 = late.clone();
        let _ = late.run_on_main_thread(move || {
            if w2.is_visible().unwrap_or(false) {
                set_alpha(&w2, 1.0);
                let _ = w2.set_ignore_cursor_events(false);
            }
        });
    });
    Ok(())
}

/// The Settings page's size in points: the window takes it and, the first time, centres on the editor window.
#[tauri::command]
fn fit_window(window: tauri::WebviewWindow, width: f64, height: f64, center: bool) -> Result<(), String> {
    if window.label() != "settings" {
        return Err("EINVAL: only the Settings window".into());
    }
    window.set_size(tauri::LogicalSize::new(width, height)).map_err(err)?;
    let me = window.outer_size().map_err(err)?;
    let (mut x, mut y) = {
        let p = window.outer_position().map_err(err)?;
        (p.x, p.y)
    };
    let main = window.app_handle().get_webview_window("main");
    if center {
        if let Some(m) = &main {
            let (mp, ms) = (m.outer_position().map_err(err)?, m.outer_size().map_err(err)?);
            x = mp.x + (ms.width as i32 - me.width as i32) / 2;
            y = mp.y + ((ms.height as i32 - me.height as i32) / 3).max(0);
        }
    }
    // the whole window stays on the editor's screen, also when a refit makes it taller
    let monitor = main.as_ref().and_then(|m| m.current_monitor().ok().flatten()).or(window.current_monitor().ok().flatten());
    if let Some(mon) = monitor {
        let wa = mon.work_area();
        (x, y) = clamp_into(x, y, me.width as i32, me.height as i32, wa.position.x, wa.position.y, wa.size.width as i32, wa.size.height as i32);
    }
    window.set_position(tauri::PhysicalPosition::new(x, y)).map_err(err)
}

/// Moves a box (x, y, w, h) inside an area (ax, ay, aw, ah); a box larger than the area keeps its top left on it.
#[allow(clippy::too_many_arguments)]
fn clamp_into(x: i32, y: i32, w: i32, h: i32, ax: i32, ay: i32, aw: i32, ah: i32) -> (i32, i32) {
    (x.min(ax + aw - w).max(ax), y.min(ay + ah - h).max(ay))
}

/// Closes the calling window (Esc in Settings).
#[tauri::command]
fn close_window(window: tauri::WebviewWindow) -> Result<(), String> {
    if window.label() == "main" {
        return Err("EINVAL: the editor window closes from its own button".into());
    }
    window.close().map_err(err)
}

/// The page has painted its interface in its own theme: show the window.
#[tauri::command]
fn window_ready(window: tauri::WebviewWindow) {
    // a self-test window is already shown, under everything, and must never take focus
    if selftest_out().is_none() {
        reveal_window(&window);
    }
}

/// What the window shows where the page has not painted yet (while resizing, before load):
/// the page's own background. Must match the `--canvas` token in src/app.css.
const CANVAS_LIGHT: tauri::window::Color = tauri::window::Color(0xf5, 0xf5, 0xf5, 0xff);
const CANVAS_DARK: tauri::window::Color = tauri::window::Color(0x1e, 0x1e, 0x1e, 0xff);

/// The page reports its theme: `theme` "light" | "dark" forces the title bar, `None` follows the
/// system; `rgb` is the page's computed background, so the window behind it never shows white.
#[tauri::command]
fn set_window_theme(window: tauri::WebviewWindow, theme: Option<String>, rgb: Option<[u8; 3]>) -> Result<(), String> {
    let t = match theme.as_deref() {
        Some("dark") => Some(tauri::Theme::Dark),
        Some("light") => Some(tauri::Theme::Light),
        _ => None,
    };
    window.set_theme(t).map_err(err)?;
    let color = match rgb {
        Some([r, g, b]) => tauri::window::Color(r, g, b, 0xff),
        None => match window.theme().map_err(err)? {
            tauri::Theme::Dark => CANVAS_DARK,
            _ => CANVAS_LIGHT,
        },
    };
    window.set_background_color(Some(color)).map_err(err)
}

// ---------- background self-test (docs/testing.md) ----------

/// The report path when started with SP_SELFTEST_OUT; `None` on a normal launch.
fn selftest_out() -> Option<String> {
    std::env::var("SP_SELFTEST_OUT").ok().filter(|p| !p.is_empty())
}

#[tauri::command]
fn selftest_target() -> Option<String> {
    selftest_out()
}

/// Progress lines from src/selftest.js, printed to the test log.
#[tauri::command]
fn selftest_log(m: String) {
    if selftest_out().is_some() {
        eprintln!("selftest: {m}");
    }
}

#[tauri::command]
fn selftest_done(app: tauri::AppHandle, report: String) -> Result<(), String> {
    let out = selftest_out().ok_or("EINVAL: not in self-test")?;
    std::fs::write(out, report).map_err(err)?;
    app.exit(0);
    Ok(())
}

/// Turns off WKWebView's window-occlusion check (`_setWindowOcclusionDetectionEnabled:`,
/// a private WebKit setting), so the self-test page keeps running in a window nobody sees.
/// Only the self-test calls it; called through the Objective-C runtime to need no extra crate.
#[cfg(target_os = "macos")]
fn keep_page_running(w: &tauri::WebviewWindow) {
    use std::ffi::{c_char, c_void};
    #[link(name = "objc")]
    extern "C" {
        fn sel_registerName(name: *const c_char) -> *const c_void;
        fn objc_msgSend();
    }
    let _ = w.with_webview(|wv| unsafe {
        let view = wv.inner();
        if view.is_null() {
            return;
        }
        let responds: extern "C" fn(*mut c_void, *const c_void, *const c_void) -> bool =
            std::mem::transmute(objc_msgSend as *const ());
        let set: extern "C" fn(*mut c_void, *const c_void, bool) = std::mem::transmute(objc_msgSend as *const ());
        let sel = sel_registerName(c"_setWindowOcclusionDetectionEnabled:".as_ptr());
        if responds(view, sel_registerName(c"respondsToSelector:".as_ptr()), sel) {
            set(view, sel, false);
        }
    });
}

// ---------- app ----------

/// The project page; Help opens it and its releases.
const REPO_URL: &str = "https://github.com/cybertigro/mac-social-preview";

/// The menu items the page switches on and off, ticks and renames (`menu_state`), by id.
struct MenuItems {
    plain: HashMap<String, MenuItem<tauri::Wry>>,
    check: HashMap<String, CheckMenuItem<tauri::Wry>>,
}

/// Items Rust handles itself; every other custom id is an editor action sent to the page as a `menu` event.
fn menu_native(id: &str) -> bool {
    matches!(id, "github" | "releases")
}

/// The app menu: every editor action has an item here (docs/features/app-menu.md).
/// Undo and Redo are plain items, not the predefined ones: those would send undo: to the
/// web view and the page would never hear ⌘Z, so these tell the page, which decides
/// (text field or canvas). Accelerators always carry ⌘: a bare key (Shift+0, +) would
/// fire while typing in a text field, since the menu sees keys before the page.
fn menu(app: &tauri::AppHandle) -> tauri::Result<Menu<tauri::Wry>> {
    // "Social Previews" or "Social Previews Dev": the product name from the config in use
    let name = app.package_info().name.clone();
    let name = name.as_str();
    let mut plain = HashMap::new();
    let mut check = HashMap::new();
    let mut item = |id: &str, text: &str, acc: Option<&str>| -> tauri::Result<MenuItem<tauri::Wry>> {
        let i = MenuItem::with_id(app, id, text, true, acc)?;
        plain.insert(id.to_string(), i.clone());
        Ok(i)
    };
    let mut tick = |id: &str, text: &str, acc: Option<&str>| -> tauri::Result<CheckMenuItem<tauri::Wry>> {
        let i = CheckMenuItem::with_id(app, id, text, true, false, acc)?;
        check.insert(id.to_string(), i.clone());
        Ok(i)
    };
    let sep = || PredefinedMenuItem::separator(app);

    let app_menu = Submenu::with_items(
        app,
        name,
        true,
        &[
            &PredefinedMenuItem::about(app, Some(&format!("About {name}")), None)?,
            &item("update", "Check for Updates…", None)?,
            &sep()?,
            &item("settings", "Settings…", Some("CmdOrCtrl+,"))?,
            &sep()?,
            &PredefinedMenuItem::services(app, None)?,
            &sep()?,
            &PredefinedMenuItem::hide(app, None)?,
            &PredefinedMenuItem::hide_others(app, None)?,
            &PredefinedMenuItem::show_all(app, None)?,
            &sep()?,
            &PredefinedMenuItem::quit(app, None)?,
        ],
    )?;
    let file = Submenu::with_items(
        app,
        "File",
        true,
        &[
            &item("open-image", "Replace Image…", Some("CmdOrCtrl+O"))?,
            &item("ai", "Edit Image with AI…", None)?,
            &sep()?,
            &item("export", "Export Frame", Some("CmdOrCtrl+E"))?,
            &item("export-all", "Save All to Folder", Some("CmdOrCtrl+Shift+E"))?,
            &item("copy-frame", "Copy Frame to Clipboard", Some("CmdOrCtrl+Shift+C"))?,
            &sep()?,
            &item("pick-folder", "Choose Save Folder…", None)?,
            &item("open-folder", "Open Save Folder", None)?,
            &sep()?,
            &PredefinedMenuItem::close_window(app, None)?,
        ],
    )?;
    let edit = Submenu::with_items(
        app,
        "Edit",
        true,
        &[
            &item("undo", "Undo", Some("CmdOrCtrl+Z"))?,
            &item("redo", "Redo", Some("CmdOrCtrl+Shift+Z"))?,
            &sep()?,
            &PredefinedMenuItem::cut(app, None)?,
            &PredefinedMenuItem::copy(app, None)?,
            &PredefinedMenuItem::paste(app, None)?,
            &PredefinedMenuItem::select_all(app, None)?,
            &sep()?,
            &item("position-image", "Position Image…", None)?,
            &item("reset-frame", "Reset Frame Overrides", None)?,
            &item("reset-all", "Reset All Overrides…", None)?,
            &item("reset-defaults", "Reset to Defaults…", None)?,
        ],
    )?;
    let theme = Submenu::with_items(
        app,
        "Theme",
        true,
        &[
            &tick("theme-auto", "Match System", None)?,
            &tick("theme-light", "Light", None)?,
            &tick("theme-dark", "Dark", None)?,
        ],
    )?;
    let view = Submenu::with_items(
        app,
        "View",
        true,
        &[
            &tick("nets", "Show Networks Panel", Some("CmdOrCtrl+\\"))?,
            &tick("hints", "Show Hints", None)?,
            &theme,
            &sep()?,
            &item("zoom-in", "Zoom In", Some("CmdOrCtrl+="))?,
            &item("zoom-out", "Zoom Out", Some("CmdOrCtrl+-"))?,
            &item("zoom-100", "Actual Size", Some("CmdOrCtrl+0"))?,
            &item("zoom-fit", "Zoom to Fit", Some("CmdOrCtrl+1"))?,
            &item("zoom-sel", "Zoom to Selection", Some("CmdOrCtrl+2"))?,
            &sep()?,
            &PredefinedMenuItem::fullscreen(app, None)?,
        ],
    )?;
    let window = Submenu::with_items(
        app,
        "Window",
        true,
        &[&PredefinedMenuItem::minimize(app, None)?, &PredefinedMenuItem::maximize(app, None)?],
    )?;
    let help = Submenu::with_items(
        app,
        "Help",
        true,
        &[
            &item("bug", "Report a Bug…", None)?,
            &sep()?,
            &item("github", &format!("{} on GitHub", app.package_info().name), None)?,
            &item("releases", "Release Notes", None)?,
        ],
    )?;
    let m = Menu::with_items(app, &[&app_menu, &file, &edit, &view, &window, &help])?;
    app.manage(MenuItems { plain, check });
    Ok(m)
}

/// One item's state from the page: `on` = enabled, `check` = ticked, `text` = a new title.
#[derive(Deserialize)]
struct ItemState {
    on: Option<bool>,
    check: Option<bool>,
    text: Option<String>,
}

/// The editor reports which actions make sense now (selection, dialogs, exports) and the ticks
/// (networks panel, hints, theme); unknown ids are ignored.
#[tauri::command]
fn menu_state(items: tauri::State<MenuItems>, state: HashMap<String, ItemState>) -> Result<(), String> {
    for (id, s) in state {
        if let Some(i) = items.plain.get(&id) {
            if let Some(on) = s.on {
                i.set_enabled(on).map_err(err)?;
            }
            if let Some(t) = s.text {
                i.set_text(t).map_err(err)?;
            }
        } else if let Some(i) = items.check.get(&id) {
            if let Some(on) = s.on {
                i.set_enabled(on).map_err(err)?;
            }
            if let Some(c) = s.check {
                i.set_checked(c).map_err(err)?;
            }
        }
    }
    Ok(())
}

/// Replace Image… from the menu: the system file dialog, then the file's bytes (empty when
/// cancelled). The page's own file input needs a click, which a menu event is not.
#[tauri::command]
async fn pick_image(app: tauri::AppHandle) -> Result<tauri::ipc::Response, String> {
    let picked = app
        .dialog()
        .file()
        .set_title("Replace image")
        .add_filter("Images", &["png", "jpg", "jpeg", "gif", "webp", "heic", "heif", "avif", "bmp", "tif", "tiff"])
        .blocking_pick_file();
    let Some(f) = picked else { return Ok(tauri::ipc::Response::new(Vec::new())) };
    let p = f.into_path().map_err(err)?;
    Ok(tauri::ipc::Response::new(std::fs::read(p).map_err(err)?))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();
    // size and place come back; visibility does not (setup shows the window). A self-test run neither
    // restores nor saves them, so it never overwrites the user's window
    if selftest_out().is_none() {
        builder = builder.plugin(tauri_plugin_updater::Builder::new().build());
        builder = builder.plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(StateFlags::all() & !StateFlags::VISIBLE)
                // the Settings window is sized by its page and centred on the editor each time
                .with_denylist(&["settings"])
                .build(),
        );
    }
    builder
        .plugin(tauri_plugin_dialog::init())
        .manage(PendingUpdate(std::sync::Mutex::new(None)))
        .manage(Revealed(std::sync::atomic::AtomicBool::new(false)))
        .menu(menu)
        .setup(|app| {
            let Some(w) = app.get_webview_window("main") else { return Ok(()) };
            // the system theme's background until the page reports its own (set_window_theme)
            let dark = matches!(w.theme(), Ok(tauri::Theme::Dark));
            w.set_background_color(Some(if dark { CANVAS_DARK } else { CANVAS_LIGHT }))?;
            if selftest_out().is_some() {
                // a test run never takes the screen or focus: no Dock icon, no focus
                #[cfg(target_os = "macos")]
                app.set_activation_policy(tauri::ActivationPolicy::Accessory);
                // WebKit runs no page script in a window that was never shown, so the window is shown
                // under every other window, unfocusable and click-through
                w.set_always_on_bottom(true)?;
                w.set_focusable(false)?;
                w.set_ignore_cursor_events(true)?;
                w.show()?;
                // WebKit also pauses a page whose window it counts as covered
                #[cfg(target_os = "macos")]
                keep_page_running(&w);
            } else {
                let handle = app.handle().clone();
                w.on_window_event(move |e| {
                    match e {
                        tauri::WindowEvent::Focused(_) => settings_level_soon(&handle),
                        // Settings has no editor to send its changes to once the editor window is gone
                        tauri::WindowEvent::Destroyed => {
                            if let Some(s) = handle.get_webview_window("settings") {
                                let _ = s.close();
                            }
                        }
                        _ => {}
                    }
                });
                // shown transparent: restored size, zoom and the page's theme settle before anyone sees
                // the window; the page reveals it after its first paint (window_ready), or 3 s pass;
                // meanwhile clicks go through it to whatever is behind
                set_alpha(&w, 0.0);
                w.set_ignore_cursor_events(true)?;
                w.show()?;
                let late = w.clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(3));
                    let w2 = late.clone();
                    let _ = late.run_on_main_thread(move || reveal_window(&w2));
                });
            }
            Ok(())
        })
        .on_page_load(|_, p| {
            if selftest_out().is_some() {
                eprintln!("selftest: page {:?}", p.event());
            }
        })
        .on_menu_event(|app, e| {
            let id = e.id().as_ref();
            // Undo / Redo go to the window in front (a Settings text field edits its own text);
            // Help links open here; every other editor action goes to the editor window
            if id == "undo" || id == "redo" {
                let front = app.webview_windows().into_values().find(|w| w.is_focused().unwrap_or(false));
                if let Some(w) = front.or_else(|| app.get_webview_window("main")) {
                    let _ = w.emit_to(w.label(), "menu", id);
                }
            } else if menu_native(id) {
                let url = if id == "releases" { format!("{REPO_URL}/releases") } else { REPO_URL.to_string() };
                let _ = Command::new("open").arg(url).status();
            } else {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.emit_to("main", "menu", id);
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            home_dir,
            font_families,
            fs_mkdir,
            fs_exists,
            fs_write,
            save_download,
            reveal,
            open_mail,
            copy_file,
            pick_folder,
            key_status,
            key_set,
            ai_request,
            app_info,
            update_check,
            update_install,
            set_window_theme,
            window_ready,
            open_settings,
            fit_window,
            close_window,
            menu_state,
            pick_image,
            selftest_target,
            selftest_log,
            selftest_done
        ])
        .run(tauri::generate_context!())
        .expect("error while running Social Previews");
}

#[cfg(test)]
mod tests {
    #[test]
    fn settings_window_stays_on_screen() {
        use super::clamp_into;
        assert_eq!(clamp_into(100, 1200, 560, 870, 0, 50, 2560, 1390), (100, 570));
        assert_eq!(clamp_into(-40, 10, 560, 870, 0, 50, 2560, 1390), (0, 50));
        assert_eq!(clamp_into(200, 300, 560, 2000, 0, 50, 2560, 1390), (200, 50));
    }

    #[test]
    fn bundle_of_finds_the_app() {
        use std::path::Path;
        assert_eq!(
            super::bundle_of(Path::new("/Applications/Social Previews.app/Contents/MacOS/social-previews")),
            Some("/Applications/Social Previews.app".into())
        );
        assert_eq!(super::bundle_of(Path::new("/repo/src-tauri/target/debug/social-previews")), None);
    }

    #[test]
    fn export_types_are_recognised() {
        use super::uti_of;
        assert_eq!(uti_of(b"\x89PNG\r\n\x1a\nxx"), Some(c"public.png"));
        assert_eq!(uti_of(&[0xFF, 0xD8, 0xFF, 0xE0, 0]), Some(c"public.jpeg"));
        assert_eq!(uti_of(b"GIF89a.."), Some(c"com.compuserve.gif"));
        assert_eq!(uti_of(b"\0\0\0\x20ftypisom"), Some(c"public.mpeg-4"));
        assert_eq!(uti_of(b"<html>"), None);
    }

    /// The installed families come back sorted, without hidden ones, and include a family every Mac has.
    #[cfg(target_os = "macos")]
    #[test]
    fn font_families_are_listed() {
        let v = super::font_families();
        assert!(v.iter().any(|n| n == "Helvetica Neue"), "{} families", v.len());
        assert!(v.iter().all(|n| !n.starts_with('.')));
        assert!(v.windows(2).all(|w| w[0].to_lowercase() <= w[1].to_lowercase()));
    }

    /// A PNG lands on a private named pasteboard and reads back byte for byte.
    #[cfg(target_os = "macos")]
    #[test]
    fn pasteboard_takes_a_png() {
        use std::ffi::{c_char, c_void};
        #[link(name = "objc")]
        extern "C" {
            fn objc_getClass(name: *const c_char) -> *mut c_void;
            fn sel_registerName(name: *const c_char) -> *const c_void;
            fn objc_msgSend();
        }
        let png = b"\x89PNG\r\n\x1a\nnot-really-an-image".to_vec();
        let name = c"pro.ihar.social-previews.test";
        super::pasteboard_put(&png, c"public.png", Some(name)).unwrap();
        unsafe {
            let str_of: extern "C" fn(*mut c_void, *const c_void, *const c_char) -> *mut c_void =
                std::mem::transmute(objc_msgSend as *const ());
            let msg1: extern "C" fn(*mut c_void, *const c_void, *mut c_void) -> *mut c_void =
                std::mem::transmute(objc_msgSend as *const ());
            let len: extern "C" fn(*mut c_void, *const c_void) -> usize = std::mem::transmute(objc_msgSend as *const ());
            let ptr: extern "C" fn(*mut c_void, *const c_void) -> *const u8 = std::mem::transmute(objc_msgSend as *const ());
            let nss = |s: &std::ffi::CStr| str_of(objc_getClass(c"NSString".as_ptr()), sel_registerName(c"stringWithUTF8String:".as_ptr()), s.as_ptr());
            let pb = msg1(objc_getClass(c"NSPasteboard".as_ptr()), sel_registerName(c"pasteboardWithName:".as_ptr()), nss(name));
            let d = msg1(pb, sel_registerName(c"dataForType:".as_ptr()), nss(c"public.png"));
            assert!(!d.is_null());
            let got = std::slice::from_raw_parts(ptr(d, sel_registerName(c"bytes".as_ptr())), len(d, sel_registerName(c"length".as_ptr())));
            assert_eq!(got, &png[..]);
            let rel: extern "C" fn(*mut c_void, *const c_void) = std::mem::transmute(objc_msgSend as *const ());
            rel(pb, sel_registerName(c"releaseGlobally".as_ptr()));
        }
    }

    use super::*;

    #[test]
    fn decodes_percent_encoded_paths() {
        assert_eq!(percent_decode("~%2FDownloads%2F%C3%BC%20x.png"), "~/Downloads/ü x.png");
        assert_eq!(percent_decode("100%"), "100%");
        assert_eq!(percent_decode("a%zzb"), "a%zzb");
    }

    #[test]
    fn expands_home() {
        let h = home();
        assert_eq!(expand("~"), h);
        assert_eq!(expand("~/Pictures/x"), h.join("Pictures/x"));
        assert_eq!(expand("/tmp/x"), PathBuf::from("/tmp/x"));
        assert_eq!(expand("~user/x"), PathBuf::from("~user/x"));
    }

    #[test]
    fn checks_keys() {
        assert!(key_ok("sk-proj-abc_DEF.123:x"));
        assert!(!key_ok("short"));
        assert!(!key_ok("has space in it"));
        assert!(!key_ok(&"a".repeat(301)));
    }

    #[test]
    fn keys_reach_only_their_provider() {
        assert!(url_allowed("openai", "https://api.openai.com/v1/images/generations").is_ok());
        assert!(url_allowed("google", "https://generativelanguage.googleapis.com/v1beta/models/x:generateContent").is_ok());
        assert!(url_allowed("openai", "https://generativelanguage.googleapis.com/v1beta").is_err());
        assert!(url_allowed("openai", "https://api.openai.com.evil.example/v1").is_err());
        assert!(url_allowed("other", "https://api.openai.com/").is_err());
    }
}
