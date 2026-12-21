const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../../js/native-quran-widget.js'), 'utf8');
const { readingTarget } = require('../../js/native-quran-widget.js');
assert.equal(readingTarget(21, 'image'), 'pages/quran.html?page=21');
assert.equal(readingTarget(604, 'text'), 'pages/quran-text.html?page=604');
for (const page of [0, 605, 1.5, '1', NaN]) assert.equal(readingTarget(page, 'text'), '');
assert.equal(readingTarget(1, 'https://example.com/'), '');

const requests = [];
const open = [];
let request = {open: true, page: 31, mode: 'text'};
const plugin = {
  update({progress}) { requests.push(progress); return Promise.resolve(); },
  takeOpenRequest() { return Promise.resolve(request); },
};
const context = {window: {Capacitor: {getPlatform: () => 'android', Plugins: {ZadQuranWidget: plugin}}}};
vm.runInNewContext(source, context);
const win = context.window;
(async () => {
  const bridge = win.ZadLauncherQuran;
  await bridge.publish({page: 31, mode: 'text'});
  await bridge.publish({page: 31, mode: 'text'});
  assert.equal(requests.length, 1);
  await bridge.openIfRequested(v => open.push(v), () => open.push('chooser'));
  request = {open: true, page: 0};
  await bridge.openIfRequested(v => open.push(v), () => open.push('chooser'));
  assert.deepEqual(open, ['pages/quran-text.html?page=31','chooser']);
  const browser = {window: {Capacitor: {getPlatform: () => 'web', Plugins: {ZadQuranWidget: plugin}}}};
  vm.runInNewContext(source, browser);
  await browser.window.ZadLauncherQuran.publish({page: 5});
  assert.equal(requests.length, 1, 'ordinary browser never publishes progress');
  console.log('Quran widget native-only publishing, separate reader routes, and no-history fallback passed.');
})().catch(error => { console.error(error); process.exitCode = 1; });
