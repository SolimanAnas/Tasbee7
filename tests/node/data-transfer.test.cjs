'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {
  exportable,
  collect,
  merge,
  mergeRows,
  pack,
  unpack,
  packWithin,
} = require('../../js/data-transfer-core.js');

function fakeStorage(entries = {}) {
  const keys = Object.keys(entries);
  return {
    get length() { return keys.length; },
    key: i => (i >= 0 && i < keys.length ? keys[i] : null),
    getItem: k => (Object.prototype.hasOwnProperty.call(entries, k) ? entries[k] : null),
  };
}

// 1. exportable()
const excluded = [
  'audio-cache-metadata',
  'audioOfflineIndex',
  'audioOfflineSizes',
  'quranV3DlDone',
  'quranV3DlSnooze',
  'quranV3DlDismissed',
  'notificationUserId',
  'notificationState',
  'zad_install_never',
  'zad_install_snooze',
  'zad_play_app',
  'zad_offline_notice_shown',
  'zad_tasbih_widget_import_v1',
  'zad_transfer_id',
  'zad_transfer_later',
  'prayerTimes',
  'debug',
  'sb-sibling-auth-token',
  'neon_save',
  'mathScore',
  'ayah_page_v2_1',
  'counter_otherApp',
  'zad_transfer_journal',
  'zad_notif_debug',
  'ayah_page_v1_001',
  'ayah_page_v1_604',
];
for (const k of excluded) {
  assert.equal(exportable(k), false, `expected ${k} to be non-exportable`);
}
for (const k of ['grand_total', 'dhikr_log', 'bookmarks', 'theme', 'lastPage']) {
  assert.equal(exportable(k), true, `expected ${k} to be exportable`);
}

// 2. collect()
const collected = collect(fakeStorage({
  grand_total: '42',
  debug: '1',
  ayah_page_v1_12: '{"cached":true}',
  counter_custom_123: '7',
  'sb-sibling-auth-token': 'private',
  neon_save: 'private',
  favorites: '[{"poem":7}]',
}));
assert.deepEqual(collected, { grand_total: '42', counter_custom_123: '7' });

// 3. merge(): ignore non-exportable & non-string in old, missing/null in current
assert.deepEqual(
  merge(
    { zad_lang: 'en', quranReciter: null },
    {
      debug: '1',
      ayah_page_v1_1: 'x',
      badNum: 123,
      zad_lang: 'en',
      quranReciter: 'from_old',
      neon_save: 'private',
    }
  ),
  { quranReciter: 'from_old' }
);

// 3a. counters
assert.deepEqual(
  merge(
    { grand_total: '10', total_subhan: '5', counter_hamd: 'bad', total_hawqala: '3' },
    { grand_total: '7', total_subhan: '0', counter_hamd: '9', total_hawqala: '-1' }
  ),
  { grand_total: '17', counter_hamd: '9', total_hawqala: '-1' }
);

// 3b. dhikr_log
const curLog = {
  '2026-12-20': { m: 4, a: 2, d: { subhan: 3, hamd: 1 } },
  '2026-12-21': { q: 10 },
};
const oldLog = {
  '2026-12-20': { m: 6, q: 5, d: { subhan: 2, takbeer: 4 } },
  '2026-12-19': { a: 8, d: { hamd: 8 } },
};
const mergedLogRes = merge({ dhikr_log: JSON.stringify(curLog) }, { dhikr_log: JSON.stringify(oldLog) });
assert.deepEqual(JSON.parse(mergedLogRes.dhikr_log), {
  '2026-12-20': { m: 10, a: 2, q: 5, d: { subhan: 5, hamd: 1, takbeer: 4 } },
  '2026-12-21': { q: 10 },
  '2026-12-19': { a: 8, d: { hamd: 8 } },
});

// 3c. daily pairs (masbaha, azkar, khatma)
const d1 = new Date(2026, 11, 20).toDateString();
const d2 = new Date(2026, 11, 21).toDateString();
assert.deepEqual(
  merge(
    {
      masbaha_today: '4', masbaha_last_date: d2,
      azkar_today: '10', azkar_last_date: d1,
      khatma_today: '3', khatma_last_date: d2,
    },
    {
      masbaha_today: '5', masbaha_last_date: d2,
      azkar_today: '2', azkar_last_date: d2,
      khatma_today: '99', khatma_last_date: d1,
    }
  ),
  {
    masbaha_today: '9',
    azkar_today: '2',
    azkar_last_date: d2,
  }
);
// Side with no date counts as oldest
assert.deepEqual(
  merge({ masbaha_today: '4' }, { masbaha_today: '2', masbaha_last_date: d1 }),
  { masbaha_today: '2', masbaha_last_date: d1 }
);
assert.deepEqual(
  merge({ masbaha_today: '4', masbaha_last_date: d1 }, { masbaha_today: '9' }),
  {}
);

