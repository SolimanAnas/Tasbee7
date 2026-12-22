const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

process.env.TZ = 'Asia/Dubai';
const { snapshot, keys } = require('../../js/native-prayer-widget.js');
const sandbox = { localStorage: { getItem: () => null }, Date };
sandbox.self = sandbox;
vm.createContext(sandbox);
for (const file of ['data/adhan.js', 'js/prayer-service.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../..', file), 'utf8'), sandbox);
}
const options = {
  now: new Date(2026, 11, 21, 23, 50),
  lat: 25.2048, lng: 55.2708, timezone: 'Asia/Dubai',
  lang: 'ar', city: 'دبي', labels: keys, upcoming: keys, remaining: keys.map(k => 'until ' + k),
  setup: 'Set location', stale: 'Refresh times',
  calculate: (lat, lng, day) => sandbox.PrayerService.times(lat, lng, day, 'UAE'),
  formatTime: d => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
  formatHijri: d => d.toLocaleDateString('ar-SA-u-ca-islamic', {day: 'numeric', month: 'long'}),
};
const saved = snapshot(options);
assert.equal(saved.rtl, true);
assert.equal(saved.days.length, 14);
assert.equal(saved.city, 'دبي');
assert.equal(saved.remaining[3], 'until asr');
assert.equal(saved.days[0].day, '2026-12-21');
assert.equal(saved.days[1].day, '2026-12-22');
assert.ok(saved.days[1].epochs[0] > options.now.getTime());
assert.equal(saved.days[0].epochs[0], sandbox.PrayerService.times(options.lat, options.lng, options.now, 'UAE').fajr.getTime());
assert.equal(saved.days[0].times.length, 6);
assert.ok(saved.days.every(day => day.epochs.every((n, k) => !k || n > day.epochs[k - 1])));
assert.ok(!('lat' in saved) && !('lng' in saved));
assert.equal(snapshot({ ...options, lang: 'en' }).rtl, false);
assert.deepEqual(snapshot({ ...options, lat: NaN }).days, []);
assert.deepEqual(snapshot({ ...options, lng: 181 }).days, []);
assert.deepEqual(snapshot({ ...options, calculate: () => null }).days, []);
assert.equal(snapshot({ ...options, lat: 0, lng: 0 }).days.length, 14);

const calls = [];
const bridgeSandbox = { window: { Capacitor: { getPlatform: () => 'android', Plugins: { ZadPrayerWidget: {
  update({ schedule }) { calls.push(schedule); return Promise.resolve(); },
  takeOpenRequest() { return Promise.resolve({open: true}); },
} } } }, Date };
vm.createContext(bridgeSandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../js/native-prayer-widget.js'), 'utf8'), bridgeSandbox);
(async () => {
  const launcher = bridgeSandbox.window.ZadLauncherPrayer;
  await launcher.publish(options);
  await launcher.publish(options);
  assert.equal(calls.length, 1);
  let opened = false;
  await launcher.openIfRequested(() => { opened = true; });
  assert.equal(opened, true);
  console.log('Widget schedule, date rollover, no-location fallback, RTL and native bridge passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });

const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8');
const loader = html.match(/function initPrayerWidgetBridge\(\) \{[\s\S]*?\n\}/)?.[0];
assert.ok(loader, 'homepage contains the native bridge loader');
for (const [platform, hasPlugin] of [['web', false], ['web', true], ['android', false], ['android', true], ['ios', true]]) {
  const scripts = [];
  const events = [];
  const context = {
    window: { Capacitor: { getPlatform: () => platform, Plugins: hasPlugin ? { ZadPrayerWidget: {} } : {} } },
    document: {
      createElement(tag) { assert.equal(tag, 'script'); return {}; },
      head: { appendChild(script) { scripts.push(script); } },
      addEventListener(event, listener) { events.push([event, listener]); },
    },
    refreshPrayerTimes() { events.push('refresh'); },
    openPrayerModal() { events.push('open'); },
  };
  vm.runInNewContext(loader + '\ninitPrayerWidgetBridge();', context);
  if (platform === 'android' && hasPlugin) {
    assert.equal(scripts.length, 1);
    assert.equal(scripts[0].src, 'js/native-prayer-widget.js');
    context.window.ZadLauncherPrayer = { openIfRequested: async callback => callback() };
    scripts[0].onload();
    assert.equal(events[0][0], 'visibilitychange');
    assert.deepEqual(events.slice(1), ['refresh'], 'a widget tap stays on the home page');
  } else {
    assert.deepEqual(scripts, []);
    assert.deepEqual(events, []);
  }
}
