// One guarded native pre-wrap command. Existing app package/signing/version
// remain untouched. Validate every step before applying any changes.
const steps = [
  [
    "release resources & permissions",
    require("./sync-android-release.cjs").sync,
  ],
  ["existing dhikr widgets", require("./sync-dhikr-widgets.cjs").sync],
  ["vertical prayer widget", require("./sync-prayer-widget.cjs").sync],
  ["audio & radio widgets", require("./sync-player-widgets.cjs").sync],
  ["native media session", require("./sync-media-session.cjs").sync],
  ["one-time data transfer", require("./sync-data-transfer.cjs").sync],
  ["approximate location", require("./sync-location.cjs").sync],
  ["persistent Mushaf audio", require("./sync-mushaf-storage.cjs").sync],
  ["private Adhan imports", require("./sync-adhan-imports.cjs").sync],
];
const fs = require("node:fs"),
  path = require("node:path");
const { locate } = require("./android-wrapper.cjs");
const [, , wrapper, flag] = process.argv;
if (!wrapper || wrapper.startsWith("-") || (flag && flag !== "--check"))
  throw new Error(
    "Usage: node scripts/sync-prewrap.cjs WRAPPER_ROOT [--check]",
  );
const main = path.resolve(wrapper, "android/app/src/main");
const { activity, activityFile, pkg } = locate(main);
const manifest = fs.readFileSync(
  path.join(main, "AndroidManifest.xml"),
  "utf8",
);
for (const kind of ["Prayer", "Quran", "Adhkar", "Tasbih"]) {
  const provider = "Zad" + kind + "Widget",
    plugin = provider + "Plugin";
  if (
    !manifest.includes(provider + '"') ||
    !new RegExp("registerPlugin\\s*\\(\\s*" + plugin + "\\.class\\s*\\)").test(
      activity,
    ) ||
    !fs.existsSync(path.join(path.dirname(activityFile), plugin + ".java")) ||
    !fs.existsSync(path.join(path.dirname(activityFile), provider + ".java"))
  ) {
    throw new Error(
      "Existing " +
        kind +
        " widget or plugin is missing; restore the previously installed wrapper components first.",
    );
  }
}
console.log(
  "Existing four widget providers/bridges verified in Java namespace " + pkg,
);
const pending = steps.map(([name, sync]) => [name, sync(wrapper, true)]);
for (const [name, count] of pending)
  console.log(name + ": " + count + " pending");
if (flag === "--check") {
  if (pending.some(([, count]) => count)) process.exitCode = 1;
} else {
  for (const [name, sync] of steps)
    console.log(name + ": " + sync(wrapper) + " updated");
  for (const [name, sync] of steps)
    if (sync(wrapper, true)) throw new Error("Verification failed: " + name);
  console.log(
    "Native pre-wrap sync complete. Package/signing/version unchanged.",
  );
}
