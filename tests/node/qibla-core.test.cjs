// Unit tests for js/qibla-core.js — the Qibla page's direction maths.
// Run: node tests/node/qibla-core.test.cjs
'use strict';
const path = require('path');
const assert = require('assert');
const Q = require(path.join(__dirname, '..', '..', 'js', 'qibla-core.js'));

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('ok  - ' + name); }
  catch (e) { console.error('✗ ' + name + '\n  ' + e.message); process.exitCode = 1; }
}
const near = (a, b, tol, what) => assert.ok(Math.abs(Q.diff(a, b)) <= tol, `${what || ''} ${a} is not within ${tol}° of ${b}`);
const D = Math.PI / 180;

// An independent bearing: 3-D vectors on the unit sphere instead of the atan2 formula.
function bearingByVectors(lat, lng, lat2, lng2) {
  const v = (la, lo) => [Math.cos(la * D) * Math.cos(lo * D), Math.cos(la * D) * Math.sin(lo * D), Math.sin(la * D)];
  const p = v(lat, lng), k = v(lat2, lng2);
  const north = [-Math.sin(lat * D) * Math.cos(lng * D), -Math.sin(lat * D) * Math.sin(lng * D), Math.cos(lat * D)];
  const east = [-Math.sin(lng * D), Math.cos(lng * D), 0];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const kp = dot(k, p);
  const t = [k[0] - kp * p[0], k[1] - kp * p[1], k[2] - kp * p[2]];   // towards the Kaaba, in the ground plane
  return ((Math.atan2(dot(t, east), dot(t, north)) / D) + 360) % 360;
}

const CITIES = [
  ['Cairo', 30.0444, 31.2357, 136], ['London', 51.5074, -0.1278, 119], ['New York', 40.7128, -74.006, 58],
  ['Jakarta', -6.2088, 106.8456, 295], ['Sydney', -33.8688, 151.2093, 277], ['Dubai', 25.2048, 55.2708, 258],
  ['Istanbul', 41.0082, 28.9784, 152], ['Karachi', 24.8607, 67.0011, 268], ['Medina', 24.4672, 39.6111, 176],
  ['Cape Town', -33.9249, 18.4241, 23], ['Los Angeles', 34.0522, -118.2437, 24], ['Tokyo', 35.6762, 139.6503, 293],
];

test('the Qibla bearing matches an independent vector computation everywhere', () => {
  for (const [name, lat, lng] of CITIES) near(Q.qiblaBearing(lat, lng), bearingByVectors(lat, lng, Q.KAABA.lat, Q.KAABA.lng), 1e-6, name);
  for (let lat = -85; lat <= 85; lat += 17) for (let lng = -180; lng < 180; lng += 23) {
    if (Q.distanceKm(lat, lng, Q.KAABA.lat, Q.KAABA.lng) < 50) continue;
    near(Q.qiblaBearing(lat, lng), bearingByVectors(lat, lng, Q.KAABA.lat, Q.KAABA.lng), 1e-6, `${lat},${lng}`);
  }
});

test('the Qibla bearing of well-known cities is the published one', () => {
  for (const [name, lat, lng, deg] of CITIES) near(Q.qiblaBearing(lat, lng), deg, 0.6, name);   // to the degree
  const precise = { Cairo: 136.14, London: 118.99, 'New York': 58.48, Jakarta: 295.15, Sydney: 277.50 };
  for (const [name, lat, lng] of CITIES) if (precise[name]) near(Q.qiblaBearing(lat, lng), precise[name], 0.01, name);
});

test('places on the equator or the prime meridian are places (0 is a valid coordinate)', () => {
  assert.notStrictEqual(Q.qiblaBearing(0, 0), null);
  assert.notStrictEqual(Q.qiblaBearing(51.48, 0), null);
  assert.strictEqual(Q.qiblaBearing(NaN, 10), null);
  assert.strictEqual(Q.qiblaBearing(95, 10), null);
  assert.strictEqual(Q.qiblaBearing(Q.KAABA.lat, Q.KAABA.lng), null);   // at the Kaaba there is no direction
});

test('distance to the Kaaba', () => {
  assert.ok(Math.abs(Q.distanceToKaaba(30.0444, 31.2357) - 1287) < 2);   // Cairo
  assert.ok(Math.abs(Q.distanceToKaaba(30.0444, 31.2357, true) - 800) < 2);
});

// A phone pose from physical angles: lying flat (beta 0) or tilted up (beta 90 = upright, screen
// facing the user), its top edge (or its back, when upright) towards `facing`.
// W3C: heading of the top edge when flat = 360 − alpha.
const flat = facing => ({ alpha: Q.norm(360 - facing), beta: 0, gamma: 0 });
const tilted = (facing, beta) => ({ alpha: Q.norm(360 - facing), beta, gamma: 0 });

test('a phone lying flat reads the direction of its top edge', () => {
  for (const f of [0, 45, 136, 200, 359]) {
    const p = flat(f);
    near(Q.viewHeading(p.alpha, p.beta, p.gamma, false, 0), f, 1e-9, 'flat ' + f);
  }
});

