/* Native launcher controls reuse the actual WebView players (including offline
 * audio and radio fallback streams). No media engine is installed in the PWA. */
(function (root) {
  'use strict';
  const kinds = ['audio', 'radio'];
  const commands = ['toggle', 'previous', 'next'];
  function normalize(kind, state) {
    const number = Number(state.progress);
    const seconds = value => Number.isFinite(Number(value)) ? Math.max(0, Math.min(86400, Math.floor(Number(value)))) : 0;
    return {kind, title: String(state.title || '').slice(0, 240),
      subtitle: String(state.subtitle || '').slice(0, 240),
      art: String(state.art || '').match(/\/images\/(?:album\.png|reciters\/[a-z0-9_'-]+\.webp)(?:$|\?)/i)?.[0].split('?')[0].slice(1) || 'images/album.png',
      playing: state.playing === true, busy: state.busy === true, attached: state.attached !== false,
      elapsed: kind === 'audio' ? seconds(state.elapsed) : 0, duration: kind === 'audio' ? seconds(state.duration) : 0,
      progress: kind === 'audio' && Number.isFinite(number) ? Math.max(0, Math.min(100, Math.round(number))) : 0};
  }

  function install(win) {
    let top;
    try { top = win.top; if (top.location.origin !== win.location.origin) return; } catch (_) { return; }
    const cap = top.Capacitor;
    const plugin = cap?.getPlatform?.() === 'android' && cap.Plugins?.ZadPlayerWidget;
    if (!plugin) return;
    const hub = top.__zadNativePlayerHub || (top.__zadNativePlayerHub = {});
    function current(kind) {
      const handler = hub[kind];
      try { return handler && !handler.win.closed && handler.win.document === handler.doc ? handler : null; }
      catch (_) { return null; }
    }
    function dispatch(kind, action) {
      if (!kinds.includes(kind) || !commands.includes(action)) return false;
      const target = current(kind);
      if (!target || !target.ready()) return false;
      if (action !== 'toggle' || !target.snapshot().playing && !target.snapshot().busy) {
        const other = current(kind === 'audio' ? 'radio' : 'audio');
        if (other) other.pause();
        // Stop any separate player hosted inside a continuous-player frame.
        target.win.ZadShell?.pauseFrameMedia?.();
      }
      target.command(action);
      return true;
    }
    top.ZadNativePlayerDispatch = dispatch;
    function register(kind, callbacks) {
      if (!kinds.includes(kind)) return;
      const target = {...callbacks, win, doc: win.document};
      hub[kind] = target;
      let last = '', pending = Promise.resolve(), lastAt = 0;
      function publish(force = false) {
        if (current(kind) !== target || !target.ready()) return;
        const state = normalize(kind, target.snapshot());
        const encoded = JSON.stringify(state);
        if (!force && (encoded === last || (state.playing && Date.now() - lastAt < 10000 &&
          JSON.stringify({...state, progress: 0, elapsed: 0}) === JSON.stringify({...JSON.parse(last || '{}'), progress: 0, elapsed: 0})))) return;
        last = encoded; lastAt = Date.now();
        pending = pending.catch(() => {}).then(() => plugin.update({state})).catch(() => {last = '';});
      }
      function detach() {
        if (current(kind) !== target) return;
        const state = normalize(kind, {...target.snapshot(), playing:false, busy:false, attached:false});
        delete hub[kind];
        pending = pending.catch(() => {}).then(() => plugin.update({state})).catch(() => {});
      }
      win.addEventListener('pagehide', detach);
      win.addEventListener('pageshow', () => {hub[kind] = target; publish(true);});
      win.document.addEventListener('visibilitychange', () => publish(true));
      // Cold widget taps are consumed after the catalog is ready, once.
      const params = new URLSearchParams(win.location.search);
      const coldAction = params.get('widgetAction');
      let coldPending = commands.includes(coldAction);
      function ready() {
        if (!target.ready()) return;
        publish(true);
        if (coldPending) {
          coldPending = false; params.delete('widgetAction');
          const search = params.toString();
          win.history.replaceState(win.history.state, '', win.location.pathname+(search?'?'+search:'')+win.location.hash);
          dispatch(kind, coldAction);
        }
      }
      return {publish, ready, dispatch: action => dispatch(kind, action)};
    }
    win.ZadNativePlayer = {register};
  }
  if (typeof module === 'object' && module.exports) module.exports = {normalize, install};
  else install(root);
})(typeof window === 'object' ? window : globalThis);
