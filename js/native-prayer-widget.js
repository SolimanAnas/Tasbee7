/* Android launcher only; the web app does not publish or request widget state. */
(function (root) {
  "use strict";

  const keys = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];

  function localDay(date) {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
  }

  function snapshot(options) {
    const {
      now,
      lat,
      lng,
      timezone,
      lang,
      city,
      labels,
      upcoming,
      remaining,
      setup,
      stale,
      calculate,
      formatTime,
      formatHijri,
    } = options;
    const days = [];
    let previous = null;
    if (
      Number.isFinite(lat) &&
      Math.abs(lat) <= 90 &&
      Number.isFinite(lng) &&
      Math.abs(lng) <= 180
    ) {
      for (let i = -1; i < 14; i++) {
        const day = new Date(now);
        day.setHours(12, 0, 0, 0);
        day.setDate(day.getDate() + i);
        const result = calculate(lat, lng, day);
        if (!result) {
          if (i < 0) continue;
          break;
        }
        const epochs = keys.map((key) => result[key]?.getTime());
        if (
          !epochs.every(Number.isFinite) ||
          !epochs.every((value, k) => k === 0 || value > epochs[k - 1])
        ) {
          if (i < 0) continue;
          break;
        }
        const entry = {
          day: localDay(day),
          hijri: formatHijri(day),
          epochs,
          times: keys.map((key) => formatTime(result[key])),
        };
        if (i < 0) previous = entry;
        else days.push(entry);
      }
    }
    return {
      zone: timezone,
      rtl: ["ar", "ckb", "ur", "fa"].includes(lang),
      city: days.length ? String(city || "").slice(0, 100) : "",
      labels,
      upcoming,
      remaining, // captions for the live countdown; app builds before 1.2.3 show upcoming
      setup: days.length ? stale : setup,
      previous,
      days,
    };
  }

  const android = root.Capacitor?.getPlatform?.() === "android";
  const plugin = android ? root.Capacitor.Plugins?.ZadPrayerWidget : null;
  let lastSent;
  let publishChain = Promise.resolve();

  function publish(options) {
    if (!plugin) return Promise.resolve();
    return (publishChain = publishChain
      .catch(() => {})
      .then(async () => {
        const schedule = snapshot(options);
        const encoded = JSON.stringify(schedule);
        if (encoded === lastSent) return;
        await plugin.update({ schedule });
        lastSent = encoded;
      }));
  }

  async function openIfRequested(openPrayer) {
    if (plugin && (await plugin.takeOpenRequest()).open) openPrayer();
  }

  const api = { keys, snapshot, publish, openIfRequested, available: !!plugin };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ZadLauncherPrayer = api;
})(typeof window === "object" ? window : globalThis);
