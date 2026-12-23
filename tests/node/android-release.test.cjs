const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {sync} = require('../../scripts/sync-android-release.cjs');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zad-android-release-'));
const native = path.join(root, 'android/app/src/main');
const manifest = path.join(native, 'AndroidManifest.xml');
const pkg = {
  dependencies: {
    '@capacitor/android': '8.3.1',
    '@capacitor/app': '8.1.0',
    '@capacitor/local-notifications': '8.0.2',
  }
};
const original = '<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n' +
  '    <application android:icon="@mipmap/ic_launcher" android:label="Zad"/>\n' +
  '    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n</manifest>\n';
try {
  fs.mkdirSync(native, {recursive: true});
  fs.writeFileSync(manifest, original);
  fs.writeFileSync(path.join(root,'package.json'), JSON.stringify(pkg));
  const gradle = path.join(root,'android/app/build.gradle');
  fs.writeFileSync(gradle,'applicationId "existing.release.id"\nversionCode 42');
  assert.equal(sync(root,true),20);
  assert.equal(fs.readFileSync(manifest,'utf8'), original);
  assert.equal(fs.existsSync(path.join(native,'res')),false);
  assert.equal(sync(root),20);
  assert.equal(sync(root,true),0);
  assert.equal(sync(root),0);
  assert.equal(fs.readFileSync(gradle,'utf8'),'applicationId "existing.release.id"\nversionCode 42');
  const xml = fs.readFileSync(manifest,'utf8');
  for (const permission of ['POST_NOTIFICATIONS','SCHEDULE_EXACT_ALARM','RECORD_AUDIO','CAMERA']) {
    assert.equal(xml.split('android.permission.'+permission).length,2);
  }
  for (const feature of ['android.hardware.camera', 'android.hardware.camera.autofocus']) {
    assert.ok(xml.includes('android:name="' + feature + '" android:required="false"'));
  }
  assert.deepEqual(fs.readFileSync(path.join(native,'res/raw/azan.mp3')),fs.readFileSync(path.join(__dirname,'../../assets/azan.mp3')));
  fs.writeFileSync(manifest,original.replace('@mipmap/ic_launcher','@mipmap/custom_icon'));
  assert.throws(()=>sync(root),/Unexpected manifest/);
  assert.equal(fs.readFileSync(manifest,'utf8'),original.replace('@mipmap/ic_launcher','@mipmap/custom_icon'));
  fs.writeFileSync(path.join(root,'package.json'),'{}');
  assert.throws(()=>sync(root),/Missing wrapper dependency/);
  console.log('Android release resources: check-only, first sync, idempotence, permission guards, identity preservation and exact adhan passed.');
} finally {
  fs.rmSync(root,{recursive:true,force:true});
}
