const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const azkar = fs.readFileSync(path.join(__dirname, '../../pages/azkar.html'), 'utf8');
const bridge = azkar.match(/function syncAdhkarLauncher\(\) \{[\s\S]*?\n\}/)?.[0];
assert.ok(bridge);
for (const [platform, type, offset, expected] of [
  ['android', 'morning', 0, 1], ['android', 'night', 0, 1], ['android', 'sleeping', 0, 1],
  ['android', 'after-prayer', 0, 0], ['web', 'morning', 0, 0], ['android', 'morning', -1, 0],
]) {
  const calls = [];
  class FixedDate extends Date {
    constructor() { super(2026, 11, 21, 14, 30); }
  }
  vm.runInNewContext(bridge + '\nsyncAdhkarLauncher();', {
    Date: FixedDate,
    window: {Capacitor: {getPlatform: () => platform,
      Plugins: {ZadAdhkarWidget: {update: data => { calls.push(data); return Promise.resolve(); }}}}},
    type, azkarData: [{count: 3}, {count: 1}, {count: 8}], savedCounts: [2, 1, 0],
    launcherAdhkarReadDay: new Date(2026, 11, 21 + offset, 14, 30).toDateString(),
  });
  assert.equal(calls.length, expected);
  if (expected) assert.equal(JSON.stringify(calls[0]),
    JSON.stringify({type, day: '2026-12-21', completed: 1, total: 3}));
}
console.log('Adhkar widget: three categories, completed-item totals, browser guard and stale-day guard passed.');