// 3d. streakDays + streak_last_date (including DST-crossing)
// gap > 0 and gap <= current streak => old streak + gap, dated current date
assert.deepEqual(
  merge(
    { streakDays: '5', streak_last_date: new Date(2026, 11, 21).toDateString() },
    { streakDays: '4', streak_last_date: new Date(2026, 11, 18).toDateString() }
  ),
  { streakDays: '7' } // gap = 3 <= 5 => 4 + 3 = 7
);
// gap > current streak => keep current
assert.deepEqual(
  merge(
    { streakDays: '2', streak_last_date: new Date(2026, 11, 21).toDateString() },
    { streakDays: '10', streak_last_date: new Date(2026, 11, 18).toDateString() }
  ),
  {}
);
// gap === 0 => larger streak
assert.deepEqual(
  merge(
    { streakDays: '3', streak_last_date: d2 },
    { streakDays: '6', streak_last_date: d2 }
  ),
  { streakDays: '6' }
);
// gap < 0 => old is later
assert.deepEqual(
  merge(
    { streakDays: '3', streak_last_date: d1 },
    { streakDays: '2', streak_last_date: d2 }
  ),
  { streakDays: '2', streak_last_date: d2 }
);
// DST spring-forward crossing (2026-03-07 -> 2026-03-10, 3 calendar days even if 71h)
assert.deepEqual(
  merge(
    { streakDays: '4', streak_last_date: new Date(2026, 2, 10).toDateString() },
    { streakDays: '5', streak_last_date: new Date(2026, 2, 7).toDateString() }
  ),
  { streakDays: '8' } // gap = 3 <= 4 => 5 + 3 = 8
);

// 3e. reading position group
assert.deepEqual(
  merge(
    { lastPage: '10', lastSurah: '2', lastPageText: 'cur', lastPageTime: '2000' },
    { lastPage: '5', lastSurah: '1', lastPageText: 'old', lastPageTime: '1000' }
  ),
  {}
);
assert.deepEqual(
  merge(
    { lastPage: '10', lastSurah: '2', lastPageText: 'cur', lastPageTime: '2026-12-20T00:00:00Z' },
    { lastPage: '50', lastSurah: '3', lastPageText: 'old', lastPageTime: '2026-12-21T00:00:00Z' }
  ),
  { lastPage: '50', lastSurah: '3', lastPageText: 'old', lastPageTime: '2026-12-21T00:00:00Z' }
);

// 3f. JSON arrays, plain objects, prototype-pollution protection
const arrMerge = merge(
  {
    quranBookmarks: JSON.stringify([{ id: 1, label: 'cur' }, { id: 2, label: 'two' }, 'x']),
    notificationSettings: '{"nested":{"a":1,"arr":[1,2]},"keep":true}',
  },
  {
    quranBookmarks: JSON.stringify([{ id: 1, label: 'old' }, 'x', { id: 3, label: 'three' }]),
    notificationSettings: '{"nested":{"a":9,"arr":[3,2]},"__proto__":{"polluted":true},"constructor":{"bad":1},"prototype":{"bad":2}}',
  }
);
assert.deepEqual(JSON.parse(arrMerge.quranBookmarks), [
  { id: 1, label: 'old' },
  'x',
  { id: 3, label: 'three' },
  { id: 2, label: 'two' },
]);
const parsedPrefs = JSON.parse(arrMerge.notificationSettings);
assert.deepEqual(parsedPrefs, { nested: { a: 9, arr: [3, 2, 1] }, keep: true });
assert.equal(({}).polluted, undefined);
assert.equal(Object.prototype.hasOwnProperty.call(parsedPrefs, 'constructor'), false);
assert.equal(Object.prototype.hasOwnProperty.call(parsedPrefs, 'prototype'), false);

// 3g. anything else: old wins
assert.deepEqual(merge({ theme: 'dark' }, { theme: 'light' }), { theme: 'light' });

// 4. mergeRows()
assert.deepEqual(
  mergeRows(
    [{ id: 1, surah: 2, ayah: 5 }, { id: 2, surah: 3, ayah: 1 }],
    [{ id: 9, ayah: 5, surah: 2 }, { id: 10, surah: 4, ayah: 7 }]
  ),
  [{ surah: 4, ayah: 7 }]
);


// Export and import never include unrelated apps, even if a supplied copy contains them.
assert.deepEqual(merge({}, { grand_total: '3', neon_save: 'private', 'sb-sibling-auth-token': 'private',
  counter_otherApp: '4', bookmarks: '[{"poem":7}]', favorites: '[{"poem":7}]' }), { grand_total: '3' });
assert.deepEqual(merge({}, { bookmarks: '[1,604]', favorites: '[{"reciter":"R","surah":"S","url":"https://example.com/a.mp3","unrelated":"secret"}]' }),
  { bookmarks: '[1,604]', favorites: '[{"reciter":"R","surah":"S","url":"https://example.com/a.mp3"}]' });

