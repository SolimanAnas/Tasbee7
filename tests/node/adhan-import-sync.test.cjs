const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { sync } = require("../../scripts/sync-adhan-imports.cjs");

const wrapper = fs.mkdtempSync(path.join(os.tmpdir(), "zad-adhan-"));
try {
  const root = path.join(wrapper, "android/app/src/main");
  const source = path.join(root, "java/com/example/prayers");
  fs.mkdirSync(source, { recursive: true });
  const activity = path.join(source, "MainActivity.java");
  const manifest = path.join(root, "AndroidManifest.xml");
  fs.writeFileSync(
    activity,
    "package com.example.prayers; class MainActivity extends BridgeActivity { void onCreate(Bundle savedInstanceState){super.onCreate(savedInstanceState);} }",
  );
  const initial = "<manifest><application></application></manifest>";
  fs.writeFileSync(manifest, initial);
  assert.equal(sync(wrapper, true), 4);
  assert.equal(fs.readFileSync(manifest, "utf8"), initial);
  assert.equal(sync(wrapper), 4);
  assert.equal(sync(wrapper, true), 0);
  assert.equal(sync(wrapper), 0);
  const xml = fs.readFileSync(manifest, "utf8");
  assert.ok(
    xml.includes('android:name="com.example.prayers.ZadAdhanProvider"'),
  );
  assert.ok(xml.includes('android:authorities="${applicationId}.adhanfiles"'));
  assert.ok(xml.includes('android:exported="false"'));
  assert.ok(!xml.includes("uses-permission"));
  const file = path.join(source, "ZadAdhanFilesPlugin.java");
  assert.ok(
    fs.readFileSync(file, "utf8").startsWith("package com.example.prayers;"),
  );
  fs.appendFileSync(file, "// local edit");
  assert.throws(() => sync(wrapper), /local changes/);
  console.log(
    "Private Adhan bridge sync, namespace, repeat install and edit protection passed.",
  );
} finally {
  fs.rmSync(wrapper, { recursive: true, force: true });
}
