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

// ---- follow: letter-level alignment of a listening window --------------

// One window: words a..b-1 as a recogniser writes them.
const win = (list, a, b) => heard(list.slice(a, b));
// Run windows in order with the state the panel keeps between them.
function session(list, windows, start) {
  const st = { ptr: start || 0, heard: 0, pend: [], seen: [], jump: null };
  const missed = [];
  for (const w of windows) {
    const r = A.follow(w, list, st.ptr, {
      starting: st.heard === 0,
      seenSkips: st.pend,
      seenHeard: st.seen,
      seenJump: st.jump,
    });
    st.pend = st.pend.concat(r.pendingSkips);
    st.seen = st.seen.concat(r.seen);
    st.jump = r.pendingJump;
    missed.push(...r.missed);
    if (r.ptr > st.ptr) {
      st.heard += Math.max(1, r.matched);
      st.ptr = r.ptr;
      st.pend = st.pend.filter((k) => k >= st.ptr);
      st.seen = st.seen.filter((k) => k >= st.ptr);
    }
  }
  return { ptr: st.ptr, missed };
}

t("follow: a clean recitation moves word by word", () => {
  const r = A.follow(win(BAQARA, 0, 6), BAQARA, 0, { starting: true });
  assert.strictEqual(r.ptr, 6);
  assert.deepStrictEqual(r.missed, []);
});

t("follow: overlapping windows only move on", () => {
  const s = session(BAQARA, [
    win(BAQARA, 0, 5),
    win(BAQARA, 2, 8),
    win(BAQARA, 5, 11),
  ]);
  assert.strictEqual(s.ptr, 11);
  assert.deepStrictEqual(s.missed, []);
});

t("follow: a misheard word does not stop it", () => {
  const w = win(BAQARA, 0, 8);
  w[4] = "ريبا"; // «ريب» misheard
  w[6] = "هدا"; // «هدى» written plainly
  const r = A.follow(w, BAQARA, 0, { starting: true });
  assert.strictEqual(r.ptr, 8);
  assert.deepStrictEqual(r.missed, []);
});

t("follow: a word the recogniser dropped once is not a mistake", () => {
  const a = win(BAQARA, 0, 8);
  a.splice(5, 1); // «فيه» dropped in this window only
  const s = session(BAQARA, [a, win(BAQARA, 3, 10)]);
  assert.deepStrictEqual(s.missed, []);
  assert.ok(s.ptr >= 9);
});

t("follow: a skipped word is a mistake once two windows agree", () => {
  const skip = 7; // «للمتقين»
  const without = (a, b) =>
    heard(BAQARA.slice(a, b).filter((_, i) => a + i !== skip));
  const one = A.follow(without(0, 10), BAQARA, 0, { starting: true });
  assert.ok(one.ptr <= skip, "not passed on one window");
  assert.deepStrictEqual(one.pendingSkips, [skip]);
  const s = session(BAQARA, [without(0, 10), without(2, 12)]);
  assert.deepStrictEqual(s.missed, [skip]);
  assert.ok(s.ptr >= 11);
});

t("follow: words that slid out of the window are not mistakes", () => {
  // a slow phone: the next window starts after words the last one heard
  const s = session(BAQARA, [win(BAQARA, 0, 7), win(BAQARA, 6, 13)]);
  assert.deepStrictEqual(s.missed, []);
  assert.strictEqual(s.ptr, 13);
});

t(
  "follow: starting mid-page is found and nothing before it is a mistake",
  () => {
    const r = A.follow(win(BAQARA, 12, 20), BAQARA, 0, { starting: true });
    // proposed first, taken when the next window carries on from it
    const s = session(BAQARA, [win(BAQARA, 12, 20), win(BAQARA, 15, 23)]);
    assert.ok(r.ptr === 0 || r.ptr >= 19);
    assert.strictEqual(s.ptr, 23);
    assert.deepStrictEqual(s.missed, []);
  },
);

t("follow: one misheard word cannot move the place", () => {
  const r = A.follow(["يومنون"], BAQARA, 0, { starting: true });
  assert.strictEqual(r.ptr, 0);
});

t("follow: a refrain heard alone does not jump to another copy", () => {
  // «فكيف كان عذابي ونذر» closes al-Qamar 16, 18 and 21
  const first = QAMAR.findIndex((w) => w.norm === "فكيف");
  const r = A.follow(["فكيف", "كان", "عذابي", "ونذر"], QAMAR, 0, {
    wide: true,
  });
  assert.strictEqual(r.ptr, 0, "three copies: stay put");
  const here = A.follow(win(QAMAR, first - 3, first + 4), QAMAR, first - 3);
  assert.strictEqual(here.ptr, first + 4);
});

t("follow: the last words of the page are shown", () => {
  const n = FATIHA.length;
  const s = session(FATIHA, [win(FATIHA, 0, 8), win(FATIHA, 6, n)]);
  assert.strictEqual(s.ptr, n);
  assert.deepStrictEqual(s.missed, []);
});

t("Al-Fatiha windows cannot start Tasmee on Al-Imran page 50", () => {
  const alImran = words(3, 1, 9);
  const fatiha = heard(words(1, 1, 7));
  for (let start = 0; start < fatiha.length; start++) {
    for (
      let end = start + 1;
      end <= Math.min(start + 10, fatiha.length);
      end++
    ) {
      const spoken = fatiha.slice(start, end);
      const r = A.follow(spoken, alImran, 0, { starting: true });
      assert.strictEqual(r.ptr, 0, spoken.join(" "));
      assert.deepStrictEqual(r.missed, []);
      assert.strictEqual(r.pendingJump, null);
    }
  }
  const positive = A.follow(heard(alImran.slice(0, 8)), alImran, 0, {
    starting: true,
  });
  assert.strictEqual(positive.ptr, 8);
  assert.deepStrictEqual(positive.missed, []);
});

t("similar openings and phrases from other pages do not advance Tasmee", () => {
  const pages = require("../../data/quran-pages.json").pages;
  function pageWords(page) {
    const start = pages[page - 1].join(":");
    const stop = pages[page].join(":");
    const verseKey = (v) => [v.surah, v.ayah].join(":");
    return QURAN.slice(
      QURAN.findIndex((v) => verseKey(v) === start),
      QURAN.findIndex((v) => verseKey(v) === stop),
    ).flatMap((v) => words(v.surah, v.ayah, v.ayah));
  }

  for (const [page, transcript] of [
    [2, "الم الله لا الاه الا هو الحي القيوم"],
    [396, "هدي للناس وانزل الفرقان ان الذين كفروا بايات"],
    [50, "العالمين ام يقولون افترياه بل هو الحق من"],
    [415, "الا هو الحي القيوم نزل عليك الكتاب بالحق"],
    [529, "يعلم ما يلج في الارض وما يخرج منها"],
    [596, "قل هو الله احد الله الصمد لم يلد"],
  ]) {
    for (const ptr of [0, 7]) {
      const r = A.follow(transcript.split(" "), pageWords(page), ptr, {
        starting: ptr === 0,
      });
      assert.strictEqual(r.ptr, ptr, "page " + page + ": " + transcript);
      assert.deepStrictEqual(r.missed, []);
    }
  }
});

console.log("\n" + passed + " tests passed");
