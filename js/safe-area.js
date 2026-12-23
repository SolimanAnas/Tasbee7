/* Capacitor 8's SystemBars bridge calculates insets after inspecting the page's
   viewport metadata. A new document, resume, or fold/rotation can change that
   calculation. Re-request it after DOM readiness, never guess a bar height. */
(() => {
  'use strict';
  const root = document.documentElement;
  const eventName = 'zad-safe-area-change';
  const edges = ['top', 'bottom', 'left', 'right'];
  const property = edge => edge === 'top' ? '--zad-status-top' : '--zad-safe-' + edge;
  const inFrame = window !== window.top;
  if (inFrame) {
    // Continuous-player uses a full-window same-origin iframe. Native CSS
    // injection targets the top document, not the child. Share its resolved
    // physical inset, not just the raw custom property.
    try {
      if (window.frameElement?.id !== 'zadFrame') return;
      const host = window.parent;
      const sync = () => {
        for (const edge of edges) {
          const probe = host.document.querySelector('[data-zad-inset=' + edge + ']');
          const vertical = edge === 'top' || edge === 'bottom';
          const value = probe ? probe.getBoundingClientRect()[vertical ? 'height' : 'width'] :
            edge === 'top' ? parseFloat(host.getComputedStyle(host.document.documentElement, '::after').height) : 0;
          if (Number.isFinite(value) && value >= 0) root.style.setProperty('--zad-frame-' + edge, value + 'px');
        }
      };
      const start = () => { sync(); host.addEventListener(eventName, sync); };
      start();
      window.addEventListener('pageshow', start);
      window.addEventListener('pagehide', () => host.removeEventListener(eventName, sync));
    } catch { /* unrelated/cross-origin frame */ }
    return;
  }

  let retries = [];
  const refresh = () => {
    retries.forEach(clearTimeout);
    retries = [];
    // This is the same Android JavascriptInterface that Capacitor 8 uses
    // itself on DOM readiness. It is absent from PWA/browser/iOS contexts.
    const request = () => {
      try { window.CapacitorSystemBarsAndroidInterface?.onDOMReady(); }
      catch { /* a native bridge may be temporarily unavailable */ }
    };
    // The native call is async. Retry after its first layout/commit, bounded
    // to entry/resume events so an inset-triggered resize cannot loop.
    request();
    if (window.CapacitorSystemBarsAndroidInterface) {
      retries = [setTimeout(request, 120), setTimeout(request, 400)];
    }
  };
  const ready = () => {
    refresh();
    // Observe the resolved inset itself, including env() changes that do not
    // mutate the root style. The probe is never painted or hit-testable.
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => window.dispatchEvent(new Event(eventName))) : null;
    for (const edge of edges) {
      const vertical = edge === 'top' || edge === 'bottom';
      const probe = document.createElement('div');
      probe.dataset.zadInset = edge;
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'position:fixed;top:0;left:0;width:' + (vertical ? '0' : 'var(' + property(edge) + ')') + ';height:' + (vertical ? 'var(' + property(edge) + ')' : '0') + ';visibility:hidden;pointer-events:none';
      document.body.appendChild(probe);
      observer?.observe(probe);
    }
    window.dispatchEvent(new Event(eventName));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else ready();
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', refresh);
  window.addEventListener('orientationchange', refresh);
  document.addEventListener('resume', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
})();
