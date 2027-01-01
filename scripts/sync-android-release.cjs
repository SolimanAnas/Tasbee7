// Apply Tasbee7 release resources to an existing Capacitor Android project.
// Never create an Android project or alter its package identity/signing.
const fs = require("node:fs");
const path = require("node:path");
const source = path.resolve(__dirname, "..");
const densities = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
const permissions = [
  "POST_NOTIFICATIONS",
  "SCHEDULE_EXACT_ALARM",
  "RECORD_AUDIO",
  "CAMERA",
];
const iconNames = [
  "ic_launcher",
  "ic_launcher_round",
  "ic_launcher_foreground",
];
const notificationIcon = "zad_notification_small";

function notificationConfig(project) {
  // Capacitor reads its root config during sync. Do not create a competing
  // config or evaluate executable config files.
  const file = path.join(project, "capacitor.config.json");
  if (
    ["ts", "js"].some((ext) =>
      fs.existsSync(path.join(project, "capacitor.config." + ext)),
    )
  ) {
    throw new Error(
      "Use the existing JSON Capacitor config for guarded notification-icon sync; executable config found.",
    );
  }
  const original = fs.readFileSync(file, "utf8");
  const config = JSON.parse(original);
  const isObject = (x) =>
    x !== null && typeof x === "object" && !Array.isArray(x);
  if (
    !isObject(config) ||
    typeof config.appId !== "string" ||
    !config.appId ||
    (config.plugins !== undefined && !isObject(config.plugins)) ||
    (config.plugins?.LocalNotifications !== undefined &&
      !isObject(config.plugins.LocalNotifications))
  ) {
    throw new Error("Unexpected Capacitor config; no changes made.");
  }
  const settings = config.plugins?.LocalNotifications;
  if (settings?.smallIcon === notificationIcon)
    return { file, bytes: Buffer.from(original) };
  // Only replace the approved icon setting. Preserve app identity, server URL,
  // notification sounds/colors, and every other plugin setting.
  config.plugins ??= {};
  config.plugins.LocalNotifications ??= {};
  config.plugins.LocalNotifications.smallIcon = notificationIcon;
  const newline = original.includes("\r\n") ? "\r\n" : "\n";
  const indent = original.match(/^([ \t]+)"/m)?.[1] || "  ";
  return {
    file,
    bytes: Buffer.from(
      (JSON.stringify(config, null, indent) + "\n").replace(/\n/g, newline),
    ),
  };
}

function sync(wrapper, check = false) {
  const project = path.resolve(wrapper);
  const target = path.join(project, "android/app/src/main");
  const manifestFile = path.join(target, "AndroidManifest.xml");
  const manifest = fs.readFileSync(manifestFile, "utf8");
  const pkg = JSON.parse(
    fs.readFileSync(path.join(project, "package.json"), "utf8"),
  );
  const deps = { ...pkg.devDependencies, ...pkg.dependencies };
  for (const plugin of [
    "@capacitor/android",
    "@capacitor/app",
    "@capacitor/local-notifications",
  ]) {
    if (!deps[plugin]) throw new Error("Missing wrapper dependency: " + plugin);
  }
  if (
    !/<manifest\b/.test(manifest) ||
    !/<\/manifest\s*>/.test(manifest) ||
    !/xmlns:android\s*=\s*["']http:\/\/schemas\.android\.com\/apk\/res\/android["']/.test(
      manifest,
    ) ||
    !/android:icon\s*=\s*["']@mipmap\/ic_launcher["']/.test(manifest)
  ) {
    throw new Error(
      "Unexpected manifest or launcher reference; no changes made.",
    );
  }
  const configFile = notificationConfig(project);
  // Permission declarations are added only if absent; all other XML remains untouched.
  let updated = manifest;
  for (const permission of permissions) {
    if (
      !new RegExp(
        String.raw`<uses-permission\b[^>]*android:name\s*=\s*["']android\.permission\.${permission}["']`,
      ).test(updated)
    ) {
      const newline = updated.includes("\r\n") ? "\r\n" : "\n";
      updated = updated.replace(
        /<\/manifest\s*>/,
        '    <uses-permission android:name="android.permission.' +
          permission +
          '" />' +
          newline +
          "$&",
      );
    }
  }
  // The Qibla compass works without a camera. Declaring CAMERA must not
  // accidentally exclude devices without a rear camera or autofocus from Play.
  for (const feature of [
    "android.hardware.camera",
    "android.hardware.camera.autofocus",
  ]) {
    const tag = (updated.match(/<uses-feature\b[^>]*>/g) || []).find((x) =>
      new RegExp(
        "android:name\\s*=\\s*[\"']" + feature.replace(/\./g, "\\.") + "[\"']",
      ).test(x),
    );
    if (tag && !/android:required\s*=\s*["']false["']/.test(tag)) {
      throw new Error(
        "Camera hardware must be optional in the existing manifest: " + feature,
      );
    }
    if (!tag) {
      const newline = updated.includes("\r\n") ? "\r\n" : "\n";
      updated = updated.replace(
        /<\/manifest\s*>/,
        '    <uses-feature android:name="' +
          feature +
          '" android:required="false" />' +
          newline +
          "$&",
      );
    }
  }
  const assets = [
    "mipmap-anydpi-v26/ic_launcher.xml",
    "mipmap-anydpi-v26/ic_launcher_round.xml",
    "values/ic_launcher_background.xml",
    "drawable/" + notificationIcon + ".xml",
  ];
  for (const [density, size] of Object.entries(densities)) {
    for (const name of iconNames) {
      const file = "mipmap-" + density + "/" + name + ".png";
      const png = fs.readFileSync(
        path.join(source, "native/release/res", file),
      );
      const expected = name.endsWith("_foreground") ? size * 2.25 : size;
      if (
        png.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a" ||
        png.readUInt32BE(16) !== expected ||
        png.readUInt32BE(20) !== expected
      ) {
        throw new Error("Invalid launcher asset: " + file);
      }
      assets.push(file);
    }
  }
  assets.push("raw/azan_shaarawi.mp3", "raw/azan_mishary.mp3");
  const files = assets.map((file) => ({
    file: path.join(target, "res", file),
    bytes: fs.readFileSync(path.join(source, "native/release/res", file)),
  }));
  // Headerless, constant-rate MP3 frames. Join only at build time so the
  // web bundle and source repository each carry one copy of each call.
  const { tracks } = require("../js/featured-adhans.js");
  const tails = ["shaarawi", "mishary"].map((voice) => [
    voice,
    fs.readFileSync(path.join(source, "native/adhan", voice + ".mp3")),
  ]);
  for (const track of tracks) {
    const clip = fs.readFileSync(path.join(source, track.src));
    files.push({
      file: path.join(target, "res/raw/azan_" + track.id + ".mp3"),
      bytes: clip,
    });
    for (const [voice, tail] of tails) {
      files.push({
        file: path.join(
          target,
          "res/raw/azan_" + track.id + "_" + voice + ".mp3",
        ),
        bytes: Buffer.concat([clip, tail]),
      });
    }
  }
  const adhan = fs.readFileSync(path.join(source, "assets/azan.mp3"));
  if (adhan.length < 4000000)
    throw new Error("Full adhan source missing or incomplete");
  files.push({ file: path.join(target, "res/raw/azan.mp3"), bytes: adhan });
  files.push({ file: manifestFile, bytes: Buffer.from(updated) }, configFile);
  const changes = files.filter(
    ({ file, bytes }) =>
      !fs.existsSync(file) || !fs.readFileSync(file).equals(bytes),
  );
  if (!check)
    for (const { file, bytes } of changes) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, bytes);
    }
  return changes.length;
}

if (require.main === module) {
  const [, , wrapper, flag] = process.argv;
  if (!wrapper || wrapper.startsWith("-") || (flag && flag !== "--check")) {
    throw new Error(
      "Usage: node scripts/sync-android-release.cjs WRAPPER_ROOT [--check]",
    );
  }
  const count = sync(wrapper, flag === "--check");
  console.log(
    count,
    flag ? "native release files pending" : "native release files updated",
  );
  if (flag && count) process.exitCode = 1;
}
module.exports = { sync };
