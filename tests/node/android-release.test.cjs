const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { sync } = require("../../scripts/sync-android-release.cjs");

const root = fs.mkdtempSync(path.join(os.tmpdir(), "zad-android-release-"));
const native = path.join(root, "android/app/src/main");
const manifest = path.join(native, "AndroidManifest.xml");
const pkg = {
  dependencies: {
    "@capacitor/android": "8.3.1",
    "@capacitor/app": "8.1.0",
    "@capacitor/local-notifications": "8.0.2",
  },
};
const original =
  '<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n' +
  '    <application android:icon="@mipmap/ic_launcher" android:label="Zad"/>\n' +
  '    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n</manifest>\n';
try {
  fs.mkdirSync(native, { recursive: true });
  fs.writeFileSync(manifest, original);
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify(pkg));
  const configFile = path.join(root, "capacitor.config.json");
  const config = {
    appId: "io.github.solimananas.twa",
    appName: "Zad Al-Muslim",
    webDir: "www",
    server: { url: "https://solimananas.github.io/Tasbee7/", cleartext: false },
    plugins: {
      LocalNotifications: {
        smallIcon: "old_notification",
        iconColor: "#0B6364",
        sound: "azan.mp3",
      },
      OtherPlugin: { enabled: true },
    },
  };
  const configText = JSON.stringify(config, null, 2) + "\n";
  fs.writeFileSync(configFile, configText);
  const gradle = path.join(root, "android/app/build.gradle");
  fs.writeFileSync(
    gradle,
    'applicationId "existing.release.id"\nversionCode 42',
  );
  assert.equal(sync(root, true), 57);
  assert.equal(fs.readFileSync(manifest, "utf8"), original);
  assert.equal(fs.existsSync(path.join(native, "res")), false);
  assert.equal(fs.readFileSync(configFile, "utf8"), configText);
  assert.equal(sync(root), 57);
  assert.equal(sync(root, true), 0);
  assert.equal(sync(root), 0);
  const iconPath = path.join("drawable", "zad_notification_small.xml");
  const sourceIcon = fs.readFileSync(
    path.join(__dirname, "../../native/release/res", iconPath),
    "utf8",
  );
  assert.equal(
    fs.readFileSync(path.join(native, "res", iconPath), "utf8"),
    sourceIcon,
  );
  assert.match(sourceIcon, /android:width="24dp"/);
  assert.match(sourceIcon, /android:height="24dp"/);
  assert.equal(
    (sourceIcon.match(/android:fillColor="#FFFFFFFF"/g) || []).length,
    3,
  );
  assert.deepEqual(JSON.parse(fs.readFileSync(configFile, "utf8")), {
    ...config,
    plugins: {
      ...config.plugins,
      LocalNotifications: {
        ...config.plugins.LocalNotifications,
        smallIcon: "zad_notification_small",
      },
    },
  });
  const syncedConfig = fs.readFileSync(configFile, "utf8");
  assert.equal(sync(root, true), 0);
  assert.equal(fs.readFileSync(configFile, "utf8"), syncedConfig);
  fs.writeFileSync(configFile, JSON.stringify({ ...config, plugins: [] }));
  assert.throws(() => sync(root), /Unexpected Capacitor config/);
  fs.writeFileSync(
    configFile,
    JSON.stringify({
      appId: config.appId,
      appName: config.appName,
      webDir: config.webDir,
    }),
  );
  assert.equal(sync(root, true), 1);
  assert.equal(sync(root), 1);
  assert.equal(
    JSON.parse(fs.readFileSync(configFile, "utf8")).plugins.LocalNotifications
      .smallIcon,
    "zad_notification_small",
  );
  assert.equal(sync(root, true), 0);
  fs.writeFileSync(path.join(root, "capacitor.config.ts"), "export default {}");
  assert.throws(() => sync(root), /executable config found/);
  fs.unlinkSync(path.join(root, "capacitor.config.ts"));
  assert.equal(
    fs.readFileSync(gradle, "utf8"),
    'applicationId "existing.release.id"\nversionCode 42',
  );
  const xml = fs.readFileSync(manifest, "utf8");
  for (const permission of [
    "POST_NOTIFICATIONS",
    "SCHEDULE_EXACT_ALARM",
    "RECORD_AUDIO",
    "CAMERA",
  ]) {
    assert.equal(xml.split("android.permission." + permission).length, 2);
  }
  for (const feature of [
    "android.hardware.camera",
    "android.hardware.camera.autofocus",
  ]) {
    assert.ok(
      xml.includes('android:name="' + feature + '" android:required="false"'),
    );
  }
  assert.deepEqual(
    fs.readFileSync(path.join(native, "res/raw/azan.mp3")),
    fs.readFileSync(path.join(__dirname, "../../assets/azan.mp3")),
  );
  const catalog = require("../../js/featured-adhans.js");
  assert.equal(new Set(catalog.tracks.map((t) => t.id)).size, 11);
  assert.deepEqual(
    catalog.clean({ all: "a133", asr: "a133", fajr: "a133", isha: "unknown" }),
    { all: "original", fajr: "a133" },
  );
  for (const track of catalog.tracks) {
    const clip = fs.readFileSync(path.join(__dirname, "../..", track.src));
    const base = path.join(native, "res/raw/azan_" + track.id);
    assert.deepEqual(fs.readFileSync(base + ".mp3"), clip);
    // MPEG-2 Layer III mono, 24 kHz, 32 kbps, 96 bytes per frame.
    const [minutes, seconds] = track.duration.split(":").map(Number);
    assert.equal(Math.floor(clip.length / 4000), minutes * 60 + seconds);
    for (const voice of ["mishary", "shaarawi"]) {
      const tail = fs.readFileSync(
        path.join(__dirname, "../../native/adhan", voice + ".mp3"),
      );
      const audio = fs.readFileSync(base + "_" + voice + ".mp3");
      assert.deepEqual(audio, Buffer.concat([clip, tail]));
      assert.equal(audio.length % 96, 0);
      for (let offset = 0; offset < audio.length; offset += 96) {
        assert.equal(audio.readUInt32BE(offset) >>> 6, 0xfff344c4 >>> 6);
      }
    }
  }
  for (const name of ["azan_shaarawi.mp3", "azan_mishary.mp3"]) {
    assert.deepEqual(
      fs.readFileSync(path.join(native, "res/raw", name)),
      fs.readFileSync(
        path.join(__dirname, "../../native/release/res/raw", name),
      ),
    );
  }
  fs.writeFileSync(
    manifest,
    original.replace("@mipmap/ic_launcher", "@mipmap/custom_icon"),
  );
  assert.throws(() => sync(root), /Unexpected manifest/);
  assert.equal(
    fs.readFileSync(manifest, "utf8"),
    original.replace("@mipmap/ic_launcher", "@mipmap/custom_icon"),
  );
  fs.writeFileSync(path.join(root, "package.json"), "{}");
  assert.throws(() => sync(root), /Missing wrapper dependency/);
  console.log(
    "Android release resources: check-only, first sync, idempotence, permission guards, notification icon, config preservation, identity preservation and exact adhan passed.",
  );
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
