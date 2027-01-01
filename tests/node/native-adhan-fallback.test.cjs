const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
async function sync(customAvailable) {
  const pending = [],
    channels = [];
  let failures = 0;
  const LN = {
    checkPermissions: async () => ({ display: "granted" }),
    createChannel: async (c) => {
      channels.push(c.id);
    },
    deleteChannel: async () => {},
    checkExactNotificationSetting: async () => ({ exact_alarm: "granted" }),
    getPending: async () => ({ notifications: [] }),
    schedule: async (p) => pending.push(...p.notifications),
    addListener: () => {},
  };
  const tracks = [
    { id: "local_a", local: true, ar: "A" },
    { id: "local_b", local: true, ar: "B" },
  ];
  const context = {
    console: { warn: () => {} },
    URL,
    Date,
    document: {
      currentScript: { src: "https://test.example/js/native-notifications.js" },
    },
    location: { href: "https://test.example/", origin: "https://test.example" },
    Capacitor: {
      isNativePlatform: () => true,
      getPlatform: () => "android",
      isPluginAvailable: (name) => customAvailable && name === "ZadAdhanFiles",
      Plugins: { LocalNotifications: LN },
    },
    ZadAdhans: {
      clean: (choices) => choices,
      prayers: ["fajr", "isha"],
      resolve: (choices, key) => tracks.find((x) => x.id === choices[key]),
    },
    ZadImports: {
      channel: async () => {
        failures++;
        throw Error("missing recording");
      },
    },
  };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(
    fs.readFileSync(
      path.join(__dirname, "../../js/native-notifications.js"),
      "utf8",
    ),
    context,
  );
  const result = await context.NativeNotifications.sync(
    [
      { tag: "prayer-fajr", title: "Fajr", ts: Date.now() + 60000 },
      { tag: "prayer-isha", title: "Isha", ts: Date.now() + 120000 },
    ],
    {
      adhan: true,
      duaVoice: "off",
      adhanVoices: { fajr: "local_a", isha: "local_b" },
    },
  );
  assert.equal(result.ok, true);
  assert.equal(failures, customAvailable ? 2 : 0);
  assert.equal(pending.length, 2);
  assert.ok(
    pending.every((n) => n.channelId === "adhan_v2" && n.sound === "azan.mp3"),
  );
  assert.ok(channels.includes("adhan_v2"));
}
(async () => {
  await sync(true);
  await sync(false);
  console.log(
    "Two failed imports and old Android wrapper fallback both preserve original alarms.",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
