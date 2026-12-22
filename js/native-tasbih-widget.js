/* Bundled Android launcher bridge; the ordinary website never loads it. */
(function (root) {
  'use strict';

  const journalKey = 'zad_tasbih_widget_import_v1';
  const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
  const dhikrNames = {
    subhan: 'سبحان الله',
    hamd: 'الحمد لله',
    takbeer: 'الله أكبر',
    tahleel: 'لا إله إلا الله',
    subhanwabihamdih: 'سبحان الله وبحمده',
  };
  const allowedKeys = new Set([
    'grand_total', 'dhikr_log', 'dhikr_names', 'masbaha_today', 'masbaha_last_date',
    ...Object.keys(dhikrNames).flatMap(id => ['counter_' + id, 'total_' + id]),
  ]);

  function dayKey(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') +
      '-' + String(date.getDate()).padStart(2, '0');
  }

  function number(raw) {
    const n = Number(raw);
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  }

  function added(a, b) {
    return Math.min(Number.MAX_SAFE_INTEGER, number(a) + number(b));
  }

  function readObject(storage, key) {
    try {
      const value = JSON.parse(storage.getItem(key) || '{}');
      return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch (error) {
      return {};
    }
  }

  function reportCount(storage, now) {
    return storage.getItem('masbaha_last_date') === now.toDateString()
      ? number(storage.getItem('masbaha_today')) : 0;
  }

  function getWrites(storage, days, now, byDhikr) {
    const log = readObject(storage, 'dhikr_log');
    const names = readObject(storage, 'dhikr_names');
    const today = dayKey(now);
    const todayBefore = reportCount(storage, now);
    const sums = {};
    let lifetime = 0;
    let currentIncrement = 0;
    for (const [day, raw] of Object.entries(days).sort(([a], [b]) => a.localeCompare(b))) {
      const taps = number(raw);
      if (!dayPattern.test(day) || !taps) continue;
      const entry = log[day] && typeof log[day] === 'object' && !Array.isArray(log[day]) ? log[day] : {};
      const perDhikr = entry.d && typeof entry.d === 'object' && !Array.isArray(entry.d) ? entry.d : {};
      entry.m = added(day === today ? Math.max(number(entry.m), todayBefore) : entry.m, taps);
      let remaining = taps;
      const dayDhikr = byDhikr && typeof byDhikr[day] === 'object' && !Array.isArray(byDhikr[day]) ? byDhikr[day] : null;
      if (dayDhikr) {
        for (const [id, rawShare] of Object.entries(dayDhikr)) {
          if (!Object.prototype.hasOwnProperty.call(dhikrNames, id)) continue;
          const share = Math.min(number(rawShare), remaining);
          if (!share) continue;
          perDhikr[id] = added(perDhikr[id], share);
          sums[id] = added(sums[id], share);
          remaining -= share;
        }
      }
      if (remaining > 0) {
        perDhikr.subhan = added(perDhikr.subhan, remaining);
        sums.subhan = added(sums.subhan, remaining);
      }
      entry.d = perDhikr;
      log[day] = entry;
      lifetime = added(lifetime, taps);
      if (day === today) currentIncrement = added(currentIncrement, taps);
    }
    if (!lifetime) return {};
    const writes = {
      grand_total: added(storage.getItem('grand_total'), lifetime),
      dhikr_log: JSON.stringify(log),
      dhikr_names: '',
    };
    for (const [id, sum] of Object.entries(sums)) {
      if (!sum) continue;
      names[id] = names[id] || dhikrNames[id];
      writes['counter_' + id] = added(storage.getItem('counter_' + id), sum);
      writes['total_' + id] = added(storage.getItem('total_' + id), sum);
    }
    writes.dhikr_names = JSON.stringify(names);
    if (currentIncrement) {
      writes.masbaha_today = added(todayBefore, currentIncrement);
      writes.masbaha_last_date = now.toDateString();
    }
    return writes;
  }

  // Replay exact target values if the WebView closed mid-import. After a completed
  // import the same native batch ID can be acknowledged again without double-counting.
  function finishJournal(storage, journal) {
    for (const [key, value] of Object.entries(journal.writes || {})) {
      if (allowedKeys.has(key)) {
        storage.setItem(key, String(value));
      }
    }
    storage.setItem(journalKey, JSON.stringify({ id: journal.id, complete: true }));
  }

  function recover(storage) {
    const journal = readObject(storage, journalKey);
    if (!journal.id || journal.complete || !journal.writes) return false;
    finishJournal(storage, journal);
    return true;
  }

  function importBatch(storage, batch, now) {
    const recovered = recover(storage);
    if (!batch || typeof batch.id !== 'string' || !batch.id ||
        !batch.days || typeof batch.days !== 'object') return recovered;
    const prev = readObject(storage, journalKey);
    if (prev.complete && prev.id === batch.id) return recovered;
    const byDhikr = batch.dhikr && typeof batch.dhikr === 'object' && !Array.isArray(batch.dhikr)
      ? batch.dhikr : undefined;
    const writes = getWrites(storage, batch.days, now, byDhikr);
    const journal = { id: batch.id, writes };
    storage.setItem(journalKey, JSON.stringify(journal));
    finishJournal(storage, journal);
    return recovered || Object.keys(writes).length > 0;
  }

  const plugin = root.Capacitor?.getPlatform?.() === 'android'
    ? root.Capacitor.Plugins?.ZadTasbihWidget : null;
  let queue = Promise.resolve();

  function sync() {
    if (!plugin) return Promise.resolve(false);
    return (queue = queue.catch(() => {}).then(async () => {
      const batch = await plugin.getBatch();
      const now = new Date();
      const changed = importBatch(root.localStorage, batch, now);
      const lang = root.I18n?.getLang?.() || root.document?.documentElement.lang || '';
      try {
        await plugin.report({ batchId: batch?.id || '', day: dayKey(now),
          today: reportCount(root.localStorage, now), lang });
      } catch (error) {
        // Keep the newly reconciled app counts visible even if the native ack
        // fails. On the next sync the same ID is retried without reimporting.
      }
      return changed;
    }));
  }

  async function openIfRequested(open) {
    if (plugin && (await plugin.takeOpenRequest()).open) open('pages/masbaha.html');
  }

  const api = { dayKey, importBatch, reportCount, recover, sync, openIfRequested };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ZadLauncherTasbih = api;
})(typeof window === 'object' ? window : globalThis);