test('the camera view reads where the back camera looks, at any tilt from 30° to past upright', () => {
  for (const f of [0, 90, 136, 250]) for (const b of [30, 60, 85, 90, 95, 120]) {
    const p = tilted(f, b);
    near(Q.viewHeading(p.alpha, p.beta, p.gamma, true, 0), f, 1e-6, `facing ${f} tilt ${b}`);
  }
});

test('upright, the camera heading does not depend on how alpha and gamma share the turn', () => {
  // at beta 90 alpha and gamma turn about the same axis: only their sum counts
  const a = Q.viewHeading(300, 90, 10, true, 0), b = Q.viewHeading(290, 90, 20, true, 0);
  near(a, b, 1e-6);
});

test('the 2D compass follows a screen turned to landscape', () => {
  // flat, top edge north, screen turned 90° (landscape-primary): the screen's top is the phone's right edge → east
  near(Q.viewHeading(0, 0, 0, false, 90), 90, 1e-9);
  near(Q.viewHeading(0, 0, 0, false, 270), 270, 1e-9);
});

test('Android: north-referenced events give a heading, relative ones none', () => {
  const t = Q.createTracker();
  const r = t.read(Object.assign({ type: 'deviceorientationabsolute', absolute: true }, flat(136)), { camera: false });
  near(r.heading, 136, 1e-9);
  assert.strictEqual(r.accuracy, null);
  assert.strictEqual(t.read(Object.assign({ type: 'deviceorientation', absolute: false }, flat(10)), { camera: false }), null);
});

// iOS: Euler angles in the gyroscope's own frame (turned by `frame`) + the magnetic heading of the top edge.
function iosEvent(facing, beta, frame, accuracy) {
  const top = Q.groundAxes(Q.norm(360 - facing), beta, 0, 0).top;
  const topHeading = Math.hypot(top[0], top[1]) > 1e-9 ? Q.norm(Math.atan2(top[0], top[1]) / D) : facing;
  return { type: 'deviceorientation', absolute: false, alpha: Q.norm(360 - facing + frame), beta, gamma: 0,
    webkitCompassHeading: topHeading, webkitCompassAccuracy: accuracy == null ? 10 : accuracy };
}

test('iOS: the compass anchors the gyroscope, so the camera view stays right when upright', () => {
  const t = Q.createTracker();
  // held flat facing 136°, the gyroscope's frame turned by an arbitrary 73°
  for (let i = 0; i < 5; i++) near(t.read(iosEvent(136, 10, 73), { camera: false }).heading, 136, 1e-6);
  assert.ok(t.anchored);
  // raised upright facing 136°: the top edge points at the sky, but the back camera still faces 136°
  near(t.read(iosEvent(136, 92, 73), { camera: true }).heading, 136, 1e-6);
  // turned to 250° while upright (the compass can't be trusted there, the anchor carries on)
  const up = iosEvent(250, 95, 73);
  up.webkitCompassHeading = 70;   // what an upright top edge may report: flipped
  near(t.read(up, { camera: true }).heading, 250, 1e-6);
});

test('iOS: a poor compass reading does not move the anchor', () => {
  const t = Q.createTracker();
  t.read(iosEvent(90, 0, 200), { camera: false });
  const bad = iosEvent(90, 0, 200); bad.webkitCompassHeading = 140; bad.webkitCompassAccuracy = 60;
  const r = t.read(bad, { camera: false });
  near(r.heading, 90, 1e-6);
  assert.strictEqual(r.accuracy, 60);
  const unknown = iosEvent(90, 0, 200); unknown.webkitCompassHeading = 140; unknown.webkitCompassAccuracy = -1;
  near(t.read(unknown, { camera: false }).heading, 90, 1e-6);
});

test('iOS: until held flat once, the compass reading itself is used', () => {
  const t = Q.createTracker();
  const r = t.read(iosEvent(45, 80, 0), { camera: true, screenAngle: 0 });
  assert.ok(!t.anchored);
  assert.ok(r && Number.isFinite(r.heading));
});

test('relative angle is the short way round', () => {
  assert.strictEqual(Q.relative(10, 350), 20);
  assert.strictEqual(Q.relative(350, 10), -20);
  assert.strictEqual(Q.relative(136, 136), 0);
});

test('an approximate position is uncertain only close to the Kaaba', () => {
  assert.strictEqual(Q.directionUncertain(21.39, 39.86, 2000), true);     // Mina side of Makkah
  assert.strictEqual(Q.directionUncertain(21.39, 39.86, 20), false);      // precise position
  assert.strictEqual(Q.directionUncertain(21.485, 39.19, 2000), false);   // Jeddah
  assert.strictEqual(Q.directionUncertain(24.47, 39.61, 2000), false);    // Madinah
  assert.strictEqual(Q.directionUncertain(NaN, 39.86, 2000), false);
});

console.log(`\n${passed} tests passed`);
