/* global module */
// Assabile IDs are stable across languages and double as Android resource suffixes.
(function (root) {
  "use strict";
  const mosques = {
    a121: "adhan_makkah",
    a123: "adhan_makkah",
    a128: "adhan_makkah",
    a129: "adhan_madinah",
    a150: "adhan_aqsa",
  };
  const tracks = [
    ["qetami", "ناصر القطامي", "Nasser Al-Qatami", "2:13"],
    ["a121", "علي بن أحمد ملا", "Ali bin Ahmed Mulla", "3:24"],
    ["a123", "علي بن أحمد ملا", "Ali bin Ahmed Mulla", "3:22"],
    ["a138", "عبد الباسط عبد الصمد", "Abdul Basit Abdus Samad", "3:20"],
    ["a141", "مصطفى إسماعيل", "Mustafa Ismail", "3:04"],
    ["a133", "مشاري بن راشد العفاسي", "Mishary Rashid Alafasy", "4:48", true],
    ["a128", "فاروق عبد الرحمن حضراوي", "Farooq Abdul Rahman Hadrawi", "4:39"],
    ["a129", "عصام بخاري", "Issam Bukhari", "4:41"],
    ["a150", "نور الدين حمزة المغربي", "Noureddine Hamza Al-Maghribi", "3:05"],
    ["a142", "محمود خليل الحصري", "Mahmoud Khalil Al-Hussary", "2:07"],
    ["a149", "محمد رفعت", "Muhammad Rifaat", "3:23"],
  ].map(([id, ar, en, duration, fajrOnly]) => ({
    id,
    ar,
    en,
    duration,
    fajrOnly,
    mosqueKey: mosques[id],
    src: "assets/adhan/" + id + ".mp3",
  }));
  const prayers = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

  function find(id, key) {
    return tracks.find(
      (track) => track.id === id && (!track.fajrOnly || key === "fajr"),
    );
  }
  function clean(input) {
    const result = { all: find(input?.all, "all")?.id || "original" };
    for (const key of prayers) {
      const value = input?.[key];
      if (value === "original" || find(value, key)) result[key] = value;
    }
    return result;
  }
  function resolve(input, key) {
    const valid = clean(input);
    return find(valid[key] || valid.all, key);
  }
  const api = { tracks, prayers, clean, resolve };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ZadAdhans = api;
})(globalThis);
