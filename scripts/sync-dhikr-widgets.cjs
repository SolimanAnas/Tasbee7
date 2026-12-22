// Copy only the widget providers and resources into an existing Zad wrapper.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const source = path.resolve(__dirname, '../native/dhikr');
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const normalized = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

// Accepted original wrapper files at ffc4bec. Null means a new resource.
const original = {
  'java/com/solimananas/zad/ZadAdhkarWidget.java': '15f07a2bf13391405209861874acc52d0fee6065f30ab841865fb6db2f7740b2',
  'java/com/solimananas/zad/ZadTasbihWidget.java': '29ebb582f53dbdf6db8721abbee76a4185a7085b416011fca246fbd5bb9e8ab3',
  'res/drawable/zad_adhkar_key.xml': null,
  'res/drawable/zad_adhkar_moon.xml': null,
  'res/drawable/zad_adhkar_surface.xml': '8b6485c08f51d769ae4b2261565f7703b1987cfcc268e7b197c4f72c781804c7',
  'res/drawable/zad_tasbih_button.xml': 'a9ae9bba57e653ffa87d2272463fe550c1fc99befb2d2410c4e39e5dd4d65737',
  'res/drawable/zad_tasbih_panel.xml': 'ac422b901a8ce575307e14dbe63a9e974a1f74f6fbc87931996c6919b23f55b3',
  'res/layout/zad_adhkar_widget.xml': 'e12b2de14e62b84f9c31be308ed6cc89f0c6584c13217639c64348a52e3706a3',
  'res/layout/zad_tasbih_widget.xml': 'c8c58e8c55004ff11b4646e42e0ed29aec8a0aced224de9312a553264f4d800c',
  'res/values-ar/zad_dhikr_controls.xml': null,
  'res/values/zad_dhikr_controls.xml': null,
  'res/xml/zad_adhkar_widget.xml': 'c631be5d586d36db1c1cc3137d49bbfc7637133761117f1dd157cdb6537421b2',
  'res/xml/zad_tasbih_widget.xml': 'b2ea3d7fc9b3aa1df2fcbc2c8b3618fef7e95d7dca88b57aeec7021b32898e07',
};

function sync(wrapper, check = false) {
  const root = path.resolve(wrapper, 'android/app/src/main');
  const manifest = normalized(path.join(root, 'AndroidManifest.xml'));
  for (const provider of ['ZadAdhkarWidget', 'ZadTasbihWidget']) {
    if (!manifest.includes(provider + '"')) throw new Error('Missing widget registration: ' + provider);
  }
  const changes = [];
  for (const [file, baseline] of Object.entries(original)) {
    const target = path.join(root, file);
    const content = normalized(path.join(source, file));
    const current = fs.existsSync(target) ? normalized(target) : null;
    if (current === content) continue;
    if ((current === null ? null : hash(current)) !== baseline) {
      throw new Error('Unexpected wrapper revision, no changes made: ' + file);
    }
    changes.push({ target, content });
  }
  if (!check) {
    for (const { target, content } of changes) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content);
    }
  }
  return changes.length;
}

if (require.main === module) {
  const [, , wrapper, flag] = process.argv;
  if (!wrapper || wrapper.startsWith('-') || (flag && flag !== '--check')) {
    throw new Error('Usage: node scripts/sync-dhikr-widgets.cjs WRAPPER_ROOT [--check]');
  }
  const count = sync(wrapper, flag === '--check');
  console.log(count, flag ? 'widget files pending' : 'widget files updated');
  if (flag && count) process.exitCode = 1;
}
module.exports = { sync };
