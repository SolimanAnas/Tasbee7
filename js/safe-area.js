/* Capacitor 8's SystemBars bridge calculates insets after inspecting the page's
   viewport metadata. A new document, resume, or fold/rotation can change that
   calculation. Re-request it after DOM readiness, never guess a bar height. */
(() => {
  'use strict';
  const root = document.documentElement;
  const eventName = 'zad-safe-area-change';
  const inFrame = window !== window.top;
  if (inFrame) {
    // Continuous-player uses a full-window same-origin iframe. Native CSS
    // injection targets the top document, not the child. Share its resolved
    // physical inset, not just the raw custom property.
    try {
      if (window.frameElement?.id !== 'zadFrame') return;
      const host = window.parent;
      const sync = () => {
        const top = parseFloat(host.getComputedStyle(host.document.documentElement, '::after').height);
        if (Number.isFinite(top) && top >= 0) {
          root.style.setProperty('--zad-frame-top', top + 'px');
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
    const probe = document.createElement('div');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:var(--zad-status-top);visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => window.dispatchEvent(new Event(eventName)));
      observer.observe(probe);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready, { once: true });
  else ready();
  window.addEventListener('pageshow', refresh);
  window.addEventListener('focus', refresh);
  window.addEventListener('orientationchange', refresh);
  document.addEventListener('resume', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
})();
