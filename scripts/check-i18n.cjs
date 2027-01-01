// CI guard: the locale dictionaries must expose identical key sets.
// Catches the drift the README warns about (a key added to ar/en but
// forgotten in another language silently falls back or renders the raw key),
// and text that lost a {placeholder} or a tag, is empty, or is in the wrong script.
// Run: node scripts/check-i18n.cjs
const path = require('path');
const { pathToFileURL } = require('url');

const LOCALES = ['ar', 'en', 'tr', 'ckb', 'ur', 'hi', 'bn', 'id', 'fr', 'es', 'ml', 'fa'];

// Letters that must not appear in a language's own text.
const ARABIC = /[\u0620-\u064A\u066E-\u06D3]/;
const DEVANAGARI = /[\u0900-\u0963\u0966-\u097F]/; // not the danda, which Bengali shares
const BENGALI = /[\u0980-\u09FF]/;
const MALAYALAM = /[\u0D00-\u0D7F]/;
const ARABIC_YEH_KAF = /[\u064A\u0643]/; // ي ك, where Persian writes ی ک
const FOREIGN = {
  hi: [ARABIC, BENGALI, MALAYALAM],
  bn: [ARABIC, DEVANAGARI, MALAYALAM],
  id: [ARABIC, DEVANAGARI, BENGALI, MALAYALAM],
  fr: [ARABIC, DEVANAGARI, BENGALI, MALAYALAM],
  es: [ARABIC, DEVANAGARI, BENGALI, MALAYALAM],
  ml: [ARABIC, DEVANAGARI, BENGALI],
  fa: [ARABIC_YEH_KAF, DEVANAGARI, BENGALI, MALAYALAM],
};
const found = (text, re) => (text.match(re) || []).sort().join(' ');

(async () => {
  const dicts = {};
  const text = {};
  for (const loc of LOCALES) {
    const url = pathToFileURL(path.resolve(__dirname, '..', 'js', 'i18n', loc + '.js'));
    text[loc] = (await import(url)).default;
    dicts[loc] = new Set(Object.keys(text[loc]));
  }

  // Union of all keys, then report what each locale is missing.
  const union = new Set();
  for (const loc of LOCALES) for (const k of dicts[loc]) union.add(k);

  let failed = false;
  for (const loc of LOCALES) {
    const missing = [...union].filter(k => !dicts[loc].has(k));
    if (missing.length) {
      failed = true;
      console.error(`✗ ${loc}.js missing ${missing.length} key(s):`);
      missing.forEach(k => console.error('    ' + k));
    }
  }

  // A translation must keep what the code fills in ({n}) and the markup around it.
  for (const loc of LOCALES) {
    for (const [key, value] of Object.entries(text[loc])) {
      const problems = [];
      if (typeof value !== 'string' || !value.trim()) problems.push('is empty');
      else if (text.en[key]) {
        const names = found(value, /\{\w+\}/g);
        // plural forms may drop the number, in Arabic's pattern or in English's
        if (names !== found(text.en[key], /\{\w+\}/g) && names !== found(text.ar[key] || '', /\{\w+\}/g)) problems.push(`placeholders: ${names || 'none'}`);
        const tags = found(value, /<\/?[a-z]+/gi);
        if (tags !== found(text.en[key], /<\/?[a-z]+/gi) && tags !== found(text.ar[key] || '', /<\/?[a-z]+/gi)) problems.push(`tags: ${tags || 'none'}`);
        if ((FOREIGN[loc] || []).some(re => re.test(value))) problems.push('letters of another script');
      }
      for (const p of problems) {
        failed = true;
        console.error(`✗ ${loc}.js '${key}' ${p}`);
      }
    }
  }

  // A key defined twice in one file is invisible to the set comparison above
  // (the later value silently wins) but fails ESLint's no-dupe-keys in CI.
  const fs = require('fs');
  for (const loc of LOCALES) {
    const src = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'i18n', loc + '.js'), 'utf8');
    const seen = new Map();
    src.split('\n').forEach((line, i) => {
      const m = line.match(/^\s*(['"]?)([\w-]+)\1\s*:/);
      if (!m) return;
      if (seen.has(m[2])) {
        failed = true;
        console.error(`✗ ${loc}.js defines '${m[2]}' twice (lines ${seen.get(m[2])} and ${i + 1})`);
      } else seen.set(m[2], i + 1);
    });
  }

  console.log(`Locales checked: ${LOCALES.join(', ')} — ${union.size} keys in union.`);
  if (failed) process.exit(1);
  console.log('✓ All locales have identical key sets, placeholders and markup.');
})();
