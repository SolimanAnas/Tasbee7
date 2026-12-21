/* Bundled Android launcher bridge. Never loaded by an ordinary browser. */
(function (root) {
  'use strict';
  const plugin = root.Capacitor?.getPlatform?.() === 'android'
    ? root.Capacitor.Plugins?.ZadQuranWidget : null;
  let pending = Promise.resolve();
  let sent;

  function readingTarget(page, mode) {
    if (!Number.isInteger(page) || page < 1 || page > 604) return '';
    if (mode !== 'image' && mode !== 'text') return '';
    const reader = mode === 'text' ? 'quran-text.html' : 'quran.html';
    return 'pages/' + reader + '?page=' + page;
  }

  function publish(progress) {
    if (!plugin) return Promise.resolve();
    return (pending = pending.catch(() => {}).then(async () => {
      const encoded = JSON.stringify(progress);
      if (encoded === sent) return;
      await plugin.update({progress});
      sent = encoded;
    }));
  }

  async function openIfRequested(go, openChooser) {
    if (!plugin) return;
    const state = await plugin.takeOpenRequest();
    if (!state.open) return;
    const target = readingTarget(state.page, state.mode);
    if (target) go(target);
    else openChooser();
  }

  const bridge = {readingTarget, publish, openIfRequested};
  if (typeof module === 'object' && module.exports) module.exports = bridge;
  else root.ZadLauncherQuran = bridge;
})(typeof window === 'object' ? window : globalThis);
