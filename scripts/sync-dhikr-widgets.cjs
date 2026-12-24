// Copy only the widget providers and resources into an existing Zad wrapper.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const source = path.resolve(__dirname, '../native/dhikr');
const wrapperJava = require('./android-wrapper.cjs');
const hash = data => crypto.createHash('sha256').update(data).digest('hex');
// Line endings are normalized in text only: doing it to a font or image corrupts it.
const isText = file => /\.(java|xml)$/.test(file);
const normalized = file => isText(file)
  ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : fs.readFileSync(file);

// Accepted wrapper files: the original at ffc4bec, then the v276 and initial v278 revisions.
// Null means the resource may be missing.
const accepted = {
  'java/com/solimananas/zad/ZadAdhkarWidget.java': ['15f07a2bf13391405209861874acc52d0fee6065f30ab841865fb6db2f7740b2', '0ee268a7f7d0677f1bfea51864691f9cfce1eb4ce67f1aa91e51d0c70010cf9c'],
  'java/com/solimananas/zad/ZadTasbihWidget.java': ['29ebb582f53dbdf6db8721abbee76a4185a7085b416011fca246fbd5bb9e8ab3', '7f975b0c0a205abf1dfdf907002b68e095296dfa326682d782572554f49308f1'],
  'java/com/solimananas/zad/ZadWidgetFit.java': [null],
  'java/com/solimananas/zad/ZadWidgetText.java': [null, 'd9eff6cb801a5579fc96efdf3019bc4aaad99315c22376f223f952666f6d7cc0'],
  'res/drawable-nodpi/zad_adhkar_preview.webp': [null],
  'res/drawable-nodpi/zad_tasbih_panel.webp': [null],
  'res/drawable-nodpi/zad_tasbih_preview.webp': [null],
  'res/drawable/zad_adhkar_key.xml': [null, '96de4a559fde597e55a6083aa04c2d2ff27b0b5c766ea90e06085028999f3427'],
  'res/drawable/zad_adhkar_moon.xml': [null, '7f3409a5169093abeb2a8f82dbf9edc20c6842e1f4b4dec77ef6674efae154b1'],
  'res/drawable/zad_adhkar_surface.xml': ['8b6485c08f51d769ae4b2261565f7703b1987cfcc268e7b197c4f72c781804c7', '39a44a5224480c1faf806fe64272ecd9f13c30c1401d849733ede81e6bd6e9a4'],
  'res/font/zad_amiri_bold.ttf': [null],
  'res/font/zad_dseg7.ttf': [null],
  'res/font/zad_tajawal_bold.ttf': [null],
  'res/layout/zad_adhkar_widget.xml': ['e12b2de14e62b84f9c31be308ed6cc89f0c6584c13217639c64348a52e3706a3', '384fd01c635c893513290eb7452feaf9ed86ce0ba4bc05647bb5f85a468c862f'],
  'res/layout/zad_tasbih_widget.xml': ['20a3e1af4fd1b8475148a581254ac072ca45722452cae4da2300285e3bde3df2', 'c8c58e8c55004ff11b4646e42e0ed29aec8a0aced224de9312a553264f4d800c', 'f99064baad017fb54f1ddf82bf6eb840bcd2c45db200c4a7939a22fcb082a7fa'],
  'res/values-ar/zad_dhikr_controls.xml': [null, 'ca1104fdfcdc3e3d4dccbe4543a243b725129d32dedad3f260b21acf04d9f7b5'],
  'res/values/zad_dhikr_controls.xml': [null, '9cedd562fabe44f661f89a735f9fece06502d1507238cd8e93f630cdd79875d8'],
  'res/xml/zad_adhkar_widget.xml': ['c631be5d586d36db1c1cc3137d49bbfc7637133761117f1dd157cdb6537421b2', 'f910ce7e4e97d354cda28addc4b3dea7fcb9926f9bdab06fe62f681ebdb34a1e'],
  'res/xml/zad_tasbih_widget.xml': ['b2ea3d7fc9b3aa1df2fcbc2c8b3618fef7e95d7dca88b57aeec7021b32898e07', 'e51fc7796478d031e0c8e8402fcfd149b3bb4f4e85deb8c8209ecfb331b28385'],
};
// Replaced by the rendered panel; a leftover would be a duplicate resource.
const retired = {
  'res/drawable/zad_tasbih_button.xml': ['a9ae9bba57e653ffa87d2272463fe550c1fc99befb2d2410c4e39e5dd4d65737', '5a1fd316c7d414c173bf3f29d8cfc65d9cf0af6c4aa26d5be105506e4e071092'],
  'res/drawable/zad_tasbih_panel.xml': ['ac422b901a8ce575307e14dbe63a9e974a1f74f6fbc87931996c6919b23f55b3', '94bfd0fbdbef2506697ccdffcf8bf3362dfa861e521416fc949f8d9c88c5d3bd'],
};

function sync(wrapper, check = false) {
  const root = path.resolve(wrapper, 'android/app/src/main');
  const manifest = normalized(path.join(root, 'AndroidManifest.xml'));
  const {pkg} = wrapperJava.locate(root);
  for (const provider of ['ZadAdhkarWidget', 'ZadTasbihWidget']) {
    if (!manifest.includes(provider + '"')) throw new Error('Missing widget registration: ' + provider);
  }
  const changes = [];
  for (const [file, baselines] of Object.entries(accepted)) {
    const target = wrapperJava.target(root, file, pkg);
    const original = normalized(path.join(source, file));
    const java = file.endsWith('.java');
    // A wrapper under its own namespace may also have renamed the widgets'
    // action names, not only the package line: both are the same source.
    const canon = text => java && text !== null ? text.replaceAll(pkg, wrapperJava.reference) : text;
    const content = java ? original.replaceAll(wrapperJava.reference, pkg) : original;
    const current = fs.existsSync(target) ? normalized(target) : null;
    if (current !== null && hash(canon(current)) === hash(canon(content))) continue;
    const canonical = canon(current);
    if (!baselines.includes(canonical === null ? null : hash(canonical))) {
      throw new Error('Unexpected wrapper revision, no changes made: ' + file);
    }
    changes.push({ target, content });
  }
  for (const [file, baselines] of Object.entries(retired)) {
    const target = path.join(root, file);
    if (!fs.existsSync(target)) continue;
    if (!baselines.includes(hash(normalized(target)))) {
      throw new Error('Unexpected wrapper revision, no changes made: ' + file);
    }
    changes.push({ target, content: null });
  }
  if (!check) {
    for (const { target, content } of changes) {
      if (content === null) { fs.unlinkSync(target); continue; }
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
module.exports = { sync, retired };
