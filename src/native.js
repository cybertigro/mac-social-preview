// Bridge between the editor (app.js) and the app's Rust side.
// The editor asks for `claude.use('desktop')` and `claude.use('downloads')`, the API of the artifact it came from;
// here both are answered by Tauri commands (src-tauri/src/lib.rs). Loaded before app.js.
// The built-in fonts' stylesheet is added here, not linked in index.html, so it never holds back the first
// paint; the editor re-lays its text when the fonts arrive (document.fonts 'loadingdone').
(() => {
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.dataset.fonts = ''; // app.js waits for it before the first draw
  l.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@100..900&family=Onest:wght@100..900&family=Montserrat:wght@100..900&family=Playfair+Display:wght@400..900&family=Oswald:wght@200..700&family=Unbounded:wght@200..900&family=Rubik:wght@300..900&display=swap';
  document.head.appendChild(l);
})();
(() => {
  const { invoke } = window.__TAURI__.core;
  const { listen } = window.__TAURI__.event;
  const enc = (s) => encodeURIComponent(s);
  const bytes = async (d) => {
    if (d instanceof Uint8Array) return d;
    if (d instanceof ArrayBuffer) return new Uint8Array(d);
    if (d instanceof Blob) return new Uint8Array(await d.arrayBuffer());
    return new TextEncoder().encode(String(d));
  };
  const split = (p) => { const i = p.lastIndexOf('/'); return [p.slice(0, i), p.slice(i + 1)]; };

  // the subset of the artifact desktop API the editor uses
  const desktop = {
    native: true,
    fs: {
      writeFile: async (path, data) => invoke('fs_write', await bytes(data), { headers: { 'x-path': enc(path) } }),
      mkdir: (path) => invoke('fs_mkdir', { path }),
      exists: (path) => invoke('fs_exists', { path }),
    },
    os: {
      platform: async () => 'darwin',
      homedir: () => invoke('home_dir'),
    },
    shell: {
      openPath: (path) => invoke('reveal', { path, file: null }),
      showItemInFolder: (path) => { const [dir, file] = split(path); return invoke('reveal', { path: dir, file }); },
    },
    app: { dock: { setIcon: async () => {} } }, // the bundle carries the icon
  };

  // a browser download: the file goes to ~/Downloads under a free name
  const downloads = {
    save: async ({ filename, data }) => invoke('save_download', await bytes(data), { headers: { 'x-name': enc(filename) } }),
  };

  // an exported file (PNG, JPEG, GIF, MP4) onto the system clipboard under its own type
  const copyFile = async (blob) => invoke('copy_file', await bytes(blob));

  window.claude = { use: async (name) => (name === 'desktop' ? desktop : name === 'downloads' ? downloads : null) };
  window.__native = { invoke, listen, copyFile };
})();
