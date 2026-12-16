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

// ── Live following: overlap, confirmed skips, finding the place ──────
const QAMAR = words(54, 7, 27); // mushaf page 529
const heard = (list) => list.map((w) => w.alt || w.norm);

t("the live window drops words already matched before aligning", () => {
  const window = heard(FATIHA.slice(0, 5)); // الحمد … الرحمن
  const fresh = A.trimOverlap(window, FATIHA.slice(0, 3));
  assert.deepStrictEqual(fresh, heard(FATIHA.slice(3, 5)));
  const r = A.align(fresh, FATIHA, 3);
  assert.strictEqual(r.ptr, 5);
});

t("a window with nothing recited yet is kept whole", () => {
  const window = heard(FATIHA.slice(0, 3));
  assert.deepStrictEqual(A.trimOverlap(window, []), window);
  assert.deepStrictEqual(
    A.trimOverlap(window, BAQARA.slice(0, 2)),
    window,
    "no overlap with what was recited",
  );
});

t("a repeated phrase is trimmed at its last copy in the window", () => {
  // the reciter repeated «رب العالمين» before going on
  const window = ["الحمد", "لله", "رب", "العالمين", "رب", "العالمين", "الرحمن"];
  assert.deepStrictEqual(A.trimOverlap(window, FATIHA.slice(0, 3)), [
    "العالمين",
    "رب",
    "العالمين",
    "الرحمن",
  ]);
  assert.deepStrictEqual(A.trimOverlap(window, FATIHA.slice(0, 4)), ["الرحمن"]);
});

t("an unconfirmed skip at the end of the live window waits", () => {
  // «ذلك» heard, then «الكتاب» skipped and «لا» … only «ريب» heard so far
  const live = A.align(["ريب"], BAQARA, 2, { confirmSkips: true });
  assert.strictEqual(live.ptr, 2, "no mistake counted yet");
  assert.deepStrictEqual(live.missed, []);
  const next = A.align(["ريب", "فيه"], BAQARA, 2, { confirmSkips: true });
  assert.strictEqual(next.ptr, 6);
  assert.deepStrictEqual(next.missed, [2, 3], "confirmed by the next word");
});

t("an unconfirmed lookahead hit is treated as noise", () => {
  const r = A.align(["ريب", "السلام"], BAQARA, 2, { confirmSkips: true });
  assert.strictEqual(r.ptr, 2);
  assert.deepStrictEqual(r.missed, []);
});

t("the reciter is found mid-page from a few words", () => {
  // start of al-Qamar 10: «فدعا ربه أني مغلوب فانتصر»
  const start = QAMAR.findIndex((w) => w.norm === "فدعا");
  assert.ok(start > 0);
  const loc = A.locate(heard(QAMAR.slice(start, start + 4)), QAMAR, 0);
  assert.strictEqual(loc.start, start);
  assert.strictEqual(loc.end, start + 4);
  assert.strictEqual(loc.ambiguous, false);
});

t("noise before the recitation does not stop it being found", () => {
  const start = QAMAR.findIndex((w) => w.norm === "فدعا");
  const spoken = ["السلام", "عليكم"].concat(
    heard(QAMAR.slice(start, start + 3)),
  );
  assert.strictEqual(A.locate(spoken, QAMAR, 0).start, start);
});

t("too few words to be sure find nothing", () => {
  const start = QAMAR.findIndex((w) => w.norm === "فدعا");
  assert.strictEqual(
    A.locate(heard(QAMAR.slice(start, start + 2)), QAMAR, 0),
    null,
  );
  assert.strictEqual(A.locate(["السلام", "عليكم", "ورحمه"], QAMAR, 0), null);
});

t("a phrase repeated on the page is ambiguous until it is unique", () => {
  // «فكيف كان عذابي ونذر» closes al-Qamar 16, 18 and 21
  const phrase = ["فكيف", "كان", "عذابي", "ونذر"];
  const copies = QAMAR.map((w, i) => (w.norm === "فكيف" ? i : -1)).filter(
    (i) => i >= 0,
  );
  assert.strictEqual(copies.length, 3);
  assert.strictEqual(A.locate(phrase, QAMAR, 0).ambiguous, true);
  assert.strictEqual(
    A.locate(phrase, QAMAR, copies[0] + 4).ambiguous,
    true,
    "two copies still ahead",
  );
  // the copy that starts at the pointer is the one being recited
  const here = A.locate(phrase, QAMAR, copies[1]);
  assert.strictEqual(here.ambiguous, false);
  assert.strictEqual(here.start, copies[1]);
  // with the words before it, the copy in ayah 18 is unique
  const lead = A.locate(["كذبت", "عاد"].concat(phrase), QAMAR, 0);
  assert.strictEqual(lead.ambiguous, false);
  assert.strictEqual(lead.start, copies[1] - 2);
});

console.log("\n" + passed + " tests passed");
