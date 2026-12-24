const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '../../native/dhikr');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const { morning, night } = require('../../assets/azkar.json');
const sleeping = require('../../assets/sleeping-zikr.json');
const provider = name => read('java/com/solimananas/zad/Zad' + name + 'Widget.java');

for (const [group, lists] of [['DAILY', [morning, night]], ['BEDTIME', [sleeping]]]) {
  const entries = provider('Adhkar').split('Entry[] ' + group + ' = {')[1].split('};')[0];
  const matches = [...entries.matchAll(/new Entry\("([^"]+)", (\d+)\)/g)];
  assert.ok(matches.length >= 2);
  for (const [, text, target] of matches) {
    for (const list of lists) {
      assert.ok(list.some(row => row.arabic === text && Number(row.count) === Number(target)), text);
    }
  }
}

for (const name of ['Tasbih', 'Adhkar']) {
  const layout = read('res/layout/zad_' + name.toLowerCase() + '_widget.xml');
  for (const [, id] of provider(name).matchAll(/R\.id\.(\w+)/g)) {
    assert.ok(layout.includes('@+id/' + id + '"'), id);
  }
}
// Tap zones remain interactive but cannot paint a clipped borderless ripple.
const tasbihLayout = read('res/layout/zad_tasbih_widget.xml');
assert.doesNotMatch(tasbihLayout, /selectableItemBackground|android:foreground/);
for (const id of ['zad_tasbih_increment', 'zad_tasbih_reset']) {
  const tag = tasbihLayout.match(new RegExp('<FrameLayout\\s+android:id="@\\+id/' + id + '"[^>]*>'));
  assert.ok(tag, id + ' tap target must remain');
  assert.match(tag[0], /android:background="@android:color\/transparent"/);
  assert.ok(provider('Tasbih').includes('setOnClickPendingIntent(R.id.' + id + ','));
}
assert.match(tasbihLayout, /android:background="@drawable\/zad_tasbih_panel"/);
const previousTasbihLayout = tasbihLayout.replaceAll(
  'android:background="@android:color/transparent"',
  'android:background="?android:attr/selectableItemBackgroundBorderless"');
// The wrapper targets Android API 24+, while Resources.getFont requires API 26.
const textHelper = 'java/com/solimananas/zad/ZadWidgetText.java';
assert.doesNotMatch(read(textHelper), /getResources\(\)\.getFont\(/);
assert.match(read(textHelper), /ResourcesCompat\.getFont/);
console.log('Widget controls and complete Arabic texts with repetition targets match the bundled lists.');

const { sync, retired } = require('../../scripts/sync-dhikr-widgets.cjs');
const temp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'dhikr-'));
try {
  const target = path.join(temp, 'android/app/src/main');
  fs.cpSync(root, target, { recursive: true });
  fs.writeFileSync(path.join(target, 'AndroidManifest.xml'),
    '<application><receiver android:name=".ZadAdhkarWidget"/><receiver android:name=".ZadTasbihWidget"/></application>');
  fs.writeFileSync(path.join(target, 'java/com/solimananas/zad/MainActivity.java'), 'package com.solimananas.zad; class MainActivity extends BridgeActivity {}');
  assert.equal(sync(temp, true), 0);
  // Exact previously released layout must upgrade, and stay idempotent.
  const layoutPath = 'res/layout/zad_tasbih_widget.xml';
  fs.writeFileSync(path.join(target, layoutPath), previousTasbihLayout);
  assert.equal(sync(temp, true), 1);
  assert.equal(sync(temp), 1);
  assert.equal(fs.readFileSync(path.join(target, layoutPath), 'utf8'), tasbihLayout);
  assert.equal(sync(temp, true), 0);
  // A wrapper under its own namespace, action names renamed too, is up to date.
  {
    const own = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'dhikr-own-'));
    const main = path.join(own, 'android/app/src/main'), pkg = 'io.github.solimananas.twa';
    const java = path.join(main, 'java/io/github/solimananas/twa');
    fs.cpSync(path.join(root, 'res'), path.join(main, 'res'), { recursive: true });
    fs.mkdirSync(java, { recursive: true });
    for (const file of fs.readdirSync(path.join(root, 'java/com/solimananas/zad'))) {
      fs.writeFileSync(path.join(java, file), read('java/com/solimananas/zad/' + file).replaceAll('com.solimananas.zad', pkg));
    }
    fs.writeFileSync(path.join(java, 'MainActivity.java'), 'package ' + pkg + '; class MainActivity extends BridgeActivity {}');
    fs.copyFileSync(path.join(target, 'AndroidManifest.xml'), path.join(main, 'AndroidManifest.xml'));
    assert.equal(sync(own, true), 0);
    fs.writeFileSync(path.join(main, layoutPath), previousTasbihLayout);
    assert.equal(sync(own, true), 1);
    assert.equal(sync(own), 1);
    assert.equal(fs.readFileSync(path.join(main, layoutPath), 'utf8'), tasbihLayout);
    assert.equal(sync(own, true), 0);
    fs.rmSync(own, { recursive: true, force: true });
  }
  // A wrapper that already shipped the initial v278 helper can update safely.
  const helper = path.join(target, textHelper);
  const initialHelper = read(textHelper)
    .replace('import androidx.core.content.res.ResourcesCompat;\n', '')
    .replaceAll('ResourcesCompat.getFont(context, ', 'context.getResources().getFont(');
  fs.writeFileSync(helper, initialHelper);
  assert.equal(sync(temp, true), 1);
  assert.equal(sync(temp), 1);
  assert.equal(fs.readFileSync(helper, 'utf8'), read(textHelper));
  const key = path.join(target, 'res/drawable/zad_adhkar_key.xml');
  fs.unlinkSync(key);
  assert.equal(sync(temp, true), 1);
  assert.equal(fs.existsSync(key), false);
  const panel = path.join(target, 'res/drawable/zad_tasbih_panel.xml');
  fs.writeFileSync(panel, 'local edit');
  assert.throws(() => sync(temp), /Unexpected wrapper revision/);
  assert.equal(fs.existsSync(key), false, 'no partial writes on conflict');
  // The previous drawable is removed, since it would duplicate the rendered panel.
  retired['res/drawable/zad_tasbih_panel.xml'].push(
    require('node:crypto').createHash('sha256').update('local edit').digest('hex'));
  assert.equal(sync(temp), 2);
  assert.equal(fs.existsSync(panel), false);
  const font = 'res/font/zad_amiri_bold.ttf';
  fs.unlinkSync(path.join(target, font));
  assert.equal(sync(temp), 1);
  assert.ok(fs.readFileSync(path.join(target, font)).equals(fs.readFileSync(path.join(root, font))),
    'fonts are copied byte for byte');
  assert.equal(sync(temp), 0);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
