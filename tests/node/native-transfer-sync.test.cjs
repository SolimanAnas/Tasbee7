const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {sync} = require('../../scripts/sync-data-transfer.cjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'zad-transfer-test-'));
try {
  const root = path.join(tmp,'android/app/src/main'), java = path.join(root,'java/io/github/solimananas/twa');
  fs.mkdirSync(java,{recursive:true});
  const activity = path.join(java,'MainActivity.java'), manifest = path.join(root,'AndroidManifest.xml');
  const gradle = path.join(tmp,'android/app/build.gradle');
  const original = '<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application><activity android:name=".MainActivity" android:exported="true"><intent-filter><action android:name="android.intent.action.MAIN" /></intent-filter></activity></application></manifest>';
  const code = 'package io.github.solimananas.twa;\nclass MainActivity extends BridgeActivity {\nvoid onCreate(Bundle savedInstanceState) { registerPlugin(ZadPrayerWidgetPlugin.class); super.onCreate(savedInstanceState); }\nvoid onNewIntent(Intent intent) { super.onNewIntent(intent); setIntent(intent); }\n}';
  fs.writeFileSync(manifest,original);fs.writeFileSync(activity,code);
  fs.writeFileSync(gradle,'applicationId "io.github.solimananas.twa"\nversionCode 99');
  assert.equal(sync(tmp,true),3);
  assert.equal(fs.readFileSync(activity,'utf8'),code);
  assert.equal(fs.readFileSync(manifest,'utf8'),original);
  assert.equal(sync(tmp),3); assert.equal(sync(tmp,true),0);assert.equal(sync(tmp),0);
  const a = fs.readFileSync(activity,'utf8'), m = fs.readFileSync(manifest,'utf8');
  for (const line of ['registerPlugin(ZadTransferPlugin.class)','ZadTransferPlugin.noteFirstStart(this)','ZadTransferPlugin.receive(this, getIntent())']) assert.ok(a.indexOf(line) < a.indexOf('super.onCreate'));
  assert.ok(a.includes('registerPlugin(ZadPrayerWidgetPlugin.class)'));
  assert.ok(a.includes('ZadTransferPlugin.receive(this, intent)'));
  assert.equal((m.match(/zadtransfer/g)||[]).length,1);
  assert.ok(m.includes('android.intent.category.BROWSABLE'));
  assert.ok(fs.readFileSync(path.join(java,'ZadTransferPlugin.java'),'utf8').startsWith('package io.github.solimananas.twa;'));
  assert.equal(fs.readFileSync(gradle,'utf8'),'applicationId "io.github.solimananas.twa"\nversionCode 99');
  // A live-site app: the hook opens server.url, never only the host.
  assert.ok(a.includes('loadUrl(bridge.getServerUrl() != null'));
  fs.writeFileSync(activity, a.replace(/loadUrl\(bridge\.getServerUrl\(\) != null[^;]*;/, 'loadUrl(bridge.getLocalUrl());'));
  assert.equal(sync(tmp),1); assert.equal(fs.readFileSync(activity,'utf8'),a);
  // A wrapper's own helper for the same address is accepted unchanged.
  const own = a.replace(/loadUrl\(bridge\.getServerUrl\(\) != null[^;]*;/, 'loadUrl(siteRoot() + "/");');
  fs.writeFileSync(activity, own); assert.equal(sync(tmp,true),0);
  fs.writeFileSync(activity, a.replace(/if \(bridge != null\) bridge\.getWebView\(\)\.loadUrl[^\n]*\n/, ''));
  assert.throws(()=>sync(tmp),/opens the home page/);
  fs.writeFileSync(activity, a);
  fs.appendFileSync(path.join(java,'ZadTransferPlugin.java'),'// conflicting local code');
  assert.throws(()=>sync(tmp),/Unexpected transfer plugin revision/);
  assert.equal(fs.readFileSync(activity,'utf8'),a);
  assert.equal(fs.readFileSync(manifest,'utf8'),m);
  console.log('Transfer sync: namespace, startup hooks, intent filter, idempotence and package preservation passed.');
} finally { fs.rmSync(tmp,{recursive:true,force:true}); }