// Recover a process killed after the first target write without doubling the total.
const data = new Map([['grand_total','15'], ['zad_transfer_journal', JSON.stringify({
  id: '0123456789abcdef0123456789abcdef', writes: { grand_total: '15', total_subhan: '5' },
  before: [['grand_total','10'], ['total_subhan',null]]
})]]);
const mem = { getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,v), removeItem: k => data.delete(k) };
const applyLocal = require('../../js/data-transfer-core.js').applyLocalStorage;
const copy = { id: '0123456789abcdef0123456789abcdef', ls: { grand_total: '5', total_subhan: '5' } };
applyLocal(mem, copy);
applyLocal(mem, copy);
assert.equal(data.get('grand_total'), '15');
assert.equal(data.get('total_subhan'), '5');
assert.equal(data.has('zad_transfer_journal'), false);
const fresh = new Map([['grand_total','10'], ['themeMode','dark']]);
const freshMem = {
  get length() { return fresh.size; }, key: i => [...fresh.keys()][i],
  getItem: k => fresh.get(k) ?? null, setItem: (k,v) => fresh.set(k,v), removeItem: k => fresh.delete(k)
};
applyLocal(freshMem, { ...copy, ls: { ...copy.ls, neon_save: 'private', themeMode: 'sepia' } });
assert.equal(fresh.get('grand_total'), '15');
assert.equal(fresh.get('themeMode'), 'sepia');
assert.equal(fresh.has('neon_save'), false);
assert.equal(fresh.has('zad_transfer_journal'), false);

// Browser UMD check
const coreCode = fs.readFileSync(path.join(__dirname, '../../js/data-transfer-core.js'), 'utf8');
const browserGlobal = {};
vm.runInNewContext(coreCode, {
  window: browserGlobal,
  TextEncoder,
  TextDecoder,
  btoa,
  atob,
});
assert.equal(typeof browserGlobal.ZadTransferCore.exportable, 'function');

(async () => {
  // 5. pack / unpack: gzip ("g.") + Arabic text round trip
  const sample = {
    v: 1,
    ls: { dhikr: 'سبحان الله وبحمده', note: 'لا إله إلا الله' },
    db: { sessions: [{ surah: 'الفاتحة' }], mistakes: [], revisions: [] },
  };
  const packedGzip = await pack(sample);
  assert.equal(packedGzip.startsWith('g.'), true);
  assert.deepEqual(await unpack(packedGzip), sample);

  // Fallback "j." format when CompressionStream is absent
  const unpackedNoGzip = await browserGlobal.ZadTransferCore.pack(sample);
  assert.equal(unpackedNoGzip.startsWith('j.'), true);
  assert.deepEqual(await unpack(unpackedNoGzip), sample);

  // Large ~5 MB payload does not overflow stack
  const big = { v: 1, ls: { huge: 'أ'.repeat(1_800_000) }, db: { sessions: [], mistakes: [], revisions: [] } };
  const packedBig = await pack(big);
  const unpackedBig = await unpack(packedBig);
  assert.equal(unpackedBig.ls.huge.length, 1_800_000);

  // Malformed inputs & wrong version
  await assert.rejects(() => unpack(123));
  await assert.rejects(() => unpack('x.abc'));
  await assert.rejects(() => unpack('j.!!!'));
  const wrongVersion = await pack({ v: 2, ls: {}, db: {} });
  await assert.rejects(() => unpack(wrongVersion));
  const notObj = await pack([1, 2, 3]);
  await assert.rejects(() => unpack(notObj));

  // 6. packWithin() without mutating input
  const original = {
    v: 1,
    ls: {
      small: 'ok',
      medium: 'm'.repeat(300),
      large: 'L'.repeat(1000),
    },
    db: {
      sessions: [{ s: 1 }],
      mistakes: Array.from({ length: 50 }, (_, i) => ({ i, text: 'mistake_' + i })),
      revisions: [{ r: 1 }],
    },
  };
  const snapshot = JSON.stringify(original);
  const fullLen = (await pack(original)).length;
  const withoutMistakesLen = (await pack({
    v: 1,
    ls: original.ls,
    db: { sessions: original.db.sessions, revisions: original.db.revisions },
  })).length;

  const fit1 = await packWithin(original, withoutMistakesLen);
  assert.equal(fit1.data.length <= withoutMistakesLen, true);
  assert.deepEqual(fit1.dropped, ['mistakes']);
  assert.equal(JSON.stringify(original), snapshot, 'packWithin must not mutate input');

  const tightMax = Math.min(fullLen, withoutMistakesLen) - 40;
  const fit2 = await packWithin(original, tightMax);
  assert.equal(fit2.data.length <= tightMax, true);
  assert.equal(fit2.dropped[0], 'mistakes');
  assert.equal(fit2.dropped[1], 'large');
  assert.equal(JSON.stringify(original), snapshot, 'packWithin must not mutate input');

  const androidSource = fs.readFileSync(path.join(__dirname, '../../native/transfer/java/com/solimananas/zad/ZadTransferPlugin.java'), 'utf8');
  assert.match(androidSource, /https:\/\/solimananas\.github\.io\/Tasbee7\/pages\/transfer\.html/);
  assert.doesNotMatch(androidSource, /Files\.readAllBytes|bridge\.get(?:Server|Local)Url/);
  console.log('Data transfer core: exportable, collect, merge, mergeRows, pack/unpack, and packWithin passed.');
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
