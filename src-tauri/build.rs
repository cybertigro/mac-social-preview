use std::process::Command;

fn main() {
    // Build number shown in Settings → General: the local time of the build, YYYYMMDD.HHMM.
    // Recomputed whenever the page or the Rust code changes, so every new build gets a new one.
    let stamp = Command::new("date")
        .arg("+%Y%m%d.%H%M")
        .output()
        .ok()
        .and_then(|o| String::from_utf8(o.stdout).ok())
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "dev".into());
    println!("cargo:rustc-env=SP_BUILD={stamp}");
    println!("cargo:rerun-if-changed=src");
    println!("cargo:rerun-if-changed=../src");
    println!("cargo:rerun-if-changed=tauri.conf.json");
    tauri_build::build()
}
