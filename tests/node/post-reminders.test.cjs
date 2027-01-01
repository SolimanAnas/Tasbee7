const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
process.env.TZ = "Asia/Dubai";
const midnight = new Date(2026, 0, 2, 0, 1).getTime();
class Clock extends Date {
  constructor(...args) {
    super(...(args.length ? args : [midnight]));
  }
  static now() {
    return midnight;
  }
}
const sandbox = vm.createContext({ Date: Clock });
for (const file of [
  "data/adhan.js",
  "js/prayer-service.js",
  "js/schedule-builder.js",
]) {
  vm.runInContext(
    fs.readFileSync(path.join(__dirname, "../..", file), "utf8"),
    sandbox,
  );
}
const ctx = {
  lat: 25.2,
  lng: 55.27,
  calcMethod: "UAE",
  asrMadhab: "shafi",
  quietHoursStart: 23,
  quietHoursEnd: 5,
  prayerAdjustments: { dhuhr: 7 },
};
function schedule(settings) {
  return sandbox.buildNotificationSchedule(
    {
      ...ctx,
      settings: {
        enabled: true,
        prayerTimes: true,
        ...settings,
      },
    },
    1,
  );
}
const posts = (settings) =>
  schedule(settings).filter((e) => e.tag.startsWith("post-"));
assert.equal(posts({}).length, 0);
const postMinutes = { fajr: 0, dhuhr: 17, asr: 61, maghrib: "1", isha: -3 };
const [only] = posts({ postMinutes });
assert.equal(posts({ postMinutes }).length, 1);
assert.equal(only.tag, "post-dhuhr");
assert.equal(
  only.ts - schedule({}).find((e) => e.tag === "prayer-dhuhr").ts,
  17 * 60000,
);
assert.equal(posts({ postMinutes, enabled: false }).length, 0);
assert.equal(posts({ postMinutes, prayerTimes: false }).length, 0);
// A late Isha can produce tomorrow's first reminder. Quiet hours apply at delivery.
sandbox.adhan.PrayerTimes = class {
  constructor(coords, day) {
    this.isha = new Clock(day);
    this.isha.setHours(23, 53);
  }
};
const late = { postMinutes: { isha: 10 } };
assert.equal(posts(late)[0].ts, midnight + 2 * 60000);
assert.equal(posts({ ...late, quietHours: true }).length, 0);
console.log(
  "Post-Adhan reminder settings, delays, quiet hours and midnight rollover passed.",
);
