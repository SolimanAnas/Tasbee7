/* Node-level tests for js/quran/tasmee-align.js, the word alignment used by
 * the Tasmee' Pro panel on quran.html (js/quran/tasmee-pro-v2.js).
 *
 * Run: node tests/node/tasmee-align.test.cjs   (exits non-zero on failure)
 */
"use strict";
const assert = require("node:assert");
const path = require("node:path");
const A = require("../../js/quran/tasmee-align.js");
const QURAN = require(path.join(__dirname, "../../data/quran.json"));

let passed = 0;
function t(name, fn) {
  fn();
  passed++;
  console.log("✓ " + name);
}

// Page words as the panel sees them: data/quran.json prefixes the basmala to
// ayah 1 of every surah but al-Fatiha, and pause marks are not recited.
function words(surah, from, to) {
  const out = [];
  QURAN.filter(
    (v) => v.surah === surah && v.ayah >= from && v.ayah <= to,
  ).forEach((v) => {
    let ws = v.text_uthmani.split(/\s+/).filter(Boolean);
    if (v.ayah === 1 && surah !== 1) ws = ws.slice(4);
    ws.map(A.prepare)
      .filter((w) => w.norm)
      .forEach((w) => out.push(w));
  });
  return out;
}

const FATIHA = words(1, 2, 7);
const BAQARA = words(2, 1, 5);

t("normalisation strips diacritics and keeps every letter", () => {
  assert.strictEqual(A.norm("ٱلرَّحْمَٰنِ"), "الرحمن");
  assert.strictEqual(A.norm("ٱلصِّرَٰطَ"), "الصرط");
  assert.strictEqual(A.norm("مَٰلِكِ"), "ملك");
  assert.strictEqual(A.norm("يُؤْمِنُونَ"), "يومنون");
  assert.strictEqual(A.norm("ٱلصَّلَوٰةَ"), "الصلوه");
  assert.strictEqual(A.norm("عربي ابتثجحخ"), "عربي ابتثجحخ", "letters survive");
});

t("dagger alef gives a second spelling the recogniser can match", () => {
  assert.deepStrictEqual(A.prepare("ٱلْعَٰلَمِينَ"), {
    norm: "العلمين",
    alt: "العالمين",
  });
  assert.strictEqual(
    A.prepare("لِلَّهِ").alt,
    "",
    "no second spelling without a dagger alef",
  );
});

t("a clean recitation of al-Fatiha 2-4 advances word by word", () => {
  const r = A.align(
    "الحمد لله رب العالمين الرحمن الرحيم مالك يوم الدين".split(" "),
    FATIHA,
    0,
  );
  assert.strictEqual(r.ptr, 9);
  assert.deepStrictEqual(r.missed, []);
  assert.strictEqual(r.matched, 9);
});

t("an overlapping window does not double-count words already matched", () => {
  const first = A.align("الحمد لله رب".split(" "), FATIHA, 0);
  assert.strictEqual(first.ptr, 3);
  const second = A.align(
    "الحمد لله رب العالمين الرحمن".split(" "),
    FATIHA,
    first.ptr,
  );
  assert.strictEqual(second.ptr, 5);
  assert.deepStrictEqual(second.missed, []);
});

t("a skipped word is reported as missed", () => {
  // «ريب» skipped in al-Baqara 2
  const r = A.align("الم ذلك الكتاب لا فيه هدى للمتقين".split(" "), BAQARA, 0);
  assert.strictEqual(r.ptr, 8);
  assert.deepStrictEqual(r.missed, [4]);
});

t("short words never trigger a skip", () => {
  // «لا» appears further on; a stray «لا» must not jump the pointer
  const r = A.align(["لا"], BAQARA, 1);
  assert.strictEqual(r.ptr, 1);
  assert.deepStrictEqual(r.missed, []);
});

t("noise and unrelated words leave the pointer in place", () => {
  const r = A.align("السلام عليكم ورحمة".split(" "), FATIHA, 0);
  assert.strictEqual(r.ptr, 0);
  assert.strictEqual(r.matched, 0);
});

t("fused and split words from the recogniser still match", () => {
  const fused = A.align(["الحمدلله", "رب"], FATIHA, 0);
  assert.strictEqual(fused.ptr, 3);
  const split = A.align(["ال", "حمد", "لله"], FATIHA, 0);
  assert.strictEqual(split.ptr, 2);
});

t(
  "one wrong letter on a long word is tolerated, on a short word it is not",
  () => {
    assert.ok(A.fuzzyEq("المستقيم", "المستقين"));
    assert.ok(!A.fuzzyEq("رب", "رد"));
  },
);

t("the pointer stops at the end of the page", () => {
  const all = FATIHA.map((w) => w.alt || w.norm);
  const r = A.align(all.concat(["امين"]), FATIHA, 0);
  assert.strictEqual(r.ptr, FATIHA.length);
});

console.log("\n" + passed + " tests passed");
