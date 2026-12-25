/**
 * ZadShell — continuous audio while browsing other pages.
 *
 * The app is multi-page: opening another page unloads audio.html and its
 * <audio>. When continuous playback is on (setting "continuousAudio", default
 * on) and something has been played, audio.html stays loaded as a *host* and
 * other pages open inside a full-screen same-origin <iframe> on top of it,
 * with a floating "island" mini player above them.
 *
 * History: navigations inside the frame are intercepted with the Navigation
 * API and turned into location.replace(), while the host records each page
 * as its own history entry ({zad: depth}). So the system back button walks
 * back through the visited pages and finally reveals the player, and closing
 * the frame from the island unwinds exactly our entries. Browsers without the
 * Navigation API just navigate normally (feature off).
 *
 * Pages need no changes: on each frame load the host
 *  - patches HTMLMediaElement.play so a page playing its own audio pauses
 *    the host (no overlapping recitations),
 *  - turns a navigation back to the host page into "close the frame",
 *  - opens external links in a new tab instead of inside the frame.
 */
(function () {
  'use strict';
  const KEY = 'continuousAudio';
  // A page shown inside another host's frame (e.g. audio.html while the radio
  // is the host) must not become a nested host: its links simply navigate the
  // frame, which the outer host intercepts.
  const framedByShell = (() => { try { return window.top !== window && !!window.top.ZadShell; } catch { return false; } })();
  const supported = typeof window.navigation !== 'undefined' && !framedByShell;

  function enabled() {
    try { return localStorage.getItem(KEY) !== 'false'; } catch { return true; }
  }

  let opts = null;          // host callbacks, set by init()
  let frame = null;         // <iframe>
  let island = null;        // floating player
  let depth = 0;            // our history entries currently on the stack
  const meta = {};          // depth -> {kind:'page'|'leave', url}
  let closing = false;      // unwinding our entries after a UI close
  let internalNav = false;  // the next frame navigation is our own replace()
  const frameMedia = new Set();
  let leaveArmed = false;

  // The stack is mirrored in sessionStorage so a reload of the host (pull to
  // refresh while a page is shown in the frame) or a back press into one of
  // our entries from another document can still tell which page an entry is.
  // Without it the reloaded host had no idea what its entries were: refresh
  // showed the player, and back walked through dead entries of the player.
  const SKEY = 'zadShell:' + location.pathname;
  let sid = '';
  let reopen = '';          // page to show again after the host reloaded
  function save() {
    try { sessionStorage.setItem(SKEY, JSON.stringify({ sid, meta })); } catch {}
  }
  function navType() {
    try { const n = performance.getEntriesByType('navigation')[0]; return n ? n.type : ''; } catch { return ''; }
  }
  // Returns true when the page is being replaced (caller stops initialising).
  function restore() {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(SKEY) || 'null'); } catch {}
    const st = history.state;
    const k = st && typeof st.zad === 'number' ? st.zad : 0;
    if (saved && saved.sid && st && st.zs === saved.sid) {
      sid = saved.sid;
      Object.assign(meta, saved.meta || {});
      depth = k;
      for (const d in meta) if (meta[d] && meta[d].kind === 'leave') leaveArmed = true;
      const top = meta[k];
      // A page that was showing in the frame: show it again, so refresh
      // refreshes that page and back keeps walking the visited pages.
      if (k > 0 && top && top.kind === 'page') reopen = top.url;
      // Back from the "leave" entry onto the player's first entry: the user is
      // leaving the player, so keep going instead of showing it a second time.
      if (k === 0 && navType() === 'back_forward' && meta[1] && meta[1].kind === 'leave') {
        try { sessionStorage.removeItem(SKEY); } catch {}
        history.back(); return true;
      }
      return false;
    }
    sid = Math.random().toString(36).slice(2);
    depth = 0;
    for (const d in meta) delete meta[d];
    try { sessionStorage.removeItem(SKEY); } catch {}
    return false;
  }

  // ---------------------------------------------------------------- history
  function push(kind, url, left) {
    depth++;
    meta[depth] = left ? { kind, url, left } : { kind, url };
    history.pushState({ zad: depth, zs: sid }, '');
    save();
  }
  function pageEntries() {
    let n = 0;
    for (let d = depth; d > 0 && meta[d] && meta[d].kind === 'page'; d--) n++;
    return n;
  }
  // Every history entry the host creates carries our depth at that moment
  // (stamped below), so a popstate always says where in our stack we landed —
  // also for entries pushed by BackClose for the host's own sheets.
  function stampHistory() {
    if (history.__zadStamped) return;
    history.__zadStamped = true;
    const wrap = (fn) => function (st, ...rest) {
      if (st == null || typeof st !== 'object') st = {};
      if (typeof st.zad !== 'number') st = Object.assign({}, st, { zad: depth });
      if (!st.zs) st = Object.assign({}, st, { zs: sid });
      return fn.call(history, st, ...rest);
    };
    history.pushState = wrap(history.pushState);
    history.replaceState = wrap(history.replaceState);
  }
  window.addEventListener('popstate', (e) => {
    if (!opts) return;
    const target = (e.state && typeof e.state.zad === 'number') ? e.state.zad : 0;
    if (target >= depth) return;            // not one of ours (e.g. a sheet)
    let popped = null;
    while (depth > target) { popped = meta[depth]; delete meta[depth]; depth--; }
    save();
    const top = meta[depth];
    if (closing) {
      if (top && top.kind === 'page') { history.go(-pageEntries()); return; }
      closing = false; removeFrame(); rearm(); return;
    }
    if (top && top.kind === 'page') { showInFrame(top.url); return; }
    if (frame) { removeFrame(); return; }
    // Back pressed on the host itself while playing: show the page the user
    // came from (normally home) instead of leaving and stopping the audio.
    if (popped && popped.kind === 'leave') {
      if (enabled() && active()) openFrame(popped.url, true);
      else history.back();
    }
  });

  // ------------------------------------------------------------------ frame
  function ensureFrame() {
    if (frame) return frame;
    frame = document.createElement('iframe');
    frame.id = 'zadFrame';
    frame.title = '';
    frame.setAttribute('allow', 'autoplay; clipboard-write; geolocation; microphone; camera; fullscreen');
    frame.addEventListener('load', wireFrame);
    document.body.appendChild(frame);
    document.documentElement.classList.add('zad-frame-open');
    renderIsland();
    return frame;
  }
  // While a page fills the frame, the host page under it can't be seen: the CSS
  // below hides it and pauses its animations, so it isn't redrawn every frame.
  // The audio plays on. Uncovered as soon as the frame is hidden, so closing
  // shows the player at once, not an empty page during the history step back.
  function cover(on) {
    document.documentElement.classList.toggle('zad-frame-covers', on);
  }
  function showInFrame(url) {
    const f = ensureFrame();
    if (f.style.visibility !== 'hidden') cover(true);
    frameMedia.clear();
    try {
      if (f.contentWindow && f.contentWindow.location.href !== 'about:blank') {
        internalNav = true;
        f.contentWindow.location.replace(url);
        return;
      }
    } catch { /* not loaded yet */ }
    f.src = url;
  }
  function removeFrame() {
    cover(false);
    if (frame) { frame.remove(); frame = null; }
    dismissed = false;
    frameMedia.clear();
    document.documentElement.classList.remove('zad-frame-open');
    if (opts && opts.title) document.title = opts.title;
    renderIsland();
  }

  // Only one dedicated player may own the browsing frame. Opening the other
  // player inside our frame would play there until the next page replaces it,
  // leaving the old host's paused controls in the island.
  function isDedicatedPlayer(url) {
    try {
      const dest = new URL(url, location.href);
      return dest.origin === location.origin && ['audio.html', 'audio-new.html', 'radio.html']
        .some(name => dest.pathname === new URL(name, location.href).pathname);
    } catch { return false; }
  }
  function leavePage(url) {
    // After a player switch, the referrer is the old player, not home.
    // Back from the new playing host should keep it alive over home.
    return !url || isDedicatedPlayer(url) ? '../index.html' : url;
  }

  // The host page itself, or another address of it (opts.aliases: audio-new.html
  // is also reached as audio.html, which redirects to it).
  function isHostUrl(u) {
    try {
      const p = new URL(u, location.href).pathname;
      if (p === location.pathname) return true;
      return !!(opts && opts.aliases && opts.aliases.some(a => new URL(a, location.href).pathname === p));
    } catch { return false; }
  }

  function wireFrame() {
    let w;
    try { w = frame.contentWindow; void w.document.title; } catch { return; }
    if (!w || w.__zadWired) return;
    w.__zadWired = true;
    if (w.document.title) document.title = w.document.title;

    // A page playing its own audio pauses the host.
    const P = w.HTMLMediaElement && w.HTMLMediaElement.prototype;
    if (P && !P.__zadPatched) {
      const orig = P.play;
      P.play = function () {
        frameMedia.add(this);
        if (opts && opts.isPlaying()) opts.pause();
        return orig.apply(this, arguments);
      };
      P.__zadPatched = true;
    }

    if (!w.navigation) return;
    w.navigation.addEventListener('navigate', (e) => {
      if (internalNav && e.navigationType === 'replace') { internalNav = false; return; }
      if (!e.cancelable || e.downloadRequest !== null || e.formData || e.hashChange) return;
      if (e.navigationType === 'reload' || e.navigationType === 'traverse') return;
      if (e.destination.sameDocument) return;
      const url = e.destination.url;
      let dest;
      try { dest = new URL(url); } catch { return; }
      e.preventDefault();
      if (dest.origin !== location.origin) { window.open(url, '_blank', 'noopener'); return; }
      if (isHostUrl(url)) {                            // back to the player
        closeFrame();
        if (opts && opts.onHostUrl) { try { opts.onHostUrl(url); } catch { /* host's own handler */ } }
        return;
      }
      // Switching players is a top-level navigation, not a nested player.
      // The newly selected player then hosts its own floating browsing session.
      if (isDedicatedPlayer(url)) { location.assign(url); return; }
      push('page', url);
      showInFrame(url);
    });
  }

  // ------------------------------------------------------------- public API
  function shouldFrame() {
    return supported && enabled() && active();
  }
  // Started, or still connecting: leaving a page that is loading its audio must not cut it.
  function active() { return !!opts && (opts.isActive() || opts.isPlaying()); }
  // left: the user pressed Back on the player, so this page is where they went back to.
  function openFrame(url, left) {
    // beforeOpen may close host sheets (an async history.back()); pushing our
    // entry in the same tick would race it, so wait the delay it returns.
    const wait = (opts && opts.beforeOpen && opts.beforeOpen()) || 0;
    const abs = new URL(url, location.href).href;
    const go = () => { push('page', abs, left); showInFrame(abs); };
    if (wait) setTimeout(go, wait); else go();
  }
  function closeFrame() {
    const n = pageEntries();
    if (!frame) return;
    frame.style.visibility = 'hidden';
    cover(false);
    if (n > 0) { closing = true; history.go(-n); } else removeFrame();
  }
  // Android Back on the player (js/native-back.js): show the previous page over it.
  function leave() {
    if (frame || !shouldFrame()) return false;
    openFrame(leavePage(opts.leaveUrl && opts.leaveUrl()), true);
    return true;
  }
  // The page in the frame, and the same frame entry moved to another page.
  function current() {
    const top = meta[depth];
    return frame && top && top.kind === 'page' ? { url: top.url, left: !!top.left } : null;
  }
  function replacePage(url) {
    if (!current()) return;
    meta[depth].url = new URL(url, location.href).href;
    save(); showInFrame(meta[depth].url);
  }
  function navigate(url) {
    if (shouldFrame() && !isDedicatedPlayer(url)) openFrame(url); else location.href = url;
  }
  // One extra back press is answered by showing the previous page in the
  // frame instead of leaving (armed once per page load, after playback starts).
  let leaveUrl = '';
  function rearm() {                  // back on the player from the island: protect the next Back too
    if (!leaveUrl || !shouldFrame() || Object.values(meta).some(m => m && m.kind === 'leave')) return;
    leaveArmed = false; armLeave(leaveUrl);
  }
  function armLeave(url) {
    url = leavePage(url);
    leaveUrl = url;
    if (leaveArmed || !supported || frame) return;
    // Not while the host has a sheet or dialog open, or the history.back() of one that just
    // closed is still on its way: "leave" would go above that entry, the back would land on
    // it, and the page would open home in the frame as if back had been pressed. Try again.
    if (window.BackClose && window.BackClose.busy && window.BackClose.busy()) { setTimeout(() => armLeave(url), 300); return; }
    leaveArmed = true;
    push('leave', new URL(url, location.href).href);
  }
  function pauseFrameMedia() {
    frameMedia.forEach(m => { try { m.pause(); } catch {} });
  }

  // ----------------------------------------------------------------- island
  const ICONS = {
    play: '<svg viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>',
    collapse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>'
  };
  let state = { title: '', subtitle: '', playing: false, progress: 0, art: '', photo: false };
  let collapsed = false, pos = null;
  let dismissed = false;    // user dropped the island on the ✕ target; hidden until playback starts again
  let zone = null;          // bottom ✕ drop target, shown while dragging
  try { collapsed = localStorage.getItem('zadIslandCollapsed') === '1'; pos = JSON.parse(localStorage.getItem('zadIslandPos') || 'null'); } catch {}

  function buildIsland() {
    island = document.createElement('div');
    island.id = 'zadIsland';
    island.setAttribute('role', 'region');
    island.innerHTML =
      '<div class="zi-bubble" role="button" tabindex="0"><img class="zi-art" alt="" draggable="false"><span class="zi-ring"></span></div>' +
      '<div class="zi-pill">' +
        '<button type="button" class="zi-open" aria-label=""><img class="zi-art" alt="" draggable="false"></button>' +
        '<div class="zi-text"><div class="zi-title"></div><div class="zi-sub"></div></div>' +
        '<button type="button" class="zi-btn zi-play" aria-label=""></button>' +
        '<button type="button" class="zi-btn zi-next" aria-label="">' + ICONS.next + '</button>' +
        '<button type="button" class="zi-btn zi-min" aria-label="">' + ICONS.collapse + '</button>' +
        '<span class="zi-bar"></span>' +
      '</div>';
    document.body.appendChild(island);
    const tr = (k, f) => (window.t ? window.t(k) : f);
    island.setAttribute('aria-label', tr('audio_island_label', 'المشغّل'));
    island.querySelector('.zi-open').setAttribute('aria-label', tr('audio_open_player', 'فتح المشغّل'));
    island.querySelector('.zi-next').setAttribute('aria-label', tr('audio_next', 'التالي'));
    island.querySelector('.zi-min').setAttribute('aria-label', tr('audio_island_collapse', 'تصغير'));
    island.querySelector('.zi-bubble').setAttribute('aria-label', tr('audio_open_player', 'فتح المشغّل'));

    island.querySelector('.zi-play').onclick = () => opts && opts.toggle();
    island.querySelector('.zi-next').onclick = () => opts && opts.next();
    island.querySelector('.zi-open').onclick = closeFrame;
    island.querySelector('.zi-min').onclick = () => setCollapsed(true);
    const bubble = island.querySelector('.zi-bubble');
    bubble.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setCollapsed(false); } };
    enableDrag(island);
  }
  function setCollapsed(v) {
    collapsed = v;
    try { localStorage.setItem('zadIslandCollapsed', v ? '1' : '0'); } catch {}
    renderIsland();
  }
  function renderIsland() {
    const show = !!frame && active() && !dismissed;
    if (!show) { if (island) island.hidden = true; return; }
    if (!island) buildIsland();
    island.hidden = false;
    island.classList.toggle('collapsed', collapsed);
    island.classList.toggle('playing', !!state.playing);
    island.classList.toggle('photo', !!state.photo); // a reciter's portrait: don't spin it
    island.querySelectorAll('.zi-art').forEach(i => { if (state.art && i.getAttribute('src') !== state.art) i.src = state.art; });
    island.querySelector('.zi-title').textContent = state.title || '';
    island.querySelector('.zi-sub').textContent = state.subtitle || '';
    const play = island.querySelector('.zi-play');
    play.innerHTML = state.playing ? ICONS.pause : ICONS.play;
    const tr = (k, f) => (window.t ? window.t(k) : f);
    play.setAttribute('aria-label', state.playing ? tr('audio_pause', 'إيقاف مؤقت') : tr('audio_play', 'تشغيل'));
    island.style.setProperty('--zi-p', Math.max(0, Math.min(100, state.progress || 0)) + '%');
    applyPos();
  }
  function update(s) {
    // Starting playback again (from the player page) brings a dismissed island back.
    if (dismissed && s && s.playing && !state.playing) dismissed = false;
    state = Object.assign(state, s);
    if (island || frame) renderIsland();
  }

  // ------------------------------------------------- drag-to-dismiss target
  const label = (k, f) => { const v = window.t ? window.t(k) : ''; return v && v !== k ? v : f; };
  function buildZone() {
    zone = document.createElement('div');
    zone.id = 'zadDismiss';
    zone.setAttribute('aria-hidden', 'true');
    zone.innerHTML =
      '<div class="zd-circle"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></div>' +
      '<div class="zd-label"></div>';
    document.body.appendChild(zone);
  }
  function showZone(on) {
    if (!zone) buildZone();
    zone.querySelector('.zd-label').textContent = label('audio_island_dismiss', 'إغلاق المشغّل');
    zone.classList.toggle('show', on);
    if (!on) zone.classList.remove('hot');
  }
  // Centre of the ✕ circle, or null while the target isn't on screen.
  function zoneCenter() {
    if (!zone || !zone.classList.contains('show')) return null;
    const c = zone.querySelector('.zd-circle').getBoundingClientRect();
    return { x: c.left + c.width / 2, y: c.top + c.height / 2 };
  }
  function dismissIsland() {
    dismissed = true;
    island.classList.add('zi-dismissing');
    if (opts && opts.isPlaying()) opts.pause();
    setTimeout(() => {
      island.classList.remove('zi-dismissing', 'zi-over-close');
      renderIsland();
    }, 220);
  }

  function applyPos() {
    if (!island) return;
    const h = window.innerHeight;
    const y = pos && typeof pos.y === 'number' ? pos.y : h - 150;
    const inset = edge => document.querySelector('[data-zad-inset=' + edge + ']')?.getBoundingClientRect()[edge === 'top' || edge === 'bottom' ? 'height' : 'width'] || 0;
    const topInset = inset('top'), bottomInset = inset('bottom');
    island.style.top = Math.max(8 + topInset, Math.min(h - bottomInset - 72, y)) + 'px';
    if (collapsed) {
      const side = pos && pos.side === 'left' ? 'left' : 'right';
      island.style.left = side === 'left' ? 'calc(10px + var(--zad-safe-left, 0px))' : 'auto';
      island.style.right = side === 'right' ? 'calc(10px + var(--zad-safe-right, 0px))' : 'auto';
    } else { island.style.left = ''; island.style.right = ''; }
  }
  function enableDrag(el) {
    let sx = 0, sy = 0, oy = 0, moved = false, id = null, hot = false;
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') && !collapsed) return;
      id = e.pointerId; sx = e.clientX; sy = e.clientY; oy = el.getBoundingClientRect().top; moved = false;
      // capture right away: a mouse moving off the small island would
      // otherwise send its moves to the page frame underneath
      try { el.setPointerCapture(id); } catch {}
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 8) return;
      if (!moved) showZone(true);
      moved = true;
      el.classList.add('dragging');
      // Over the ✕ target: highlight it, give a short buzz, and snap the bubble onto it.
      const c = zoneCenter();
      const over = !!c && Math.hypot(e.clientX - c.x, e.clientY - c.y) < 80;
      if (over !== hot) {
        hot = over;
        zone.classList.toggle('hot', hot);
        el.classList.toggle('zi-over-close', hot);
        if (hot && navigator.vibrate) { try { navigator.vibrate(12); } catch {} }
      }
      if (hot && collapsed) {
        el.style.left = (c.x - 29) + 'px'; el.style.right = 'auto';
        el.style.top = (c.y - 29) + 'px';
        return;
      }
      el.style.top = Math.max(8, Math.min(window.innerHeight - 72, oy + dy)) + 'px';
      if (collapsed) { el.style.left = (e.clientX - 28) + 'px'; el.style.right = 'auto'; }
    });
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null; el.classList.remove('dragging');
      if (!moved) {
        // A tap. With pointer capture the click lands on the island itself,
        // so act on what was under the finger here (buttons never get here).
        if (e.type !== 'pointerup') return;
        if (collapsed) { setCollapsed(false); return; }
        const hit = document.elementFromPoint(e.clientX, e.clientY);
        if (hit && hit.closest && hit.closest('.zi-text')) closeFrame();
        return;
      }
      const drop = hot && e.type === 'pointerup';
      hot = false;
      showZone(false);
      el.classList.remove('zi-over-close');
      if (drop) { dismissIsland(); applyPos(); return; }   // keep the last saved position
      pos = { y: el.getBoundingClientRect().top, side: e.clientX < window.innerWidth / 2 ? 'left' : 'right' };
      try { localStorage.setItem('zadIslandPos', JSON.stringify(pos)); } catch {}
      applyPos();
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  window.addEventListener('resize', applyPos);
  window.addEventListener('zad-safe-area-change', applyPos);

  const css = `
html.zad-frame-open, html.zad-frame-open body { overflow: hidden !important; }
/* The host page under a page in the frame (cover() above): not drawn, animations
   paused, no transitions. Its spinning rings, glow and wave bars kept the GPU
   drawing 60 frames a second behind the page, and the progress line's width
   transition, restarted on every time update, kept it doing layout. The frame,
   the island and its drop target stay. */
html.zad-frame-covers body > :not(#zadFrame):not(#zadIsland):not(#zadDismiss),
html.zad-frame-covers body > :not(#zadFrame):not(#zadIsland):not(#zadDismiss) * { visibility: hidden !important; }
html.zad-frame-covers body > :not(#zadFrame):not(#zadIsland):not(#zadDismiss),
html.zad-frame-covers body > :not(#zadFrame):not(#zadIsland):not(#zadDismiss)::before,
html.zad-frame-covers body > :not(#zadFrame):not(#zadIsland):not(#zadDismiss)::after,
html.zad-frame-covers body > :not(#zadFrame):not(#zadIsland):not(#zadDismiss) *,
html.zad-frame-covers body > :not(#zadFrame):not(#zadIsland):not(#zadDismiss) *::before,
html.zad-frame-covers body > :not(#zadFrame):not(#zadIsland):not(#zadDismiss) *::after { animation-play-state: paused !important; transition: none !important; }
#zadFrame { position: fixed; inset: 0; width: 100%; height: 100%; border: 0; z-index: 2147482000; background: var(--bg-surface, #fff); }
#zadIsland { position: fixed; z-index: 2147482002; left: calc(50% + (var(--zad-safe-left, 0px) - var(--zad-safe-right, 0px))/2); transform: translateX(-50%); touch-action: none; user-select: none; -webkit-user-select: none;
  font-family: inherit; direction: rtl; transition: transform .25s, opacity .25s; }
#zadIsland[hidden] { display: none; }
#zadIsland img { -webkit-user-drag: none; user-drag: none; pointer-events: none; }
#zadIsland.dragging { transition: none; }
#zadIsland .zi-pill { position: relative; display: flex; align-items: center; gap: 8px; width: min(92vw, 400px); padding: 7px 8px; border-radius: 999px; overflow: hidden;
  background: var(--glass, rgba(255,255,255,.85)); backdrop-filter: blur(24px) saturate(1.4); -webkit-backdrop-filter: blur(24px) saturate(1.4);
  border: 1px solid var(--glass-border, rgba(0,0,0,.08)); box-shadow: 0 10px 30px rgba(0,0,0,.25); color: var(--text-primary, #0f172a); }
#zadIsland .zi-open { flex: none; padding: 0; border: 0; background: none; cursor: pointer; border-radius: 50%; }
#zadIsland .zi-art { width: 44px; height: 44px; border-radius: 50%; object-fit: cover; display: block; box-shadow: 0 0 0 2px var(--accent-main, #10b981); }
#zadIsland.playing .zi-art { animation: ziSpin 12s linear infinite; }
#zadIsland.photo .zi-art { animation: none; }
#zadIsland .zi-text { flex: 1; min-width: 0; cursor: pointer; }
#zadIsland .zi-title { font-weight: 800; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#zadIsland .zi-sub { font-weight: 600; font-size: 11.5px; color: var(--accent-main, #10b981); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#zadIsland .zi-btn { flex: none; width: 38px; height: 38px; border-radius: 50%; border: 0; display: grid; place-items: center; cursor: pointer;
  background: transparent; color: var(--text-primary, #0f172a); }
#zadIsland .zi-btn svg { width: 18px; height: 18px; fill: currentColor; }
#zadIsland .zi-min svg { fill: none; }
#zadIsland .zi-play { background: var(--accent-main, #10b981); color: #fff; box-shadow: 0 3px 12px var(--accent-glow, rgba(16,185,129,.4)); }
#zadIsland .zi-btn:active { transform: scale(.9); }
#zadIsland .zi-bar { position: absolute; left: 0; bottom: 0; height: 2.5px; width: var(--zi-p, 0%); background: var(--accent-main, #10b981); }
#zadIsland .zi-bubble { display: none; position: relative; width: 58px; height: 58px; border-radius: 50%; cursor: pointer;
  background: var(--glass, rgba(255,255,255,.85)); box-shadow: 0 8px 24px rgba(0,0,0,.3); }
#zadIsland .zi-bubble .zi-art { position: absolute; top: 5px; left: 5px; width: 48px; height: 48px; box-shadow: none; }
#zadIsland .zi-ring { position: absolute; inset: 0; border-radius: 50%;
  background: conic-gradient(var(--accent-main, #10b981) var(--zi-p, 0%), rgba(127,127,127,.25) 0);
  -webkit-mask: radial-gradient(circle, transparent 25px, #000 26px); mask: radial-gradient(circle, transparent 25px, #000 26px); }
#zadIsland.collapsed { transform: none; }
#zadIsland .zi-pill, #zadIsland .zi-bubble { transition: transform .18s, opacity .18s; }
#zadIsland.zi-over-close .zi-pill { opacity: .6; transform: scale(.94); }
#zadIsland.zi-over-close .zi-bubble { transform: scale(.85); }
#zadIsland.zi-dismissing { opacity: 0; }
#zadIsland.zi-dismissing .zi-pill, #zadIsland.zi-dismissing .zi-bubble { transform: scale(.4); }
#zadDismiss { position: fixed; left: 0; right: 0; bottom: 0; z-index: 2147482001; height: 200px; pointer-events: none;
  display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 8px;
  padding-bottom: calc(var(--zad-safe-bottom, env(safe-area-inset-bottom, 0px)) + 26px); font-family: inherit;
  background: linear-gradient(to bottom, transparent, rgba(0,0,0,.35) 45%, rgba(0,0,0,.7));
  opacity: 0; transform: translateY(100%); transition: transform .25s cubic-bezier(.22,1,.36,1), opacity .2s; }
#zadDismiss.show { opacity: 1; transform: none; }
#zadDismiss .zd-circle { width: 64px; height: 64px; border-radius: 50%; display: grid; place-items: center; color: #fff;
  background: rgba(20,20,20,.6); border: 2px solid rgba(255,255,255,.7); box-shadow: 0 6px 20px rgba(0,0,0,.35);
  backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); transition: transform .18s, background .18s; }
#zadDismiss .zd-circle svg { width: 26px; height: 26px; }
#zadDismiss.hot .zd-circle { transform: scale(1.22); background: #ef4444; border-color: #fff; }
#zadDismiss .zd-label { color: #fff; font-size: 12.5px; font-weight: 700; padding: 3px 12px; border-radius: 999px;
  background: rgba(0,0,0,.6); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
#zadIsland.collapsed .zi-pill { display: none; }
#zadIsland.collapsed .zi-bubble { display: block; }
@keyframes ziSpin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { #zadIsland.playing .zi-art { animation: none; } #zadDismiss { transition: opacity .2s; } }`;
  function injectCss() {
    if (document.getElementById('zadShellCss')) return;
    const s = document.createElement('style'); s.id = 'zadShellCss'; s.textContent = css;
    document.head.appendChild(s);
  }

  /**
   * opts: { isActive():bool  — a track has been started on this page
   *         isPlaying():bool, pause(), toggle(), next(),
   *         beforeOpen()     — close host sheets etc. before showing a page,
   *         leaveUrl()       — the page Back should show over the player,
   *         title            — host document title to restore }
   */
  function init(o) {
    opts = Object.assign({ title: document.title }, o);
    injectCss();
    if (!supported) return;
    if (restore()) return;
    stampHistory();
    // stamp the host's own entry so a later reload can recognise our stack
    const st = history.state;
    if (!st || st.zs !== sid || typeof st.zad !== 'number') history.replaceState(Object.assign({}, st || {}, { zad: depth, zs: sid }), '');
    if (reopen) showInFrame(reopen);
  }

  window.ZadShell = { init, navigate, openFrame, closeFrame, shouldFrame, armLeave, leave, current, replacePage, update, pauseFrameMedia,
    isOpen: () => !!frame, supported, enabled, KEY,
    available: typeof window.navigation !== 'undefined' };   // for showing the setting
})();
