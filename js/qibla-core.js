/* qibla-core.js — the direction maths of the Qibla page (pages/qibla.html), kept apart from
   the page so it can be unit-tested (tests/node/qibla-core.test.cjs). No DOM.

   Angles are degrees, clockwise from north. Headings from the sensors are MAGNETIC; the page
   adds the declination (js/wmm.js) to compare them with the TRUE bearing of the Kaaba.

   Sensors:
   - Android (Chrome, Samsung Internet, WebView): 'deviceorientationabsolute' gives the W3C
     Euler angles relative to magnetic north (Android's rotation vector).
   - iOS (Safari, WebKit): 'deviceorientation' gives Euler angles in an arbitrary frame (the
     gyroscope's), plus webkitCompassHeading: the magnetic heading of the phone's TOP edge
     (CLHeading.magneticHeading) and webkitCompassAccuracy (± degrees, −1 when unknown).
     The top edge has no heading when the phone stands upright, which is how the camera
     view is held, so webkitCompassHeading alone can swing there. Instead it is used, while
     the phone is held flat enough, to anchor the gyroscope's frame to magnetic north; both
     views are then read from the same Euler angles as on Android.

   Classic script, no dependencies; also loadable from Node for tests. */
/* global module */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.QiblaCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const KAABA = { lat: 21.422487, lng: 39.826206 };
  const R_KM = 6371.0088;            // mean Earth radius
  const KM_PER_MI = 1.609344;
  const D = Math.PI / 180;

  const norm = a => ((a % 360) + 360) % 360;
  // a − b, the short way round: (−180, 180]
  const diff = (a, b) => { const d = norm(a - b); return d > 180 ? d - 360 : d; };
  const isPlace = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

  // Great-circle distance in km between two places.
  function distanceKm(lat1, lng1, lat2, lng2) {
    const dLat = (lat2 - lat1) * D, dLng = (lng2 - lng1) * D;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * D) * Math.cos(lat2 * D) * Math.sin(dLng / 2) ** 2;
    return 2 * R_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // The Qibla: initial bearing of the great circle from the place to the Kaaba (true north).
  // null for an invalid place, or at the Kaaba itself, where there is no direction.
  function qiblaBearing(lat, lng) {
    if (!isPlace(lat, lng)) return null;
    if (distanceKm(lat, lng, KAABA.lat, KAABA.lng) < 0.01) return null;
    const p1 = lat * D, p2 = KAABA.lat * D, dl = (KAABA.lng - lng) * D;
    const y = Math.sin(dl) * Math.cos(p2);
    const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return norm(Math.atan2(y, x) / D);
  }

  // Close to the Kaaba an approximate position can point the wrong way: true when a position
  // that may be `accuracyM` metres off could turn the direction by more than 10 degrees.
  function directionUncertain(lat, lng, accuracyM) {
    if (!isPlace(lat, lng) || !(accuracyM > 0)) return false;
    const km = distanceKm(lat, lng, KAABA.lat, KAABA.lng);
    return accuracyM / 1000 > km * Math.sin(10 * D);
  }

  function distanceToKaaba(lat, lng, miles) {
    if (!isPlace(lat, lng)) return null;
    const km = distanceKm(lat, lng, KAABA.lat, KAABA.lng);
    return miles ? km / KM_PER_MI : km;
  }

  // Ground directions (east, north) of the phone's axes for the W3C Euler angles
  // (Z-X'-Y'': alpha, beta, gamma), and of the screen's top edge for a screen turned by
  // screenAngle (screen.orientation.angle). A vector's length is how far it lies from vertical.
  function groundAxes(alpha, beta, gamma, screenAngle) {
    const sA = Math.sin(alpha * D), cA = Math.cos(alpha * D);
    const sB = Math.sin(beta * D), cB = Math.cos(beta * D);
    const sG = Math.sin(gamma * D), cG = Math.cos(gamma * D);
    const right = [cA * cG - sA * sB * sG, sA * cG + cA * sB * sG];   // +X
    const top = [-sA * cB, cA * cB];                                   // +Y, the phone's top edge
    const back = [-cA * sG - sA * sB * cG, -sA * sG + cA * sB * cG];  // −Z, the back camera
    const th = (screenAngle || 0) * D;
    const screenTop = [Math.cos(th) * top[0] + Math.sin(th) * right[0], Math.cos(th) * top[1] + Math.sin(th) * right[1]];
    return { top, back, screenTop };
  }
  const headingOf = v => norm(Math.atan2(v[0], v[1]) / D);
  const len = v => Math.hypot(v[0], v[1]);

  // Heading of what the view shows: the 2D compass reads the screen's top edge, the camera
  // view the back camera. Each falls back to the other near its own degenerate pose (top
  // edge pointing up, camera pointing down).
  function viewHeading(alpha, beta, gamma, camera, screenAngle) {
    const ax = groundAxes(alpha, beta || 0, gamma || 0, screenAngle);
    let v = camera ? ax.back : ax.screenTop;
    if (len(v) < 0.25) v = camera ? ax.screenTop : ax.back;
    return headingOf(v);
  }

  // Turns orientation events into the magnetic heading of the current view.
  //   tracker.read(event, { camera, screenAngle }) → { heading, accuracy } or null
  // accuracy: ± degrees on iOS (−1 or more than ~25 means the compass needs calibrating),
  // null where the browser does not tell.
  const IOS_FLAT = 0.6;        // learn the anchor only while the top edge is ≤ ~53° from level
  const IOS_GOOD = 25;         // … and the compass reports at most ±25°
  function createTracker() {
    let anchor = null;         // iOS: magnetic north − the gyroscope's frame
    return {
      reset() { anchor = null; },
      get anchored() { return anchor != null; },
      read(ev, view) {
        const camera = !!(view && view.camera);
        const screenAngle = (view && view.screenAngle) || 0;
        const euler = ev.alpha != null && ev.beta != null && ev.gamma != null;
        const ch = ev.webkitCompassHeading;
        if (ch != null && ch >= 0) {
          const acc = ev.webkitCompassAccuracy != null ? ev.webkitCompassAccuracy : null;
          if (!euler) return { heading: norm(ch + screenAngle), accuracy: acc };
          const top = groundAxes(ev.alpha, ev.beta, ev.gamma, 0).top;
          if (len(top) >= IOS_FLAT && (acc == null || (acc >= 0 && acc <= IOS_GOOD))) {
            const sample = diff(ch, headingOf(top));
            anchor = anchor == null ? sample : norm(anchor + 0.1 * diff(sample, anchor));
          }
          // Until the phone has been held flat enough once, the compass's own reading is
          // the best there is (it is fine for the 2D compass, which is held flat).
          if (anchor == null) return { heading: norm(ch + screenAngle), accuracy: acc };
          return { heading: norm(viewHeading(ev.alpha, ev.beta, ev.gamma, camera, screenAngle) + anchor), accuracy: acc };
        }
        // Android: only north-referenced events give a heading (plain 'deviceorientation'
        // on Chrome is relative to wherever the phone pointed at first).
        if (ev.alpha != null && (ev.absolute || ev.type === 'deviceorientationabsolute')) {
          return { heading: viewHeading(ev.alpha, ev.beta, ev.gamma, camera, screenAngle), accuracy: null };
        }
        return null;
      },
    };
  }

  // The Qibla relative to a heading: + to the right, − to the left, (−180, 180].
  const relative = (qibla, heading) => diff(qibla, heading);

  return { KAABA, norm, diff, isPlace, distanceKm, qiblaBearing, distanceToKaaba, directionUncertain, groundAxes, viewHeading, createTracker, relative };
});
