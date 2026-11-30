# Social Previews

A free Mac app that turns one picture and a title into ready-made previews for every social network: post images, link previews, story covers and video thumbnails, all in the right sizes, exported in one click.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/editor-dark.png">
  <img alt="Social Previews: frames for Instagram, TikTok, Facebook and LinkedIn on the canvas, global settings in the sidebar" src="docs/screenshots/editor-light.png">
</picture>

## What it does
- **One image, every format.** Drop, paste or pick a picture (an animated GIF works too). The app lays it out in 10 frames:
  - Instagram: post, portrait, story / reel
  - TikTok: video cover
  - Facebook: link post
  - LinkedIn: post
  - X: post
  - YouTube: thumbnail
  - Pinterest: pin
  - Telegram: post
- **Title and subtitle on top.** Font (built-in or any Google Font), weight, size, alignment, line height and letter spacing.
- **Global settings, per-frame overrides.** Style every frame at once, then select a single frame to move the image, rescale it or change its text.
- **Export.** JPG, PNG, GIF or MP4 at 1x or 2x; save one frame, or save all of them to a folder or a ZIP.
- **AI backgrounds (optional).** Generate a new picture or edit the current one with OpenAI (GPT Image) or Google (Nano Banana) using your own API key. Keys are stored in the macOS Keychain and never leave the app except for requests to that provider.
- **Updates itself** from this repository's releases: an Update button appears when a new version is out.

## Install
Requirements: a Mac with Apple Silicon (M1 or newer) and macOS 13 Ventura or later.

### Option 1: Terminal (recommended)
Downloads the latest release and puts it in Applications:

```bash
curl -L https://github.com/cybertigro/mac-social-preview/releases/latest/download/Social-Previews.app.tar.gz | tar -xz -C /Applications
```

Then open **Social Previews** from Applications or Launchpad.

### Option 2: Download by hand
1. Open the [latest release](https://github.com/cybertigro/mac-social-preview/releases/latest) and download `Social-Previews.app.tar.gz`.
2. Double-click the file to unpack it and drag **Social Previews.app** into Applications.
3. Open it. The app is not notarized by Apple, so macOS stops the first launch. Open **System Settings → Privacy & Security**, scroll down to the message about Social Previews and click **Open Anyway**. Later launches and updates open normally.

If macOS says the app "is damaged", the download is still marked as coming from the internet. Clear the mark and open the app again:

```bash
xattr -dr com.apple.quarantine "/Applications/Social Previews.app"
```

### Uninstall
Drag **Social Previews** from Applications to the Bin. Its settings live in `~/Library/Application Support/pro.ihar.social-previews`; API keys are in Keychain Access under `social-previews`.

## Build from source
Needs [Rust](https://rustup.rs), [Node.js](https://nodejs.org) and [pnpm](https://pnpm.io).

```bash
git clone https://github.com/cybertigro/mac-social-preview.git
cd mac-social-preview
pnpm install
APPLE_SIGNING_IDENTITY=- pnpm build:only
```

This builds **Social Previews Dev.app** in `src-tauri/target/release/bundle/macos/`, a local copy that never updates itself. `APPLE_SIGNING_IDENTITY=-` signs it ad hoc on your Mac instead of with the author's certificate. Release builds also need the author's updater key, so they come only from [Releases](https://github.com/cybertigro/mac-social-preview/releases).

The app is built with [Tauri 2](https://tauri.app): the editor is a web page in `src/`, the native side is Rust in `src-tauri/`. Project docs start at [docs/INDEX.md](docs/INDEX.md).

## License
[MIT](LICENSE)
