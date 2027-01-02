const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
process.env.TZ = "Europe/Oslo";
let now = Date.parse("2027-04-06T23:59:15+02:00");
class Clock extends Date {
  constructor(...args) {
    super(...(args.length ? args : [now]));
  }
  static now() {
    return now;
  }
}
const values = {
  prayer_lat: "59.9139",
  prayer_lng: "10.7522",
  calcMethod: "UAE",
};
const sandbox = {
  Date: Clock,
  console,
  URL,
  localStorage: {
    getItem: (k) => values[k] ?? null,
    setItem: (k, v) => {
      values[k] = String(v);
    },
  },
  document: {
    readyState: "loading",
    currentScript: { src: "https://test.example/js/notifications.js" },
    addEventListener() {},
  },
  location: { href: "https://test.example/", pathname: "/" },
};
sandbox.window = sandbox;
sandbox.self = sandbox;
vm.createContext(sandbox);
for (const file of [
  "data/adhan.js",
  "js/prayer-service.js",
  "js/schedule-builder.js",
  "js/notifications.js",
]) {
  vm.runInContext(
    fs.readFileSync(path.join(__dirname, "../..", file), "utf8"),
    sandbox,
  );
}
const n = vm.runInContext("NotificationSystem", sandbox);
const alerts = [];
const sounds = [];
Object.assign(n.settings, {
  enabled: true,
  prayerTimes: true,
  preReminders: false,
  quietHours: false,
  adhan: false,
  postMinutes: { isha: 56 },
  azkarMorning: false,
  azkarEvening: false,
  fridayKahf: false,
  streakReminders: false,
  pushEnabled: false,
});
n.state = { triggers: {}, subscribed: false };
n.saveState = () => {};
n.uploadSchedule = async () => {};
n.showNotification = (_, opts) => alerts.push(opts.tag);
n.playAdhan = (key) => sounds.push(key);
(async () => {
  // The Umm al-Qura calendar's projected Ramadan 1448 begins Feb 8.
  // Its first Isha is the preceding evening; the last fasting day's
  // evening is already Shawwal. Test the calculated day, not "now".
  const ps = sandbox.PrayerService;
  const lat = 21.4225;
  const lng = 39.8262;
  function prayerOn(y, m, d, method = "UmmAlQura", offsets = {}) {
    return ps.times(
      lat,
      lng,
      new Date(y, m - 1, d, 12),
      method,
      offsets,
      "shafi",
    );
  }
  function interval(pt) {
    return (pt.isha - pt.maghrib) / 60000;
  }
  const originalNow = now;
  for (const zone of [
    "Asia/Riyadh",
    "Pacific/Honolulu",
    "Pacific/Kiritimati",
  ]) {
    process.env.TZ = zone;
    assert.equal(interval(prayerOn(2027, 2, 6)), 90);
    assert.equal(interval(prayerOn(2027, 2, 7)), 120);
    assert.equal(interval(prayerOn(2027, 2, 8)), 120);
    assert.equal(interval(prayerOn(2027, 3, 7)), 120);
    assert.equal(interval(prayerOn(2027, 3, 8)), 90);
    assert.equal(interval(prayerOn(2027, 3, 9)), 90);
    const adjusted = prayerOn(2027, 2, 8, "UmmAlQura", { isha: 5 });
    assert.equal(interval(adjusted), 125, "manual offsets apply only once");
    assert.equal(
      interval(prayerOn(2027, 2, 8, "UmmAlQura", { isha: -30 })),
      90,
    );
    for (const method of ["UAE", "MWL", "Egypt", "Karachi"]) {
      const day = new Date(2027, 1, 8, 12);
      const expected = new sandbox.adhan.PrayerTimes(
        new sandbox.adhan.Coordinates(lat, lng),
        day,
        ps.method(method, "shafi", {}),
      );
      const actual = prayerOn(2027, 2, 8, method);
      for (const key of ps.keys) {
        assert.equal(actual[key].getTime(), expected[key].getTime(), method);
      }
    }
  }
  // A browser that ignores the requested calendar must not apply a
  // Gregorian September rule. The manual adjustment remains available.
  const unsupported = {
    adhan: sandbox.adhan,
    Intl: {
      DateTimeFormat: function () {
        return new Intl.DateTimeFormat("en-US", { month: "numeric" });
      },
    },
  };
  unsupported.self = unsupported;
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "../../js/prayer-service.js"), "utf8"),
    unsupported,
  );
  const unsupportedDay = new Date(2027, 1, 8, 12);
  assert.equal(
    interval(
      unsupported.PrayerService.times(
        lat,
        lng,
        unsupportedDay,
        "UmmAlQura",
        {},
        "shafi",
      ),
    ),
    90,
  );
  assert.equal(
    interval(
      unsupported.PrayerService.times(
        lat,
        lng,
        unsupportedDay,
        "UmmAlQura",
        { isha: 30 },
        "shafi",
      ),
    ),
    120,
  );
  process.env.TZ = "Asia/Riyadh";
  now = Date.parse("2027-02-06T12:00:00+03:00");
  const eventDay = prayerOn(2027, 2, 7);
  const example = prayerOn(2027, 2, 8);
  assert.equal(
    example.maghrib.getTime(),
    Date.parse("2027-02-08T18:15:00+03:00"),
  );
  assert.equal(example.isha.getTime(), Date.parse("2027-02-08T20:15:00+03:00"));
  const events = sandbox.buildNotificationSchedule(
    {
      lat,
      lng,
      calcMethod: "UmmAlQura",
      asrMadhab: "shafi",
      settings: {
        enabled: true,
        prayerTimes: true,
        preReminders: true,
        postMinutes: { isha: 10 },
      },
      preReminderMinutes: 5,
    },
    3,
  );
  for (const [tag, delay] of [
    ["pre-isha", -5],
    ["prayer-isha", 0],
    ["post-isha", 10],
  ]) {
    assert.ok(
      events.some(
        (e) =>
          e.tag === tag && e.ts === eventDay.isha.getTime() + delay * 60000,
      ),
    );
  }
  const nextRamadan = ps.next(
    lat,
    lng,
    new Date(eventDay.maghrib.getTime() + 60000),
    "UmmAlQura",
    {},
    "shafi",
  );
  assert.equal(nextRamadan.key, "isha");
  assert.equal(nextRamadan.date.getTime(), eventDay.isha.getTime());
  const widgetRamadan = require("../../js/native-prayer-widget.js").snapshot({
    now: new Clock(),
    lat,
    lng,
    timezone: "Asia/Riyadh",
    lang: "ar",
    labels: ps.keys,
    upcoming: ps.keys,
    calculate: (a, b, d) => ps.times(a, b, d, "UmmAlQura", {}, "shafi"),
    formatTime: (date) => date.toTimeString().slice(0, 5),
    formatHijri: () => "",
  });
  assert.equal(widgetRamadan.days[1].epochs[5], eventDay.isha.getTime());
  process.env.TZ = "Europe/Oslo";
  now = originalNow;

  await n.refreshPrayerTimes();
  n._timesDate = new Clock().toDateString();
  await n.checkAndNotify();
  now = Date.parse("2027-04-07T00:00:15+02:00");
  await n.checkAndNotify();
  assert.deepEqual(
    alerts,
    ["post-isha"],
    "same post occurrence cannot re-fire at midnight",
  );

  values.prayerAdjustments = JSON.stringify({ isha: 30 });
  n.settings.postMinutes = {};
  n.settings.adhan = true;
  n.settings.preReminders = true;
  n.settings.preReminderMinutes = 4;
  n.state.triggers = {};
  alerts.length = sounds.length = 0;
  now = Date.parse("2027-04-12T23:59:30+02:00");
  await n.checkAndNotify();
  now = Date.parse("2027-04-13T00:00:15+02:00");
  await n.checkAndNotify();
  assert.deepEqual(
    alerts,
    ["pre-isha"],
    "pre-reminder for tomorrow wall time uses the prayer occurrence",
  );
  now = Date.parse("2027-04-13T00:04:15+02:00");
  await n.checkAndNotify();
  now = Date.parse("2027-04-13T00:10:15+02:00");
  await n.checkAndNotify();
  assert.deepEqual(alerts, ["pre-isha", "prayer-isha"]);
  assert.deepEqual(
    sounds,
    ["isha"],
    "the next calculation day Isha must never sound a day early",
  );
  const next = sandbox.PrayerService.next(
    59.9139,
    10.7522,
    new Date("2027-04-13T00:00:00+02:00"),
    "UAE",
    { isha: 30 },
  );
  assert.equal(next.key, "isha");
  assert.equal(next.date.getTime(), Date.parse("2027-04-13T00:04:00+02:00"));

  const { snapshot } = require("../../js/native-prayer-widget.js");
  const widget = snapshot({
    now: new Date("2027-04-13T00:00:00+02:00"),
    lat: 59.9139,
    lng: 10.7522,
    timezone: "Europe/Oslo",
    lang: "en",
    labels: sandbox.PrayerService.keys,
    upcoming: sandbox.PrayerService.keys,
    calculate: (a, b, d) =>
      sandbox.PrayerService.times(a, b, d, "UAE", { isha: 30 }),
    formatTime: (d) => d.toTimeString().slice(0, 5),
    formatHijri: () => "",
  });
  assert.equal(widget.days.length, 14);
  assert.equal(widget.previous.day, "2027-04-12");
  assert.equal(widget.previous.epochs[5], next.date.getTime());
  const late = sandbox.PrayerService.times(
    69.65,
    18.95,
    new Date(2027, 4, 15, 12),
    "UAE",
    { fajr: 30, sunrise: -30 },
  );
  assert.ok(
    late.fajr < late.sunrise,
    "seasonal changes cannot reverse Fajr and sunrise",
  );
  console.log(
    "Absolute prayer occurrences, adjacent-day countdown and seasonal offsets passed.",
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
