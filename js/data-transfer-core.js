(function (root) {
  'use strict';

  // GitHub Pages storage is shared by every app under this origin. Never export
  // unknown keys (including sibling app accounts, tokens, caches and settings).
  const ZAD_KEYS = new Set([
    "ach_metric",
    "ach_period",
    "appTheme",
    "appThemeIndex",
    "appThemeIdx",
    "asrMadhab",
    "audioAutoPlay",
    "audioUI",
    "azkar_last_date",
    "azkar_today",
    "prayerAdjustments",
    "calcMethod",
    "continuousAudio",
    "currentDhikr",
    "customDhikrs",
    "current_location_name",
    "dhikr_log",
    "dhikr_names",
    "favRadios",
    "favReciters",
    "grand_total",
    "hadithHistory",
    "homeGridCompact",
    "homeGridView",
    "khatma_last_date",
    "khatma_today",
    "lastPage",
    "lastPageText",
    "lastPageTime",
    "lastReciter",
    "lastStation",
    "lastSurah",
    "lastTrack",
    "last_lat",
    "last_lng",
    "last_qibla",
    "locationAsked",
    "masbaha_favs",
    "masbaha_last_date",
    "masbaha_today",
    "notificationSettings",
    "prayer_lat",
    "prayer_lng",
    "preferredQuranVersion",
    "qibla_cam",
    "qibla_sens",
    "qibla_units",
    "quranBookmarks",
    "quranColorTheme",
    "quranDualPage",
    "quranFitWidth",
    "quranFontFamily",
    "quranFontSize",
    "quranFullView",
    "quranReciter",
    "quranScrollSpeed",
    "quranTextColor",
    "quranTextRepeat",
    "quranTextSpeed",
    "quranTheme",
    "quranTransUnder",
    "quranTranslation",
    "quranV3Variant",
    "quranPageTurnSound",
    "radioCalm",
    "recentRadios",
    "reminderTime",
    "review_hide_text",
    "soundPref",
    "streakDays",
    "streak_last_date",
    "tafsirSelectedBook",
    "takrarPrefs",
    "takrarSettings",
    "takrarWelcomeSeen",
    "tasmeeFeedback",
    "tasmee_audio_feedback",
    "tasmee_auto_flip",
    "tasmee_hide_text",
    "tasmee_lang",
    "tasmee_last_range",
    "tasmee_show_ayah_end",
    "tasmee_weak_words",
    "tasmee_mic_explained",
    "theme",
    "themeMode",
    "total_azkar",
    "total_khatma_pages",
    "userCity",
    "userCountry",
    "vibratePref",
    "vidHistory",
    "vmGradeOpen",
    "vmMiniMin",
    "vmMiniPos",
    "zadIslandCollapsed",
    "zadIslandPos",
    "zad_lang",
    "zikrAutoFit",
    "zikrFontSize",
    "zikrSwipeNav",
    "quran_tasbeeh_settings",
    "quran_tasbeeh_bookmarks",
    "quran_tasbeeh_recents",
    "qudsi40_state",
    "nawawi40_state",
    "hisn_book_state",
    "duaa_book_state",
    "thabat_v1",
    "sc_settings",
    "vm_settings",
    "nahwkids_progress",
    "nahw_size",
    "nahw_hide",
    "tajweed_settings",
    "tajweed_repeat",
    "tajweed_speed",
    "tajweed_matn",
    "tajweed_hideSharh",
    "playerLayout",
    "bookmarks",
    "favorites",
    "zad:quran:saved-ayahs:v1",
  ]);
  const ZAD_DHIKR = /^(?:counter|target|total)_(?:subhan|subhanallah|hamd|tahleel|takbeer|wahdahu|hawqala|istighfar|subhanwabihamdih|salawat|subhanazeem|ghars|baqiyat|adadkhalqih|radeetu|tawbah|dhannoon|hayyqayyum|custom_\d+)$/;
  const ZAD_DYNAMIC = /^(?:azkar_counts_(?:morning|night|sleeping|salah)|qt_wird_seen_\d{4}-\d{2}-\d{2}|hadith_bookmarks_(?:bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah|riyad_assalihin|bulugh_almaram|mishkat_almasabih|aladab_almufrad|shamail_muhammadiyah|nawawi40|qudsi40)|tajweed_(?:last|reciter_id)_(?:tuhfa|jazariyya))$/;
  const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const DAILY_PREFIXES = ['masbaha', 'azkar', 'khatma'];
  const READING_KEYS = ['lastPage', 'lastSurah', 'lastPageText', 'lastPageTime'];
  const MS_PER_DAY = 86400000;

  function isSafeKey(key) {
    return typeof key === 'string' && !DANGEROUS_KEYS.has(key);
  }

  function hasOwnStr(obj, key) {
    return Boolean(obj) && Object.prototype.hasOwnProperty.call(obj, key) && typeof obj[key] === 'string';
  }

  function setOwn(obj, key, value) {
    if (!isSafeKey(key)) return;
    Object.defineProperty(obj, key, {
      value,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }

  function isPlainObject(val) {
    if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
    const proto = Object.getPrototypeOf(val);
    return proto === Object.prototype || proto === null;
  }

  function exportable(key) {
    return typeof key === 'string' && (ZAD_KEYS.has(key) || ZAD_DHIKR.test(key) || ZAD_DYNAMIC.test(key));
  }

  // Older Zad used a few generic names. Only accept its actual record shape,
  // and never copy arbitrary fields from another app under those names.
  function transferableValue(key, value) {
    if (typeof value !== 'string' || !exportable(key)) return null;
    if (key === 'theme' && !['dark', 'light'].includes(value)) return null;
    if (key !== 'bookmarks' && key !== 'favorites') return value;
    try {
      const rows = JSON.parse(value);
      if (!Array.isArray(rows)) return null;
      if (key === 'bookmarks') {
        const valid = rows.filter(n => Number.isInteger(n) && n >= 1 && n <= 604);
        return valid.length || !rows.length ? JSON.stringify(valid) : null;
      }
      const valid = rows.filter(r => r && typeof r === 'object' &&
        typeof r.reciter === 'string' && typeof r.surah === 'string' &&
        typeof r.url === 'string' && /^https?:\/\//i.test(r.url))
        .map(({ reciter, surah, url }) => ({ reciter, surah, url }));
      return valid.length || !rows.length ? JSON.stringify(valid) : null;
    } catch (_) { return null; }
  }

  function collect(storage) {
    const out = {};
    if (!storage || typeof storage.length !== 'number') return out;
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!exportable(key) || !isSafeKey(key)) continue;
      const val = transferableValue(key, storage.getItem(key));
      if (typeof val === 'string') setOwn(out, key, val);
    }
    return out;
  }

  function parseNonNegSafeInt(raw) {
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const n = Number(trimmed);
    return Number.isSafeInteger(n) && n >= 0 ? n : null;
  }

  function nonNegNumber(val) {
    if (typeof val === 'number') return Number.isFinite(val) && val >= 0 ? val : 0;
    if (typeof val === 'string' && val.trim() !== '') {
      const n = Number(val);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    }
    return 0;
  }

  function parseDateDay(raw) {
    if (typeof raw !== 'string' || !raw.trim()) return null;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return null;
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function parseTimestamp(raw) {
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
      const n = Number(trimmed);
      return Number.isFinite(n) ? n : null;
    }
    const ms = Date.parse(trimmed);
    return Number.isFinite(ms) ? ms : null;
  }

  function sanitizeValue(val) {
    if (Array.isArray(val)) return val.map(sanitizeValue);
    if (isPlainObject(val)) {
      const out = {};
      for (const [k, v] of Object.entries(val)) {
        if (!isSafeKey(k)) continue;
        setOwn(out, k, sanitizeValue(v));
      }
      return out;
    }
    return val;
  }

  function stableStringify(val) {
    if (Array.isArray(val)) {
      return '[' + val.map(stableStringify).join(',') + ']';
    }
    if (val && typeof val === 'object') {
      const keys = Object.keys(val).filter(isSafeKey).sort();
      return '{' + keys.map(k => JSON.stringify(k) + ':' + stableStringify(val[k])).join(',') + '}';
    }
    return JSON.stringify(val);
  }

  function itemIdentity(item) {
    if (item && typeof item === 'object' && !Array.isArray(item) &&
        Object.prototype.hasOwnProperty.call(item, 'id') &&
        item.id !== undefined && item.id !== null) {
      return 'id:' + JSON.stringify(item.id);
    }
    return 'json:' + stableStringify(item);
  }

  function mergeArrays(curArr, oldArr) {
    const out = [];
    const seen = new Set();
    for (const item of oldArr) {
      const clean = sanitizeValue(item);
      seen.add(itemIdentity(clean));
      out.push(clean);
    }
    for (const item of curArr) {
      const clean = sanitizeValue(item);
      const id = itemIdentity(clean);
      if (!seen.has(id)) {
        seen.add(id);
        out.push(clean);
      }
    }
    return out;
  }

  function mergePlainObjects(curObj, oldObj) {
    const out = sanitizeValue(curObj);
    for (const [k, oldVal] of Object.entries(oldObj)) {
      if (!isSafeKey(k)) continue;
      const curVal = Object.prototype.hasOwnProperty.call(out, k) ? out[k] : undefined;
      if (Array.isArray(curVal) && Array.isArray(oldVal)) {
        setOwn(out, k, mergeArrays(curVal, oldVal));
      } else if (isPlainObject(curVal) && isPlainObject(oldVal)) {
        setOwn(out, k, mergePlainObjects(curVal, oldVal));
      } else {
        setOwn(out, k, sanitizeValue(oldVal));
      }
    }
    return out;
  }

  function mergeDhikrLog(curStr, oldStr) {
    let curLog;
    let oldLog;
    try {
      curLog = JSON.parse(curStr);
      oldLog = JSON.parse(oldStr);
    } catch (_) {
      return oldStr;
    }
    if (!isPlainObject(curLog) || !isPlainObject(oldLog)) return oldStr;

    const out = sanitizeValue(curLog);
    for (const [day, oldEntry] of Object.entries(oldLog)) {
      if (!isSafeKey(day)) continue;
      const curEntry = Object.prototype.hasOwnProperty.call(out, day) ? out[day] : undefined;
      if (!isPlainObject(curEntry) || !isPlainObject(oldEntry)) {
        setOwn(out, day, sanitizeValue(oldEntry));
        continue;
      }
      const mergedEntry = sanitizeValue(curEntry);
      for (const field of ['m', 'a', 'q']) {
        if (Object.prototype.hasOwnProperty.call(oldEntry, field)) {
          const sum = nonNegNumber(mergedEntry[field]) + nonNegNumber(oldEntry[field]);
          setOwn(mergedEntry, field, sum);
        }
      }
      if (isPlainObject(oldEntry.d)) {
        const mergedD = isPlainObject(mergedEntry.d) ? sanitizeValue(mergedEntry.d) : {};
        for (const [id, val] of Object.entries(oldEntry.d)) {
          if (!isSafeKey(id)) continue;
          const sum = nonNegNumber(mergedD[id]) + nonNegNumber(val);
          setOwn(mergedD, id, sum);
        }
        setOwn(mergedEntry, 'd', mergedD);
      } else if (Object.prototype.hasOwnProperty.call(oldEntry, 'd') && !Object.prototype.hasOwnProperty.call(mergedEntry, 'd')) {
        setOwn(mergedEntry, 'd', sanitizeValue(oldEntry.d));
      }
      setOwn(out, day, mergedEntry);
    }
    return JSON.stringify(out);
  }

  function writeIfDiff(out, current, key, value) {
    if (!isSafeKey(key) || typeof value !== 'string') return;
    if (!hasOwnStr(current, key) || current[key] !== value) {
      setOwn(out, key, value);
    }
  }

  function mergeDailyPair(out, current, old, prefix) {
    const countKey = prefix + '_today';
    const dateKey = prefix + '_last_date';
    const hasOld = hasOwnStr(old, countKey) || hasOwnStr(old, dateKey);
    if (!hasOld) return;

    const hasCur = hasOwnStr(current, countKey) || hasOwnStr(current, dateKey);
    if (!hasCur) {
      if (hasOwnStr(old, countKey)) writeIfDiff(out, current, countKey, old[countKey]);
      if (hasOwnStr(old, dateKey)) writeIfDiff(out, current, dateKey, old[dateKey]);
      return;
    }

    const curDay = parseDateDay(current[dateKey]);
    const oldDay = parseDateDay(old[dateKey]);

    if (curDay !== null && oldDay !== null) {
      if (curDay === oldDay) {
        const sum = nonNegNumber(current[countKey]) + nonNegNumber(old[countKey]);
        writeIfDiff(out, current, countKey, String(sum));
      } else if (oldDay > curDay) {
        if (hasOwnStr(old, countKey)) writeIfDiff(out, current, countKey, old[countKey]);
        if (hasOwnStr(old, dateKey)) writeIfDiff(out, current, dateKey, old[dateKey]);
      }
      return;
    }

    if (oldDay !== null && curDay === null) {
      if (hasOwnStr(old, countKey)) writeIfDiff(out, current, countKey, old[countKey]);
      if (hasOwnStr(old, dateKey)) writeIfDiff(out, current, dateKey, old[dateKey]);
      return;
    }

    if (curDay === null && oldDay === null) {
      const sum = nonNegNumber(current[countKey]) + nonNegNumber(old[countKey]);
      writeIfDiff(out, current, countKey, String(sum));
    }
  }

  function mergeStreak(out, current, old) {
    const countKey = 'streakDays';
    const dateKey = 'streak_last_date';
    const hasOld = hasOwnStr(old, countKey) || hasOwnStr(old, dateKey);
    if (!hasOld) return;

    const hasCur = hasOwnStr(current, countKey) || hasOwnStr(current, dateKey);
    if (!hasCur) {
      if (hasOwnStr(old, countKey)) writeIfDiff(out, current, countKey, old[countKey]);
      if (hasOwnStr(old, dateKey)) writeIfDiff(out, current, dateKey, old[dateKey]);
      return;
    }

    const curDay = parseDateDay(current[dateKey]);
    const oldDay = parseDateDay(old[dateKey]);
    const curStreak = parseNonNegSafeInt(current[countKey]) ?? 0;
    const oldStreak = parseNonNegSafeInt(old[countKey]) ?? 0;

    if (oldDay !== null && curDay === null) {
      if (hasOwnStr(old, countKey)) writeIfDiff(out, current, countKey, old[countKey]);
      if (hasOwnStr(old, dateKey)) writeIfDiff(out, current, dateKey, old[dateKey]);
      return;
    }
    if (curDay !== null && oldDay === null) return;
    if (curDay === null && oldDay === null) {
      if (oldStreak > curStreak && hasOwnStr(old, countKey)) {
        writeIfDiff(out, current, countKey, old[countKey]);
      }
      return;
    }

    const gap = Math.round((curDay - oldDay) / MS_PER_DAY);
    if (gap <= 0) {
      if (gap < 0) {
        if (hasOwnStr(old, countKey)) writeIfDiff(out, current, countKey, old[countKey]);
        if (hasOwnStr(old, dateKey)) writeIfDiff(out, current, dateKey, old[dateKey]);
      } else if (oldStreak > curStreak) {
        writeIfDiff(out, current, countKey, String(oldStreak));
      }
      return;
    }

    if (gap <= curStreak) {
      writeIfDiff(out, current, countKey, String(oldStreak + gap));
    }
  }

  function mergeReadingPosition(out, current, old) {
    const hasOld = READING_KEYS.some(k => hasOwnStr(old, k));
    if (!hasOld) return;

    const hasCur = READING_KEYS.some(k => hasOwnStr(current, k));
    if (!hasCur) {
      for (const k of READING_KEYS) {
        if (hasOwnStr(old, k)) writeIfDiff(out, current, k, old[k]);
      }
      return;
    }

    const curTime = parseTimestamp(current.lastPageTime);
    const oldTime = parseTimestamp(old.lastPageTime);
    const curIsNewer = curTime !== null && (oldTime === null || curTime > oldTime);
    if (curIsNewer) return;

    for (const k of READING_KEYS) {
      if (hasOwnStr(old, k)) writeIfDiff(out, current, k, old[k]);
    }
  }

  function isCounterKey(key) {
    return key === 'grand_total' || key.startsWith('total_') || key.startsWith('counter_');
  }

  function mergeSingleKey(curVal, oldVal, key) {
    if (isCounterKey(key)) {
      const a = parseNonNegSafeInt(curVal);
      const b = parseNonNegSafeInt(oldVal);
      if (a !== null && b !== null) {
        return String(Math.min(Number.MAX_SAFE_INTEGER, a + b));
      }
      return oldVal;
    }

    if (key === 'dhikr_log') {
      return mergeDhikrLog(curVal, oldVal);
    }

    try {
      const curParsed = JSON.parse(curVal);
      const oldParsed = JSON.parse(oldVal);
      if (Array.isArray(curParsed) && Array.isArray(oldParsed)) {
        return JSON.stringify(mergeArrays(curParsed, oldParsed));
      }
      if (isPlainObject(curParsed) && isPlainObject(oldParsed)) {
        return JSON.stringify(mergePlainObjects(curParsed, oldParsed));
      }
    } catch (_) {
      // Not valid JSON on both sides; fall through to scalar rule.
    }

    return oldVal;
  }

  function merge(current, old) {
    const cur = isPlainObject(current) ? current : {};
    const prev = isPlainObject(old) ? old : {};
    const out = {};
    const handled = new Set();

    for (const prefix of DAILY_PREFIXES) {
      handled.add(prefix + '_today');
      handled.add(prefix + '_last_date');
      mergeDailyPair(out, cur, prev, prefix);
    }

    handled.add('streakDays');
    handled.add('streak_last_date');
    mergeStreak(out, cur, prev);

    for (const k of READING_KEYS) handled.add(k);
    mergeReadingPosition(out, cur, prev);

    for (const key of Object.keys(prev)) {
      if (handled.has(key) || !exportable(key) || !isSafeKey(key)) continue;
      const oldVal = transferableValue(key, prev[key]);
      if (oldVal === null) continue;

      if (!hasOwnStr(cur, key)) {
        writeIfDiff(out, cur, key, oldVal);
        continue;
      }

      const merged = mergeSingleKey(cur[key], oldVal, key);
      writeIfDiff(out, cur, key, merged);
    }

    return out;
  }

  const TRANSFER_JOURNAL = 'zad_transfer_journal';
  function applyLocalStorage(storage, data) {
    const id = data.id;
    if (typeof id !== 'string' || !/^[0-9a-f]{32}$/.test(id)) throw new Error('Invalid transfer ID');
    if (storage.getItem('zad_transfer_id') === id) {
      storage.removeItem(TRANSFER_JOURNAL);
      return;
    }
    const raw = storage.getItem(TRANSFER_JOURNAL);
    let journal = raw && JSON.parse(raw);
    if (journal && journal.id !== id) throw new Error('A previous transfer is unfinished');
    if (!journal) {
      const writes = merge(collect(storage), data.ls || {});
      journal = { id, writes, before: Object.keys(writes).map(key => [key, storage.getItem(key)]) };
      // If there is no room for the journal, fail before changing user data.
      storage.setItem(TRANSFER_JOURNAL, JSON.stringify(journal));
    }
    // Replays absolute target values, never sums a partially-applied copy again.
    try {
      for (const [key, value] of Object.entries(journal.writes)) {
        if (exportable(key) && typeof value === 'string') storage.setItem(key, value);
      }
      storage.setItem('zad_transfer_id', id);
    } catch (error) {
      // An ordinary storage failure can be rolled back. If rollback itself fails,
      // retain the journal and the pending payload for a later resume.
      for (const [key, value] of journal.before) {
        if (!exportable(key)) continue;
        value === null ? storage.removeItem(key) : storage.setItem(key, value);
      }
      storage.removeItem(TRANSFER_JOURNAL);
      throw error;
    }
    storage.removeItem(TRANSFER_JOURNAL);
  }

  function stripId(row) {
    const out = {};
    if (!row || typeof row !== 'object') return out;
    for (const [k, v] of Object.entries(row)) {
      if (k === 'id' || !isSafeKey(k)) continue;
      setOwn(out, k, v);
    }
    return out;
  }

  function mergeRows(currentRows, oldRows) {
    const cur = Array.isArray(currentRows) ? currentRows : [];
    const prev = Array.isArray(oldRows) ? oldRows : [];
    const existing = new Set();
    for (const row of cur) {
      existing.add(stableStringify(stripId(row)));
    }
    const out = [];
    for (const row of prev) {
      const stripped = stripId(row);
      const identity = stableStringify(stripped);
      if (!existing.has(identity)) {
        existing.add(identity);
        out.push(stripped);
      }
    }
    return out;
  }

  async function readStreamBytes(readable) {
    const reader = readable.getReader();
    const chunks = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      total += value.byteLength;
    }
    const out = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return out;
  }

  async function runStream(StreamCtor, format, bytes) {
    const stream = new StreamCtor(format);
    const writer = stream.writable.getWriter();
    const [, result] = await Promise.all([
      (async () => {
        await writer.write(bytes);
        await writer.close();
      })(),
      readStreamBytes(stream.readable),
    ]);
    return result;
  }

  function bytesToBase64Url(bytes) {
    let b64;
    if (typeof btoa === 'function') {
      let bin = '';
      const CHUNK = 0x8000;
      for (let i = 0; i < bytes.length; i += CHUNK) {
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
      }
      b64 = btoa(bin);
    } else {
      b64 = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
    }
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(str) {
    if (typeof str !== 'string' || !/^[A-Za-z0-9_-]*$/.test(str)) {
      throw new Error('Invalid base64url payload');
    }
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64.length % 4;
    if (pad === 1) throw new Error('Invalid base64url length');
    if (pad) b64 += '='.repeat(4 - pad);
    if (typeof atob === 'function') {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes;
    }
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }

  async function pack(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    if (typeof CompressionStream === 'function') {
      const compressed = await runStream(CompressionStream, 'gzip', bytes);
      return 'g.' + bytesToBase64Url(compressed);
    }
    return 'j.' + bytesToBase64Url(bytes);
  }

  async function unpack(str) {
    if (typeof str !== 'string') throw new Error('Packed payload must be a string');
    let bytes;
    if (str.startsWith('g.')) {
      if (typeof DecompressionStream !== 'function') {
        throw new Error('DecompressionStream unavailable');
      }
      bytes = await runStream(DecompressionStream, 'gzip', base64UrlToBytes(str.slice(2)));
    } else if (str.startsWith('j.')) {
      bytes = base64UrlToBytes(str.slice(2));
    } else {
      throw new Error('Unknown packed payload format');
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || parsed.v !== 1) {
      throw new Error('Invalid payload version');
    }
    return parsed;
  }

  async function packWithin(obj, max) {
    const copy = {
      ...obj,
      ls: obj && isPlainObject(obj.ls) ? { ...obj.ls } : {},
      db: obj && isPlainObject(obj.db) ? { ...obj.db } : {},
    };
    const dropped = [];
    let data = await pack(copy);
    if (data.length <= max) return { data, dropped };

    if (Object.prototype.hasOwnProperty.call(copy.db, 'mistakes') && copy.db.mistakes !== undefined) {
      delete copy.db.mistakes;
      dropped.push('mistakes');
      data = await pack(copy);
      if (data.length <= max) return { data, dropped };
    }

    while (data.length > max) {
      let largestKey = null;
      let largestLen = -1;
      for (const key of Object.keys(copy.ls)) {
        const len = String(copy.ls[key]).length;
        if (len > largestLen) {
          largestLen = len;
          largestKey = key;
        }
      }
      if (largestKey === null) break;
      delete copy.ls[largestKey];
      dropped.push(largestKey);
      data = await pack(copy);
    }

    return { data, dropped };
  }

  const api = { exportable, collect, merge, mergeRows, pack, unpack, packWithin, applyLocalStorage };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ZadTransferCore = api;
})(typeof window === 'object' ? window : globalThis);
