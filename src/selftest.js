// Background self-test. Runs only when the app is started with SP_SELFTEST_OUT=/path/report.json
// (see docs/testing.md): checks what only the real WebKit window can answer, writes a JSON report
// there and quits. A normal launch asks once (selftest_target → null) and does nothing else.
(async () => {
  const { invoke } = window.__TAURI__.core;
  // the Settings window loads the same page; the test runs in the editor window only
  if (new URLSearchParams(location.search).has('settings')) return;
  let out = null;
  try { out = await invoke('selftest_target'); } catch (_) { return; }
  if (!out) return;
  const r = {};
  const step = async (name, fn) => { invoke('selftest_log', { m: name }); try { r[name] = await fn(); } catch (e) { r[name] = 'FAIL: ' + String(e && e.message || e); } };
  invoke('selftest_log', { m: 'started' });
  await new Promise((res) => setTimeout(res, 1500)); // let app.js start
  const script = (src, g) => new Promise((res, rej) => { const t = document.createElement('script'); t.src = src; t.onload = () => res(typeof window[g]); t.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(t); });
  await step('vendor_jszip', () => script('vendor/jszip.min.js', 'JSZip'));
  await step('vendor_mp4muxer', () => script('vendor/mp4-muxer.js', 'Mp4Muxer'));
  await step('vendor_html2image', () => script('vendor/html-to-image.js', 'htmlToImage'));
  await step('vendor_omggif', async () => typeof (await import(new URL('vendor/omggif.esm.js', location.href).href)).GifReader);
  // the GIF encoder pool: a module worker from a blob URL importing the bundled gifenc
  await step('gif_worker', () => new Promise((res, rej) => {
    const url = URL.createObjectURL(new Blob([`import * as lib from '${new URL('vendor/gifenc.esm.js', location.href).href}';self.postMessage(typeof lib.GIFEncoder)`], { type: 'text/javascript' }));
    let w; try { w = new Worker(url, { type: 'module' }); } catch (e) { return rej(e); }
    const t = setTimeout(() => rej(new Error('no answer in 8 s')), 8000);
    w.onmessage = (e) => { clearTimeout(t); w.terminate(); res(e.data); };
    w.onerror = (e) => { clearTimeout(t); rej(new Error(e.message || 'worker error')); };
  }));
  // one 64×64 frame through the encoder the export uses
  await step('gif_encode', async () => {
    const lib = await import(new URL('vendor/gifenc.esm.js', location.href).href);
    const d = new Uint8ClampedArray(64 * 64 * 4).map((_, i) => (i * 7) & 255);
    const p = lib.quantize(d, 256), e = lib.GIFEncoder();
    e.writeFrame(lib.applyPalette(d, p), 64, 64, { palette: p }); e.finish();
    const b = e.bytes(); return String.fromCharCode(...b.slice(0, 6)) + ' ' + b.length + ' bytes';
  });
  await step('webcodecs_video_encoder', async () => !!window.VideoEncoder && (await VideoEncoder.isConfigSupported({ codec: 'avc1.640034', width: 1080, height: 1920, bitrate: 8e6, framerate: 30 })).supported);
  await step('image_decoder', () => !!window.ImageDecoder);
  await step('fonts_google', async () => { await document.fonts.load('800 40px Inter'); return document.fonts.check('800 40px Inter'); });
  await step('desktop_shim', async () => { const d = await claude.use('desktop'); return !!(d && d.fs && d.native); });
  await step('home_dir', () => invoke('home_dir'));
  // the Keychain is never touched in a self-test: key_status answers false without asking it
  await step('key_status_no_keychain', async () => { const k = await invoke('key_status'); return k.openai === false && k.google === false; });
  await step('fs_write_read', async () => {
    const dir = out.replace(/\/[^/]*$/, '') + '/selftest-files';
    const d = await claude.use('desktop');
    await d.fs.mkdir(dir);
    await d.fs.writeFile(dir + '/ünïcode file.bin', new Uint8Array([1, 2, 3, 250]));
    return await d.fs.exists(dir + '/ünïcode file.bin');
  });
  await step('window_theme', async () => { await invoke('set_window_theme', { theme: null, rgb: [30, 30, 30] }); return getComputedStyle(document.body).backgroundColor; });
  await step('canvas_letter_spacing', () => 'letterSpacing' in CanvasRenderingContext2D.prototype);
  // the font combo: typing filters the list (System group included), Esc closes it and keeps the font
  await step('font_combo', () => {
    const i = document.querySelector('.fcin'), m = document.querySelector('#fontMenu'); if (!i) return 'FAIL: no combo';
    const was = i._sel.value; i.value = 'helvetica'; i.dispatchEvent(new Event('input', { bubbles: true }));
    const hits = [...m.querySelectorAll('[data-fo]')].map((b) => b.textContent), sys = !!m.querySelector('.fmh');
    i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    const ok = document.querySelectorAll('.fcin').length === 4 && hits.length && hits.every((h) => /helvetica/i.test(h)) && sys && m.hidden && i.value === was && i._sel.value === was;
    return ok ? hits.length + ' matches for "helvetica"' : 'FAIL: ' + hits.join(', ') + ' / system ' + sys + ' / closed ' + m.hidden + ' / ' + i.value;
  });
  // installed fonts are listed (font_families), offered in the pickers under System, and the canvas draws one by name
  await step('system_fonts', async () => {
    const v = await invoke('font_families'), sel = document.querySelector('select[data-k="font"]'), g = sel && sel.querySelector('optgroup[label="System"]');
    const c = document.createElement('canvas').getContext('2d'), w = (f) => { c.font = '40px ' + f; return c.measureText('AaBbWwMm АаЖж').width; };
    const drawn = w('"Helvetica Neue", monospace') !== w('monospace');
    return v.length && v.includes('Helvetica Neue') && g && g.children.length && drawn ? v.length + ' families, ' + g.children.length + ' in the picker' : 'FAIL: ' + v.length + ' / ' + !!g + ' / drawn ' + drawn;
  });
  // every settings label fits its column (open dialogs measured while hidden would read 0, so only visible ones count)
  // a label may be cut with …, but then its hover hint must carry the full text
  await step('labels_fit', () => { const cut = [...document.querySelectorAll('#side .pl')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1); const bad = cut.filter((e) => !(e.title || '').includes(e.textContent.trim())).map((e) => e.textContent); return bad.length ? 'FAIL: no hint for ' + bad.join(', ') : 'cut with hint: ' + (cut.map((e) => e.textContent).join(', ') || 'none'); });
  // every visible sidebar row starts its control at the same x (switch rows put theirs at the right edge)
  await step('sidebar_columns', () => { const xs = new Set([...document.querySelectorAll('#side .prow:not(.full):not(.tog)')].filter((r) => r.offsetParent).map((r) => Math.round(r.children[1].getBoundingClientRect().left))); return xs.size <= 1 ? [...xs].join() + 'px' : 'FAIL: ' + [...xs].join(' / '); });
  await step('typography_controls', () => ['lh', 'ls', 'subLh', 'subLs', 'dlh', 'dls', 'dsubLh', 'dsubLs'].every((k) => document.querySelector(`[data-k="${k}"]`)));
  await step('settings_tabs', () => { const t = [...document.querySelectorAll('#settings [data-st]')].map((b) => b.textContent).join('|'); const panels = document.querySelectorAll('#settings [data-sp]').length; return t === 'General|Fonts|AI' && panels === 3 ? t : 'FAIL: ' + t + ' / ' + panels; });
  // the Settings dialog keeps one height whichever tab is open
  await step('settings_height_steady', () => {
    const ov = document.querySelector('#settings'), dlg = ov.querySelector('.bugdlg'); ov.hidden = false;
    const hs = [...ov.querySelectorAll('[data-st]')].map((b) => { b.click(); return Math.round(dlg.getBoundingClientRect().height); });
    ov.querySelector('[data-st="general"]').click(); ov.hidden = true;
    return new Set(hs).size === 1 ? hs[0] + 'px' : 'FAIL: ' + hs.join(' / ');
  });
  await step('app_info', async () => { const i = await invoke('app_info'); return i.version + ' (' + i.build + ') · shown ' + document.querySelector('#appVersion').textContent + ' ' + document.querySelector('#appBuild').textContent; });
  // the updater is off in a self-test: the check answers with an error, the UI pieces exist and stay hidden
  await step('updates_ui', async () => { let r; try { await invoke('update_check'); r = 'FAIL: check ran in a self-test'; } catch (e) { r = 'no updater in self-test'; } return ['#updCheck', '#updGo', '#updBtn', '[data-k="autoUpdate"]'].every((q) => document.querySelector(q)) && document.querySelector('#updBtn').hidden ? r : 'FAIL: update controls'; });
  // switches draw a track and a 16px knob in WebKit
  await step('switch_drawn', () => { const sp = document.querySelector('#side .switch span') || document.querySelector('.switch span'); const k = getComputedStyle(sp, '::before'); return sp && k.width === '16px' && getComputedStyle(sp).width === '34px' ? 'knob ' + k.width : 'FAIL: ' + (sp ? k.width : 'no switch'); });
  // a sidebar section folds on its header button and opens again (the setting is put back as it was)
  await step('sections_fold', () => {
    const sec = [...document.querySelectorAll('#side .sec')].find((x) => x.offsetParent && x.querySelector(':scope>.ph .phb')); if (!sec) return 'FAIL: no foldable section';
    const b = sec.querySelector('.phb'), h0 = sec.getBoundingClientRect().height, was = sec.classList.contains('closed');
    b.click(); const h1 = sec.getBoundingClientRect().height, closed = sec.classList.contains('closed'); const R = sec.getBoundingClientRect(), P = sec.querySelector(':scope>.ph').getBoundingClientRect(), T = b.getBoundingClientRect(), fg = Math.round(P.top - R.top) + '/' + Math.round(R.bottom - parseFloat(getComputedStyle(sec).borderBottomWidth) - P.bottom) + ' btn ' + Math.round(T.height) + ' ph ' + Math.round(P.height); b.click();
    return closed !== was && h1 < h0 && sec.classList.contains('closed') === was ? sec.dataset.sec + ': ' + Math.round(h0) + ' → ' + Math.round(h1) + 'px, folded gaps ' + fg : 'FAIL: ' + [was, closed, h0, h1].join(' ');
  });
  // every visible sidebar section has the same space above its first child and below its last one
  await step('section_padding', () => {
    const gaps = [...document.querySelectorAll('#side .sec')].filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(), kids = [...x.children].filter((c) => c.offsetParent), a = kids[0].getBoundingClientRect(), b = kids[kids.length - 1].getBoundingClientRect(); return Math.round(a.top - r.top) + '/' + Math.round(r.bottom - parseFloat(getComputedStyle(x).borderBottomWidth) - b.bottom); });
    return new Set(gaps).size === 1 && gaps[0].split('/')[0] === gaps[0].split('/')[1] ? gaps[0] : 'FAIL: ' + gaps.join(' ');
  });
  // scrolled to the end, the last section's 12px is the only space above the pinned export button
  await step('export_footer_gap', () => { const f = [...document.querySelectorAll('#side .xfoot')].find((x) => x.offsetParent); const sec = f && f.previousElementSibling; if (!sec) return 'FAIL: no footer'; const side = document.querySelector('#side'), st = side.scrollTop; side.scrollTop = 1e6; const kids = [...sec.children].filter((c) => c.offsetParent); const g = Math.round(f.getBoundingClientRect().top - kids[kids.length - 1].getBoundingClientRect().bottom); side.scrollTop = st; return g <= 13 ? g + 'px' : 'FAIL: ' + g + 'px'; });
  // the label column is no wider than the widest label and no wider than 30% of the sidebar
  await step('label_column_cap', () => { const side = document.querySelector('#side'), pls = [...side.querySelectorAll('.prow:not(.full):not(.tog)>.pl')].filter((l) => l.offsetParent); const col = Math.round(pls[0].getBoundingClientRect().width), widest = Math.ceil(Math.max(...pls.map((l) => { const r = document.createRange(); r.selectNodeContents(l); return r.getBoundingClientRect().width; }))), cap = Math.round((side.clientWidth - 24) * 0.3); return col <= widest + 5 && col <= cap + 1 ? 'column ' + col + 'px (widest label ' + widest + ', 30% ' + cap + ')' : 'FAIL: column ' + col + ', widest ' + widest + ', 30% ' + cap; });
  // the first visible frame really got drawn after start (image and text, not an empty canvas)
  await step('frames_drawn', async () => {
    for (let i = 0; i < 40; i++) {
      const cv = [...document.querySelectorAll('.frame canvas')].find((c) => { const r = c.getBoundingClientRect(); return r.width > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight; });
      if (cv) { const d = cv.getContext('2d').getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data; if (d[3] && !(d[0] === 34 && d[1] === 34 && d[2] === 34) && !(d[0] === 0 && d[1] === 0 && d[2] === 0)) return 'pixel ' + [...d].slice(0, 3).join(','); }
      await new Promise((r) => setTimeout(r, 100));
    }
    return 'FAIL: no visible frame drawn';
  });
  // the canvas hint line may use the canvas width less 12px a side, not half of it
  await step('hud_width', () => { const h = document.querySelector('#hud'), vp = document.querySelector('#vp'); if (!h || h.hidden || !h.offsetParent) return 'skipped: hints hidden'; const max = parseFloat(getComputedStyle(h).maxWidth) || 0, room = vp.clientWidth - 24, w = h.getBoundingClientRect().width, r = h.getBoundingClientRect(), v = vp.getBoundingClientRect(), mid = Math.abs((r.left + r.right) / 2 - (v.left + v.right) / 2); return w > vp.clientWidth / 2 + 1 || h.scrollHeight <= h.clientHeight + 1 ? (mid <= 1 ? 'width ' + Math.round(w) + ' of ' + room : 'FAIL: off centre by ' + mid) : 'FAIL: capped at ' + Math.round(w) + 'px of ' + room; });
  // the background cannot be replaced while an export runs
  await step('image_locked_during_export', async () => { const t = window.__spTest; t.exporting(true); try { const ok = await t.setFile(new File([new Uint8Array(4)], 'x.png', { type: 'image/png' })); return ok === false ? 'refused' : 'FAIL: accepted'; } finally { t.exporting(false); } });
  // text style levels: Defaults > Global > Overrides
  // the app menu: every reported item has an action, Rust takes the state, a tick item runs and flips
  await step('app_menu', async () => {
    const m = window.__spTest.menu, st = m.state(), ids = m.ids(), miss = Object.keys(st).filter((k) => !ids.includes(k));
    if (miss.length) return 'FAIL: no action for ' + miss.join(', ');
    await invoke('menu_state', { state: st });
    const was = st.nets.check; m.run('nets'); const flipped = m.state().nets.check; m.run('nets');
    const png = m.imgType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10]));
    return flipped === !was && m.state().nets.check === was && png === 'image/png' ? Object.keys(st).length + ' items' : 'FAIL: nets ' + was + '→' + flipped + ', png ' + png;
  });
  await step('text_style_levels', () => window.__spTest.levels());
  // Settings opens as its own window, sized to its panel; a change made there reaches the editor and is applied
  await step('settings_window', async () => {
    const t = window.__spTest, before = t.settings().hints.length;
    await invoke('open_settings');
    for (let i = 0; i < 100; i++) {
      const s = t.settings();
      if (s.probe && s.hints.length >= before + 2) {
        const p = s.probe, h = s.hints.slice(-2);
        if (p.dlg < 200) return 'FAIL: panel ' + p.dlg + 'px high';
        if (Math.abs(p.inner - Math.min(p.dlg, p.max)) > 2) return `FAIL: window ${p.inner}px for a ${p.dlg}px panel (asked ${p.asked}, screen limit ${p.max})`;
        if (h[0] === h[1]) return 'FAIL: change not applied ' + JSON.stringify(h);
        return `window ${p.inner}px, panel ${p.dlg}px, change applied and undone`;
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    const s = t.settings();
    return 'FAIL: ' + (s.probe ? 'no change reached the editor' : 'the Settings window did not report');
  });
  await step('editor_rendered', () => document.querySelectorAll('.frame canvas').length);
  await step('ai_request_refuses_other_hosts', async () => { try { await invoke('ai_request', { provider: 'openai', url: 'https://example.com/x', json: {}, form: null }); return 'FAIL: accepted'; } catch (e) { return String(e); } });
  r.user_agent = navigator.userAgent;
  await invoke('selftest_done', { report: JSON.stringify(r, null, 2) });
})();
