/* native-location.js — GPS for the Android app, which has permission for approximate location only.
 *
 * With that permission Android never turns GPS on for a web page: navigator.geolocation gives
 * nothing on phones without Google's network location. The app's ZadLocation plugin can ask GPS
 * for an approximate position, so requests with enableHighAccuracy go there. Everything else,
 * including the permission question, stays with the browser. Nothing changes on the web, in the
 * PWA, or in app versions without the plugin. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else api.install(root);
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function install(win) {
    const cap = win.Capacitor, geo = win.navigator && win.navigator.geolocation;
    if (!geo || !cap || typeof cap.isPluginAvailable !== 'function' || !cap.isPluginAvailable('ZadLocation')) return false;
    const plugin = cap.Plugins && cap.Plugins.ZadLocation;
    if (!plugin || geo.zadNative) return false;
    geo.zadNative = true;
    const get = geo.getCurrentPosition.bind(geo), watch = geo.watchPosition.bind(geo), clear = geo.clearWatch.bind(geo);
    const position = p => ({ coords: { latitude: p.latitude, longitude: p.longitude, accuracy: p.accuracy, altitude: null, altitudeAccuracy: null, heading: null, speed: null }, timestamp: Date.now() });

    // The page asks the browser at the same time, and that request shows the permission question
    // and reports a refusal. Until it is answered, "denied" here only means "not yet".
    function gps(ok, no, timeout, stopped) {
      const end = Date.now() + timeout;
      let done = false;
      const finish = fn => { if (done) return; done = true; clearTimeout(timer); if (!stopped()) fn(); };
      const timer = setTimeout(() => finish(() => no({ code: 3, message: 'Timeout expired' })), timeout);
      (function ask() {
        if (done || stopped()) return;
        plugin.current().then(p => finish(() => ok(position(p))), () => {
          if (Date.now() + 1000 < end) setTimeout(ask, 1000);
        });
      })();
    }

    geo.getCurrentPosition = (ok, no, options) => {
      if (!options || !options.enableHighAccuracy) return get(ok, no, options);
      gps(ok, no || (() => {}), Number.isFinite(options.timeout) ? options.timeout : 30000, () => false);
    };
    const stoppedWatches = new Set();
    geo.watchPosition = (ok, no, options) => {
      const id = watch(ok, no, options);
      if (options && options.enableHighAccuracy) gps(ok, () => {}, Number.isFinite(options.timeout) ? options.timeout : 30000, () => stoppedWatches.has(id));
      return id;
    };
    geo.clearWatch = id => { stoppedWatches.add(id); clear(id); };
    return true;
  }
  return { install };
});
