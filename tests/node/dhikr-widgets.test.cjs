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
console.log('Widget controls and complete Arabic texts with repetition targets match the bundled lists.');

const { sync } = require('../../scripts/sync-dhikr-widgets.cjs');
const temp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'dhikr-'));
try {
  const target = path.join(temp, 'android/app/src/main');
  fs.cpSync(root, target, { recursive: true });
  fs.writeFileSync(path.join(target, 'AndroidManifest.xml'),
    '<application><receiver android:name=".ZadAdhkarWidget"/><receiver android:name=".ZadTasbihWidget"/></application>');
  assert.equal(sync(temp, true), 0);
  const key = path.join(target, 'res/drawable/zad_adhkar_key.xml');
  fs.unlinkSync(key);
  assert.equal(sync(temp, true), 1);
  assert.equal(fs.existsSync(key), false);
  const panel = path.join(target, 'res/drawable/zad_tasbih_panel.xml');
  fs.writeFileSync(panel, 'local edit');
  assert.throws(() => sync(temp), /Unexpected wrapper revision/);
  assert.equal(fs.existsSync(key), false, 'no partial writes on conflict');
  fs.writeFileSync(panel, read('res/drawable/zad_tasbih_panel.xml'));
  assert.equal(sync(temp), 1);
  assert.equal(sync(temp), 0);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
