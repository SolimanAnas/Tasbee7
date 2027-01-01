// CI guard for the translations of Hisn al-Muslim, the Forty Nawawi and the Forty Qudsi
// (assets/book-tr/<book>/<lang>.json): every entry belongs to a real text and names its
// published source, and every Quran passage is the translation in data/translations, word
// for word. Prints what each language is missing (the page shows a note there).
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DIR = path.join(ROOT, "assets", "book-tr");
const LANGS = ["tr", "ckb", "ur", "hi", "bn", "id", "fr", "es", "ml", "fa"];
const RTL = ["ckb", "ur", "fa"];
const read = (file) =>
  JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8"));
const squash = (text) => text.replace(/\s+/g, " ").trim();

const chapters = read("assets/hisn-matn.json").hadiths;
const books = {
  hisn: chapters.flatMap((chapter) =>
    chapter.blocks.filter((b) => b.head).map((b) => b.head.n),
  ),
  nawawi: read("assets/hadith/nawawi40-matn.json").hadiths.map((h) => h.n),
  qudsi: read("assets/hadith/qudsi40-matn.json").hadiths.map((h) => h.n),
};
// The passages of Hisn al-Muslim that are Quran: every language gives them in full.
const PASSAGES = {
  4: ["3:190-200"],
  70: ["112:1-4", "113:1-5", "114:1-6"],
  71: ["2:255"],
  75: ["2:255"],
  76: ["112:1-4", "113:1-5", "114:1-6"],
  99: ["112:1-4", "113:1-5", "114:1-6"],
  100: ["2:255"],
  101: ["2:285-286"],
  135: ["57:3"],
};

const quran = {};
for (const file of fs.readdirSync(path.join(ROOT, "data", "translations"))) {
  const lang = file.split(".")[0];
  quran[lang === "ku" ? "ckb" : lang] = path.join("data", "translations", file);
}

const problems = [];
const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
for (const [book, numbers] of Object.entries(books)) {
  const files = fs.readdirSync(path.join(DIR, book)).sort();
  for (const lang of LANGS)
    if (!files.includes(`${lang}.json`)) problems.push(`${book}/${lang}: none`);
  for (const file of files) {
    const lang = path.basename(file, ".json");
    const data = read(path.join("assets", "book-tr", book, file));
    const fail = (message) => problems.push(`${book}/${lang}: ${message}`);

    if (!LANGS.includes(lang) || data.lang !== lang)
      fail(`"lang" is ${data.lang}`);
    if (data.dir !== (RTL.includes(lang) ? "rtl" : "ltr"))
      fail(`"dir" is ${data.dir}`);
    if (!data.name || !data.near) fail('"name" or "near" is missing');
    if (!sw.includes(`"./assets/book-tr/${book}/${file}"`))
      fail("not in OPTIONAL_ASSETS in sw.js");

    const used = new Set();
    for (const [n, entry] of Object.entries(data.entries)) {
      if (!numbers.includes(+n)) fail(`${n} is not in the book`);
      if (!entry.text || entry.text !== entry.text.trim())
        fail(`${n} is empty or has spaces around it`);
      if (/<\/?[a-z]|&[a-z]+;|\uFFFD/i.test(entry.text))
        fail(`${n} has markup or broken characters`);
      if (!Array.isArray(entry.from) || !entry.from.length)
        fail(`${n} names no source`);
      for (const key of entry.from || []) {
        used.add(key);
        if (!data.sources[key]) fail(`${n} names no known source: ${key}`);
      }
    }
    for (const key of Object.keys(data.sources))
      if (!used.has(key)) fail(`no entry uses the source ${key}`);

    if (book === "hisn") {
      const surahs = read(quran[lang]).surahs;
      for (const [n, passages] of Object.entries(PASSAGES)) {
        const text = squash((data.entries[n] || { text: "" }).text);
        for (const passage of passages) {
          const [, surah, first, last] = /(\d+):(\d+)(?:-(\d+))?/.exec(passage);
          if (!text.includes(`[${passage}]`)) fail(`${n} lacks [${passage}]`);
          for (let ayah = +first; ayah <= +(last || first); ayah++)
            if (!text.includes(squash(surahs[surah - 1][ayah - 1])))
              fail(`${n} differs from the translation of ${surah}:${ayah}`);
        }
      }
    }
    const missing = numbers.filter((n) => !data.entries[n]);
    const near = Object.values(data.entries).filter((e) => e.near).length;
    console.log(
      `${book}/${lang}: ${numbers.length - missing.length}/${numbers.length}, ${near} in close wording${missing.length ? `, none for ${missing.join(", ")}` : ""}`,
    );
  }
}

if (problems.length) {
  console.error(`✗ ${problems.length} problem(s) in assets/book-tr:`);
  problems.forEach((problem) => console.error("  " + problem));
  process.exit(1);
}
console.log("✓ Book translations are complete and sourced.");
