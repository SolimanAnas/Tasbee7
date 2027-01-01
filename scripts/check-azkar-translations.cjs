// CI guard for the meanings of the adhkar and ruqyah (assets/azkar-tr/<lang>.json):
// every entry belongs to a real dhikr and names its source, every narrator line of the
// Arabic data is covered, and every Quran passage is the published translation in
// data/translations, word for word. Prints what each language is missing (the page shows a note there).
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DIR = path.join(ROOT, "assets", "azkar-tr");
const read = (file) =>
  JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8"));
const squash = (text) => text.replace(/\s+/g, " ").trim();

const lists = {
  ...read("assets/azkar.json"),
  salah: read("assets/salah.json"),
  sleeping: read("assets/sleeping-zikr.json"),
};
const keys = new Set();
const narrators = new Set();
for (const [list, entries] of Object.entries(lists)) {
  for (const entry of entries) {
    keys.add(`${list}:${entry.id}`);
    if (entry.source) narrators.add(entry.source);
  }
}

const quran = {};
const quranDir = path.join(ROOT, "data", "translations");
for (const file of fs.readdirSync(quranDir)) {
  const lang = file.split(".")[0];
  quran[lang === "ku" ? "ckb" : lang] = path.join("data", "translations", file);
}

const problems = [];
for (const file of fs.readdirSync(DIR).sort()) {
  const lang = path.basename(file, ".json");
  const data = read(path.join("assets", "azkar-tr", file));
  const fail = (message) => problems.push(`${lang}: ${message}`);

  if (data.lang !== lang) fail(`"lang" is ${data.lang}`);
  if (!["ltr", "rtl"].includes(data.dir)) fail(`"dir" is ${data.dir}`);
  if (!data.name) fail('"name" is missing');
  for (const line of narrators)
    if (!data.narrated[line]) fail(`no narrator line for «${line}»`);
  if (!data.entries) continue; // English: its meanings are in the Arabic data files

  const surahs = quran[lang] ? read(quran[lang]).surahs : null;
  for (const [key, entry] of Object.entries(data.entries)) {
    if (!keys.has(key)) fail(`${key} is not a dhikr`);
    if (!entry.text || !entry.text.trim()) fail(`${key} is empty`);
    if (entry.from === "six-books")
      fail(`${key} has unverified translation permissions`);
    if (entry.from !== "app" && !data.sources[entry.from])
      fail(`${key} names no known source`);
    if (entry.near && !data.near)
      fail(`${key} is marked as close wording but "near" is missing`);

    const passages = [...entry.text.matchAll(/\[(\d+):(\d+)(?:-(\d+))?\]/g)];
    if (entry.from === "quran" && !passages.length)
      fail(`${key} has no Quran reference`);
    if (!surahs) continue;
    for (const [, surah, first, last] of passages) {
      for (let ayah = +first; ayah <= +(last || first); ayah++) {
        const published = squash(surahs[surah - 1][ayah - 1]);
        if (!squash(entry.text).includes(published))
          fail(`${key} differs from the translation of ${surah}:${ayah}`);
      }
    }
  }
  const missing = [...keys].filter((key) => !data.entries[key]);
  console.log(
    `${lang}: ${keys.size - missing.length}/${keys.size}${missing.length ? `, none for ${missing.join(", ")}` : ""}`,
  );
}

if (problems.length) {
  console.error(`✗ ${problems.length} problem(s) in assets/azkar-tr:`);
  problems.forEach((problem) => console.error("  " + problem));
  process.exit(1);
}
console.log("✓ Adhkar translations are complete and sourced.");
