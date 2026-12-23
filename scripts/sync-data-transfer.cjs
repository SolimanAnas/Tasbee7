// Install the existing ZadTransfer plugin into the existing Capacitor wrapper.
// Never create a wrapper, change the applicationId/signing or access user data.
const fs = require('node:fs');
const path = require('node:path');
const source = path.resolve(__dirname, '../native/transfer/java/com/solimananas/zad/ZadTransferPlugin.java');
const OLD_HOME = 'if (bridge != null) bridge.getWebView().loadUrl(bridge.getLocalUrl());';
const HOME = 'if (bridge != null) bridge.getWebView().loadUrl(bridge.getServerUrl() != null ? bridge.getServerUrl() : bridge.getLocalUrl());';
const clean = s => s.replace(/\r\n/g, '\n');

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}

function sync(wrapper, check = false) {
  const root = path.resolve(wrapper, 'android/app/src/main');
  const manifestFile = path.join(root, 'AndroidManifest.xml');
  const original = fs.readFileSync(manifestFile, 'utf8');
  const candidates = files(path.join(root, 'java')).filter(f => path.basename(f) === 'MainActivity.java');
  if (candidates.length !== 1) throw new Error('Expected one existing MainActivity.java; no transfer changes made');
  const activityFile = candidates[0], activity = fs.readFileSync(activityFile, 'utf8');
  const pkg = activity.match(/\bpackage\s+([\w.]+)\s*;/)?.[1];
  if (!pkg || !/extends\s+BridgeActivity\b/.test(activity)) throw new Error('Expected existing Capacitor MainActivity; no transfer changes made');
  const target = path.join(path.dirname(activityFile), 'ZadTransferPlugin.java');
  const plugin = fs.readFileSync(source, 'utf8').replace('package com.solimananas.zad;', 'package ' + pkg + ';');
  if (fs.existsSync(target) && clean(fs.readFileSync(target,'utf8')) !== clean(plugin)) {
    throw new Error('Unexpected transfer plugin revision, no transfer changes made: ' + target);
  }

  // Validate the single launcher activity and keep its existing XML intact.
  const activities = [...original.matchAll(/<activity\b[^>]*>[\s\S]*?<\/activity>/g)];
  const launcher = activities.filter(m => {
    const name = m[0].match(/^<activity\b[^>]*android:name\s*=\s*["']([^"']+)["']/)?.[1];
    return name === '.MainActivity' || name === pkg + '.MainActivity' || name === 'MainActivity';
  });
  if (launcher.length !== 1 || !/android:exported\s*=\s*["']true["']/.test(launcher[0][0].split('>')[0])) {
    throw new Error('Expected one exported MainActivity manifest entry; no transfer changes made');
  }
  let entry = launcher[0][0], manifest = original;
  const scheme = /android:scheme\s*=\s*["']zadtransfer["']/;
  if (scheme.test(original)) {
    const filters = [...entry.matchAll(/<intent-filter\b[^>]*>[\s\S]*?<\/intent-filter>/g)];
    const valid = filters.filter(m => scheme.test(m[0]) &&
      m[0].includes('android.intent.action.VIEW') && m[0].includes('android.intent.category.DEFAULT') &&
      m[0].includes('android.intent.category.BROWSABLE'));
    if (valid.length !== 1 || (original.match(/android:scheme\s*=\s*["']zadtransfer["']/g)||[]).length !== 1)
      throw new Error('Unexpected existing zadtransfer intent filter; no transfer changes made');
  } else {
    entry = entry.replace('</activity>', '    <intent-filter>\n' +
      '                <action android:name="android.intent.action.VIEW" />\n' +
      '                <category android:name="android.intent.category.DEFAULT" />\n' +
      '                <category android:name="android.intent.category.BROWSABLE" />\n' +
      '                <data android:scheme="zadtransfer" />\n' +
      '            </intent-filter>\n        </activity>');
    manifest = original.replace(launcher[0][0], entry);
  }

  let updated = activity;
  const before = 'super.onCreate(savedInstanceState);';
  const hooks = [
    ['registerPlugin(ZadTransferPlugin.class);', /registerPlugin\s*\(\s*ZadTransferPlugin\.class\s*\)/],
    ['ZadTransferPlugin.noteFirstStart(this);', /ZadTransferPlugin\.noteFirstStart\s*\(\s*this\s*\)/],
    ['ZadTransferPlugin.receive(this, getIntent());', /ZadTransferPlugin\.receive\s*\(\s*this\s*,\s*getIntent\s*\(\s*\)\s*\)/],
  ];
  if (updated.split(before).length !== 2) throw new Error('Unexpected onCreate, no transfer changes made');
  for (const [line, re] of hooks) {
    // Existing hooks must be before creation of the WebView.
    const match = re.exec(updated);
    if (match && match.index > updated.indexOf(before)) throw new Error('Move transfer startup hook before super.onCreate: ' + line);
    if (!match) updated = updated.replace(before, line + '\n        ' + before);
  }
  const receive = /ZadTransferPlugin\.receive\s*\(\s*this\s*,\s*intent\s*\)/;
  if (!receive.test(updated)) {
    const anchor = 'setIntent(intent);';
    if (updated.split(anchor).length !== 2 || !/onNewIntent\s*\(/.test(updated))
      throw new Error('Unexpected onNewIntent, no transfer changes made');
    updated = updated.replace(anchor, anchor + '\n        if (ZadTransferPlugin.receive(this, intent)) {\n' +
      '            ' + HOME + '\n' +
      '            return;\n        }');
  } else {
    // Earlier versions of this script opened getLocalUrl(), which drops the
    // path of a live-site app (server.url).
    updated = updated.replace(OLD_HOME, HOME);
    if (!/ZadTransferPlugin\.receive\s*\(\s*this\s*,\s*intent\s*\)\s*\)\s*\{[^}]*?loadUrl\s*\(\s*(?:siteRoot|bridge\.get(?:Server|Local)Url)\s*\(/.test(updated))
      throw new Error('Verify the existing transfer receive hook opens the home page');
  }

  const changes = [];
  if (!fs.existsSync(target)) changes.push([target, plugin]);
  if (updated !== activity) changes.push([activityFile, updated]);
  if (manifest !== original) changes.push([manifestFile, manifest]);
  if (!check) for (const [file, contents] of changes) fs.writeFileSync(file, contents);
  return changes.length;
}
if (require.main === module) {
  const [,,wrapper,flag] = process.argv;
  if (!wrapper || wrapper.startsWith('-') || (flag && flag !== '--check')) throw new Error('Usage: node scripts/sync-data-transfer.cjs WRAPPER_ROOT [--check]');
  const count = sync(wrapper, flag === '--check');
  console.log(count, flag ? 'transfer files pending' : 'transfer files updated');
  if (flag && count) process.exitCode = 1;
}
module.exports = { sync };
