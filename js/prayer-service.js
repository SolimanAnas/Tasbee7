/* prayer-service.js — the one place prayer times are computed.
 *
 * Used by index.html (home widget + prayer modal), js/notifications.js
 * (local scheduler), and js/schedule-builder.js (page + SW periodicsync),
 * so the home-screen times and the notification times can never disagree.
 *
 * Classic script, defines global PrayerService. Requires the adhan global
 * (data/adhan.js). Works in the service worker too — pass the method name
 * explicitly there (no localStorage in SW).
 */
(function (global) {
  "use strict";

  // Stored preference; default matches the app's declared default (UAE).
  function methodName() {
    try {
      return localStorage.getItem("calcMethod") || "UAE";
    } catch (e) {
      return "UAE";
    }
  }

  // Asr shadow rule. 'auto' (default) uses Hanafi where it is the official
  // practice — Pakistan, India, Bangladesh, Afghanistan (rough box below) or
  // an Urdu UI — and the standard Shafi'i/Maliki/Hanbali rule elsewhere
  // (incl. Turkey: Diyanet's official times use the standard Asr).
  function inSouthAsia(lat, lng) {
    lat = parseFloat(lat);
    lng = parseFloat(lng);
    return (
      isFinite(lat) &&
      isFinite(lng) &&
      lat >= 6 &&
      lat <= 38.5 &&
      lng >= 61 &&
      lng <= 93
    );
  }
  function asrSetting() {
    try {
      return localStorage.getItem("asrMadhab") || "auto";
    } catch (e) {
      return "auto";
    }
  }
  // Resolved rule: 'hanafi' or 'shafi'. Page context only (reads storage).
  function asrName() {
    const s = asrSetting();
    if (s === "hanafi" || s === "shafi") return s;
    try {
      if ((localStorage.getItem("zad_lang") || "") === "ur") return "hanafi";
      if (
        inSouthAsia(
          localStorage.getItem("prayer_lat"),
          localStorage.getItem("prayer_lng"),
        )
      )
        return "hanafi";
    } catch (e) {
      /* no storage (service worker) */
    }
    return "shafi";
  }

  const keys = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
  function adjustments(raw) {
    if (raw === undefined) {
      try {
        raw = JSON.parse(localStorage.getItem("prayerAdjustments"));
      } catch {
        raw = null;
      }
    }
    const result = {};
    for (const key of keys) {
      const value = raw && raw[key];
      result[key] =
        Number.isInteger(value) && Math.abs(value) <= 30 ? value : 0;
    }
    return result;
  }

  // Umm al-Qura specifies 120 minutes after Maghrib during Ramadan.
  // The Islamic day begins at sunset, so use the *following* civil
  // day's Umm al-Qura month for this calculation day's evening.
  // Use the same Gregorian date fields Adhan uses, independent of the
  // device's UTC offset or DST. This is a calendar estimate, not a
  // moon-sighting announcement; manual adjustments remain available.
  // https://github.com/batoulapps/adhan-js/blob/develop/METHODS.md
  let ummAlQuraMonth;
  function ramadanEvening(day) {
    try {
      if (ummAlQuraMonth === undefined) {
        const formatter = new Intl.DateTimeFormat(
          "en-u-ca-islamic-umalqura-nu-latn",
          { month: "numeric", timeZone: "UTC" },
        );
        ummAlQuraMonth =
          formatter.resolvedOptions().calendar === "islamic-umalqura"
            ? formatter
            : null;
      }
      if (!ummAlQuraMonth) return false;
      const tomorrow = new Date(
        Date.UTC(day.getFullYear(), day.getMonth(), day.getDate() + 1, 12),
      );
      return (
        ummAlQuraMonth.formatToParts(tomorrow).find((p) => p.type === "month")
          ?.value === "9"
      );
    } catch {
      // Older runtimes may not support this calendar. Keep the standard
      // 90-minute base and allow the existing manual Isha adjustment.
      return false;
    }
  }

  // `asr` ('hanafi' | 'shafi') must be passed in the service worker;
  // pages may omit it to use the stored setting.
  function method(name, asr, offsets, day) {
    let m;
    switch (name || methodName()) {
      case "UmmAlQura":
        m = adhan.CalculationMethod.UmmAlQura();
        if (day && ramadanEvening(day)) m.ishaInterval = 120;
        break;
      case "Egypt":
        m = adhan.CalculationMethod.Egyptian();
        break;
      case "Karachi":
        m = adhan.CalculationMethod.Karachi();
        break;
      case "UAE":
        m = adhan.CalculationMethod.Dubai();
        break;
      default:
        m = adhan.CalculationMethod.MuslimWorldLeague();
    }
    m.madhab =
      (asr || asrName()) === "hanafi"
        ? adhan.Madhab.Hanafi
        : adhan.Madhab.Shafi;
    m.adjustments = adjustments(offsets);
    return m;
  }

  // Validate the effective offsets on every computed day. A saved setting can
  // become invalid after a season, location or calculation-method change.
  function times(lat, lng, date, name, offsets, asr) {
    if (typeof adhan === "undefined") return null;
    lat = parseFloat(lat);
    lng = parseFloat(lng);
    if (!isFinite(lat) || !isFinite(lng)) return null;
    const coords = new adhan.Coordinates(lat, lng);
    const day = date || new Date();
    const applied = adjustments(offsets);
    for (let attempt = 0; attempt <= keys.length; attempt++) {
      const result = new adhan.PrayerTimes(
        coords,
        day,
        method(name, asr, applied, day),
      );
      let changed = false;
      for (let i = 1; i < keys.length; i++) {
        const a = keys[i - 1],
          b = keys[i];
        if (
          Number.isFinite(result[a]?.getTime()) &&
          Number.isFinite(result[b]?.getTime()) &&
          result[a] >= result[b]
        ) {
          if (applied[a] || applied[b]) {
            applied[a] = applied[b] = 0;
            changed = true;
          }
        }
      }
      if (!changed) return result;
    }
    return new adhan.PrayerTimes(coords, day, method(name, asr, {}, day));
  }

  // Adjacent dates are necessary when an adjusted Isha or Fajr crosses midnight.
  function next(lat, lng, now, name, offsets, asr) {
    const current = now || new Date();
    let best = null;
    for (let i = -1; i <= 1; i++) {
      const day = new Date(current);
      day.setHours(12, 0, 0, 0);
      day.setDate(day.getDate() + i);
      const pt = times(lat, lng, day, name, offsets, asr);
      for (const key of keys) {
        const date = pt?.[key];
        if (date > current && (!best || date < best.date)) best = { key, date };
      }
    }
    return best;
  }

  global.PrayerService = {
    keys,
    adjustments,
    methodName,
    method,
    times,
    next,
    asrSetting,
    asrName,
  };
})(typeof self !== "undefined" ? self : this);
