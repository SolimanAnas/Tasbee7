'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { dayKey, importBatch, reportCount, recover } = require('../../js/native-tasbih-widget.js');

function memory(initial = {}) {
  const m = new Map(Object.entries(initial).map(([k, v]) => [k, String(v)]));
  return {
    getItem: key => m.get(key) ?? null,
    setItem: (key, value) => m.set(key, String(value)),
    removeItem: key => m.delete(key),
  };
}
const today = new Date(2026, 11, 21, 0, 2);
const day = dayKey(today);
const yesterday = '2026-12-20';
const todayDate = today.toDateString();
const state = memory({
  currentDhikr: 'hamd',
  counter_subhan: 6, total_subhan: 10, grand_total: 88,
  masbaha_today: 4, masbaha_last_date: todayDate,
  dhikr_log: JSON.stringify({
    [day]: {m: 4, a: 9, d: {hamd: 4}},
    [yesterday]: {m: 12, q: 5, d: {subhan: 7}},
  }),
});
const batch = { id: 'first', days: { [day]: 3, [yesterday]: 2 } };
assert.equal(importBatch(state, batch, today), true);
assert.equal(state.getItem('currentDhikr'), 'hamd', 'launcher does not change the in-app dhikr');
assert.equal(state.getItem('counter_subhan'), '11');
assert.equal(state.getItem('total_subhan'), '15');
assert.equal(state.getItem('grand_total'), '93');
assert.equal(reportCount(state, today), 7);
assert.equal(reportCount(state, new Date(2026, 11, 22, 0, 2)), 0);
let days = JSON.parse(state.getItem('dhikr_log'));
assert.deepEqual(days[day], {m: 7, a: 9, d: {hamd: 4, subhan: 3}});
assert.deepEqual(days[yesterday], {m: 14, q: 5, d: {subhan: 9}});
assert.equal(importBatch(state, batch, today), false, 'replayed native batch changes nothing');
assert.equal(state.getItem('grand_total'), '93');
assert.equal(importBatch(state, { id: 'second', days: { [yesterday]: 1, bad: 123 } }, today), true);
assert.equal(reportCount(state, today), 7, 'yesterday’s delayed import never increments today');
assert.equal(state.getItem('grand_total'), '94');
days = JSON.parse(state.getItem('dhikr_log'));
assert.equal(days[yesterday].m, 15);
assert.equal(days.bad, undefined);

// A widget that counted other adhkar credits each one; unknown ids and any
// remainder stay with the default, and the day total is never exceeded.
const mixed = memory({ counter_hamd: 1, total_hamd: 5 });
assert.equal(importBatch(mixed, { id: 'mixed', days: { [day]: 6 },
  dhikr: { [day]: { hamd: 3, takbeer: 1, nope: 9 } } }, today), true);
assert.equal(mixed.getItem('counter_hamd'), '4');
assert.equal(mixed.getItem('total_hamd'), '8');
assert.equal(mixed.getItem('total_takbeer'), '1');
assert.equal(mixed.getItem('total_subhan'), '2');
assert.equal(mixed.getItem('grand_total'), '6');
assert.equal(mixed.getItem('total_nope'), null);
assert.deepEqual(JSON.parse(mixed.getItem('dhikr_log'))[day], { m: 6, d: { hamd: 3, takbeer: 1, subhan: 2 } });
assert.equal(importBatch(memory(), { id: 'over', days: { [day]: 2 }, dhikr: { [day]: { hamd: 50 } } }, today), true);

// Simulate the process being killed after the first counter write. The durable
// journal completes exact target writes, and an unacknowledged batch remains safe.
const interrupted = memory({ counter_subhan: 3, grand_total: 9 });
const write = interrupted.setItem;
interrupted.setItem = (key, value) => {
  if (key === 'total_subhan') throw new Error('interrupted');
  write(key, value);
};
assert.throws(() => importBatch(interrupted, batch, today), /interrupted/);
assert.equal(interrupted.getItem('counter_subhan'), '8');
interrupted.setItem = write;
assert.equal(recover(interrupted), true);
assert.equal(interrupted.getItem('counter_subhan'), '8');
assert.equal(interrupted.getItem('grand_total'), '14');
assert.equal(importBatch(interrupted, batch, today), false);
assert.equal(importBatch(interrupted, { id: 'new', days: { [day]: 1 } }, today), true);
assert.equal(reportCount(interrupted, today), 4);

const code = fs.readFileSync(path.join(__dirname, '../../js/native-tasbih-widget.js'), 'utf8');
const trace = [];
const browser = { Capacitor: { getPlatform: () => 'web', Plugins: { ZadTasbihWidget: {
  getBatch: () => { throw new Error('must not use a browser plugin'); },
} } } };
vm.runInNewContext(code, { window: browser });
const fresh = memory();
const native = {
  localStorage: fresh,
  Capacitor: { getPlatform: () => 'android', Plugins: { ZadTasbihWidget: {
    getBatch: async () => ({ id: 'native', days: { [dayKey(new Date())]: 4 } }),
    report: async data => {
      trace.push([data.batchId, data.today]);
      if (trace.length === 1) throw new Error('native ack temporarily failed');
    },
    takeOpenRequest: async () => ({ open: true }),
  } } },
};
vm.runInNewContext(code, { window: native });
(async () => {
  assert.equal(await browser.ZadLauncherTasbih.sync(), false);
  assert.deepEqual(await Promise.all([native.ZadLauncherTasbih.sync(), native.ZadLauncherTasbih.sync()]), [true, false]);
  assert.deepEqual(trace, [['native', 4], ['native', 4]]);
  let target = '';
  await native.ZadLauncherTasbih.openIfRequested(path => { target = path; });
  assert.equal(target, 'pages/masbaha.html');
  console.log('Tasbih widget: daily rollover, exactly-once import, weekly history, native gating, and safe navigation passed.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
