/* app-dialog.js — the app's own confirmation and message windows, in place of the browser's
 * plain confirm() / alert() boxes (which show the site's address and ignore the app's look).
 *
 * Classic script, defines global AppDialog:
 *   AppDialog.confirm(message, opts) → Promise<boolean>   true = the main button
 *   AppDialog.alert(message, opts)   → Promise<void>
 * opts: { title, ok, cancel, danger (a red main button), icon: 'question' | 'warn' | 'info' | 'error' | 'success' | 'delete' }
 *   (a confirm with icon 'delete' and no `ok` says «حذف» / Delete on its main button)
 *
 * - Follows the app theme (light / dark / sepia, from data-theme) and the page's own accent
 *   colour (--accent-main, else --accent) with readable text on it; the page's font; RTL.
 * - A real dialog: focus moves in and stays in (Tab), Escape or a tap outside cancels, focus goes
 *   back where it was, the Android back button closes it (BackClose, where the page has it).
 * - One at a time: a second call waits for the first to close.
 */
(function (global) {
  'use strict';
  if (global.AppDialog) return;

  const WORDS = {
    ar: { ok: 'موافق', cancel: 'إلغاء', delete: 'حذف' },
    en: { ok: 'OK', cancel: 'Cancel', delete: 'Delete' },
    tr: { ok: 'Tamam', cancel: 'İptal', delete: 'Sil' },
    ur: { ok: 'ٹھیک ہے', cancel: 'منسوخ', delete: 'حذف کریں' },
    ckb: { ok: 'باشە', cancel: 'پاشگەزبوونەوە', delete: 'سڕینەوە' },
    hi: { ok: 'ठीक है', cancel: 'रद्द करें', delete: 'मिटाएँ' },
    bn: { ok: 'ঠিক আছে', cancel: 'বাতিল', delete: 'মুছুন' },
    id: { ok: 'Oke', cancel: 'Batal', delete: 'Hapus' },
    fr: { ok: 'OK', cancel: 'Annuler', delete: 'Supprimer' },
    es: { ok: 'Aceptar', cancel: 'Cancelar', delete: 'Eliminar' },
    ml: { ok: 'ശരി', cancel: 'റദ്ദാക്കുക', delete: 'ഡിലീറ്റ് ചെയ്യുക' },
    fa: { ok: 'تأیید', cancel: 'لغو', delete: 'حذف' },
  };
  function lang() {
    let l = '';
    try { l = (global.I18n && typeof I18n.getLang === 'function' && I18n.getLang()) || localStorage.getItem('zad_lang') || ''; } catch (e) { /* no storage */ }
    l = l || document.documentElement.lang || 'ar';
    return WORDS[l] ? l : (WORDS[l.slice(0, 2)] ? l.slice(0, 2) : 'ar');
  }
  function word(k) {
    const key = 'dlg_' + k;
    try {
      if (global.I18n && typeof I18n.t === 'function') { const v = I18n.t(key); if (v && v !== key) return v; }
    } catch (e) { /* not loaded */ }
    return WORDS[lang()][k];
  }

  const ICONS = {
    question: '<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4"/><path d="M12 17.4h.01"/>',
    warn: '<path d="M10.3 3.9 2.4 17.6A2 2 0 0 0 4.1 20.6h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9.2v4.3"/><path d="M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5"/><path d="M12 7.6h.01"/>',
    error: '<circle cx="12" cy="12" r="9.5"/><path d="m15 9-6 6M9 9l6 6"/>',
    success: '<circle cx="12" cy="12" r="9.5"/><path d="m8 12.3 2.7 2.7L16.2 9.5"/>',
    delete: '<path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M5.5 7l1 12a2 2 0 0 0 2 1.8h7a2 2 0 0 0 2-1.8l1-12"/><path d="M9 7V4.8A1 1 0 0 1 10 3.8h4a1 1 0 0 1 1 1V7"/>',
  };

  const CSS = `
/* over a page's own open modal <dialog>, the window goes in a modal <dialog> of its own (see open()) */
.app-dlg-host{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;overflow:visible}
.app-dlg-host::backdrop{background:transparent}
.app-dlg-back{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:20px 16px;
  background:rgba(2,6,23,.55);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);animation:appDlgFade .18s ease-out}
.app-dlg{--dlg-bg:#fff;--dlg-text:#0f172a;--dlg-muted:#475569;--dlg-line:rgba(15,23,42,.1);--dlg-soft:rgba(15,23,42,.06);
  --dlg-danger:#dc2626;--dlg-on-danger:#fff;
  width:100%;max-width:380px;max-height:calc(100vh - 40px);overflow:auto;box-sizing:border-box;
  background:var(--dlg-bg);color:var(--dlg-text);border:1px solid var(--dlg-line);border-radius:22px;
  box-shadow:0 24px 60px rgba(0,0,0,.35),0 2px 8px rgba(0,0,0,.12);padding:24px 22px 18px;text-align:center;
  font-family:inherit;line-height:1.6;animation:appDlgIn .22s cubic-bezier(.2,.9,.3,1.2)}
[data-theme="dark"] .app-dlg{--dlg-bg:#151c2c;--dlg-text:#f8fafc;--dlg-muted:#cbd5e1;--dlg-line:rgba(255,255,255,.1);--dlg-soft:rgba(255,255,255,.07);
  --dlg-danger:#f87171;--dlg-on-danger:#2a0808}
[data-theme="sepia"] .app-dlg,[data-theme="warm"] .app-dlg{--dlg-bg:#fbf4e4;--dlg-text:#3c2a18;--dlg-muted:#6b5236;--dlg-line:rgba(60,42,24,.14);--dlg-soft:rgba(60,42,24,.07);
  --dlg-danger:#b03a2e;--dlg-on-danger:#fff}
.app-dlg-ic{width:54px;height:54px;margin:0 auto 12px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  background:color-mix(in srgb,var(--dlg-accent) 16%,transparent);color:var(--dlg-accent-ink)}
.app-dlg.danger .app-dlg-ic{background:color-mix(in srgb,var(--dlg-danger) 15%,transparent);color:var(--dlg-danger)}
.app-dlg-ic svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.app-dlg-title{margin:0 0 6px;font-size:18px;font-weight:800;line-height:1.45;color:var(--dlg-text)}
.app-dlg-msg{margin:0;font-size:15.5px;color:var(--dlg-muted);white-space:pre-line;overflow-wrap:anywhere}
.app-dlg-title+.app-dlg-msg{font-size:15px}
.app-dlg-msg:only-of-type{color:var(--dlg-text)}
.app-dlg-acts{display:flex;gap:10px;margin-top:20px}
.app-dlg-btn{flex:1 1 0;min-height:48px;padding:10px 14px;border-radius:14px;border:1px solid transparent;font:inherit;font-size:15.5px;font-weight:800;
  cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .12s ease,filter .12s ease}
.app-dlg-btn:active{transform:scale(.97)}
.app-dlg-btn:focus-visible{outline:3px solid var(--dlg-accent);outline-offset:2px}
.app-dlg-ok{background:var(--dlg-accent);color:var(--dlg-on-accent);box-shadow:0 6px 16px color-mix(in srgb,var(--dlg-accent) 30%,transparent)}
.app-dlg-ok:hover{filter:brightness(1.06)}
.app-dlg.danger .app-dlg-ok{background:var(--dlg-danger);color:var(--dlg-on-danger);box-shadow:0 6px 16px color-mix(in srgb,var(--dlg-danger) 28%,transparent)}
.app-dlg.danger .app-dlg-ok:focus-visible{outline-color:var(--dlg-danger)}
.app-dlg-cancel:focus-visible{outline-color:var(--dlg-muted)}
.app-dlg-cancel{background:var(--dlg-soft);color:var(--dlg-text);border-color:var(--dlg-line)}
.app-dlg-cancel:hover{background:color-mix(in srgb,var(--dlg-text) 10%,transparent)}
.app-dlg-back.out{animation:appDlgFade .14s ease-in reverse forwards}
.app-dlg-back.out .app-dlg{animation:appDlgIn .14s ease-in reverse forwards}
@keyframes appDlgFade{from{opacity:0}to{opacity:1}}
@keyframes appDlgIn{from{opacity:0;transform:translateY(10px) scale(.96)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.app-dlg-back,.app-dlg,.app-dlg-back.out,.app-dlg-back.out .app-dlg{animation:none}}
@supports not (background:color-mix(in srgb,red 10%,transparent)){
  .app-dlg-ic{background:var(--dlg-soft)} .app-dlg-ok,.app-dlg.danger .app-dlg-ok{box-shadow:none}}
`;
  function style() {
    if (document.getElementById('appDlgCss')) return;
    const s = document.createElement('style');
    s.id = 'appDlgCss';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  // ---- the page's accent colour, and a text colour that reads on it ----
  function rgbOf(col) {
    const c = document.createElement('canvas').getContext('2d');
    if (!c) return null;
    c.fillStyle = '#010203';
    c.fillStyle = col;
    const v = c.fillStyle;
    if (v === '#010203' && col.replace(/\s/g, '').toLowerCase() !== '#010203') return null;
    if (v[0] === '#') return [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16));
    const m = v.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(',').map(parseFloat);
    if (p.length > 3 && p[3] < 0.6) return null;      // too see-through to be a button
    return p.slice(0, 3);
  }
  const lum = rgb => {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
  };
  const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const hex = rgb => '#' + rgb.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mix = (rgb, to, k) => rgb.map((v, i) => v + (to[i] - v) * k);
  function accent(box) {
    const theme = document.documentElement.getAttribute('data-theme') || (document.body && document.body.getAttribute('data-theme')) || 'light';
    const fall = theme === 'dark' ? '#10b981' : theme === 'sepia' || theme === 'warm' ? '#8a5a1c' : '#059669';
    const cs = getComputedStyle(document.body || document.documentElement);
    let rgb = null;
    for (const name of ['--accent-main', '--accent', '--primary']) {
      const v = cs.getPropertyValue(name).trim();
      if (v && (rgb = rgbOf(v))) break;
    }
    rgb = rgb || rgbOf(fall);
    // the main button's text: white or a deep shade of the accent, whichever reads better
    const L = lum(rgb), deep = mix(rgb, [0, 0, 0], 0.82);
    const onAccent = ratio(L, 1) >= ratio(L, lum(deep)) ? '#ffffff' : hex(deep);
    // the icon on the dialog: the accent, darkened or lightened until it reads on the surface
    const bg = rgbOf(getComputedStyle(box).getPropertyValue('--dlg-bg').trim()) || [255, 255, 255];
    const dark = lum(bg) < 0.4;
    let ink = rgb;
    for (let k = 0; k < 8 && ratio(lum(ink), lum(bg)) < 3; k++) ink = mix(ink, dark ? [255, 255, 255] : [0, 0, 0], 0.18);
    box.style.setProperty('--dlg-accent', hex(rgb));
    box.style.setProperty('--dlg-on-accent', onAccent);
    box.style.setProperty('--dlg-accent-ink', hex(ink));
  }

  let chain = Promise.resolve();
  let chainWait = null;          // the window on screen, until it has gone
  let seq = 0;
  function open(kind, message, opts) {
    opts = opts || {};
    const run = () => new Promise(resolve => {
      style();
      const id = 'appDlg' + (++seq);
      const back = document.createElement('div');
      back.className = 'app-dlg-back';
      const box = document.createElement('div');
      box.className = 'app-dlg' + (opts.danger ? ' danger' : '');
      box.setAttribute('role', kind === 'confirm' ? 'alertdialog' : 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-describedby', id + 'm');
      const dir = /^(ar|ur|ckb|fa|he)/.test(lang()) ? 'rtl' : 'ltr';     // the language of its words
      box.setAttribute('dir', dir);
      const icon = ICONS[opts.icon] || ICONS[kind === 'confirm' ? (opts.danger ? 'warn' : 'question') : 'info'];
      box.innerHTML = '<div class="app-dlg-ic" aria-hidden="true"><svg viewBox="0 0 24 24">' + icon + '</svg></div>' +
        (opts.title ? '<h2 class="app-dlg-title" id="' + id + 't"></h2>' : '') +
        '<p class="app-dlg-msg" id="' + id + 'm"></p>' +
        '<div class="app-dlg-acts">' +
        (kind === 'confirm' ? '<button type="button" class="app-dlg-btn app-dlg-cancel"></button>' : '') +
        '<button type="button" class="app-dlg-btn app-dlg-ok"></button></div>';
      if (opts.title) { box.querySelector('.app-dlg-title').textContent = opts.title; box.setAttribute('aria-labelledby', id + 't'); }
      box.querySelector('.app-dlg-msg').textContent = String(message == null ? '' : message);
      const okBtn = box.querySelector('.app-dlg-ok');
      const noBtn = box.querySelector('.app-dlg-cancel');
      okBtn.textContent = opts.ok || word(kind === 'confirm' && opts.icon === 'delete' ? 'delete' : 'ok');
      if (noBtn) noBtn.textContent = opts.cancel || word('cancel');
      back.appendChild(box);
      // A page with an open modal <dialog> makes everything outside it inert, so a plain overlay
      // could be seen but not used: show the window in a modal <dialog> of its own, above it.
      const before = document.activeElement;
      let host = null;
      let modalOpen = false;
      try { modalOpen = !!document.querySelector('dialog:modal'); } catch (e) { /* no :modal support */ }
      if (modalOpen && typeof HTMLDialogElement === 'function') {
        host = document.createElement('dialog');
        host.className = 'app-dlg-host';
        host.appendChild(back);
        document.body.appendChild(host);
        host.addEventListener('cancel', e => { e.preventDefault(); close(false); });
        try { host.showModal(); } catch (e) { host.setAttribute('open', ''); }
      } else {
        document.body.appendChild(back);
      }
      accent(box);

      let done = false;
      const viaBack = !!global.BackClose;
      let gone = null;
      const removed = new Promise(r => { gone = r; });
      chainWait = removed;
      function close(answer, fromBack) {
        if (done) return;
        done = true;
        window.removeEventListener('keydown', onKey, true);
        if (viaBack && !fromBack) { try { BackClose.closed(); } catch (e) { /* fine */ } }
        back.classList.add('out');
        let left = false;
        const leave = () => {
          if (left) return;
          left = true;
          back.remove();
          if (host) { try { host.close(); } catch (e) { /* fine */ } host.remove(); }
          if (before && before.focus && document.contains(before)) { try { before.focus({ preventScroll: true }); } catch (e) { /* fine */ } }
          gone();
        };
        back.addEventListener('animationend', e => { if (e.target === back) leave(); });
        setTimeout(leave, 220);
        resolve(kind === 'confirm' ? answer : undefined);
      }
      function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(false); return; }
        if (e.key === 'Tab') {
          const els = [noBtn, okBtn].filter(Boolean);
          const i = els.indexOf(document.activeElement);
          e.preventDefault(); e.stopImmediatePropagation();
          els[(i + (e.shiftKey ? -1 : 1) + els.length) % els.length].focus();
        }
      }
      okBtn.addEventListener('click', () => close(true));
      if (noBtn) noBtn.addEventListener('click', () => close(false));
      back.addEventListener('click', e => { if (e.target === back) close(false); });
      window.addEventListener('keydown', onKey, true);       // ahead of the page's own sheets
      if (viaBack) { try { BackClose.opened(() => close(false, true)); } catch (e) { /* fine */ } }
      // the safe choice has the focus when the main button is destructive
      (opts.danger && noBtn ? noBtn : okBtn).focus({ preventScroll: true });
    });
    // the next window opens once this one has gone (its answer comes at the tap)
    const p = chain.then(run);
    chain = p.then(() => chainWait, () => chainWait);
    return p;
  }

  global.AppDialog = {
    confirm: (message, opts) => open('confirm', message, opts),
    alert: (message, opts) => open('alert', message, opts),
  };
})(window);
