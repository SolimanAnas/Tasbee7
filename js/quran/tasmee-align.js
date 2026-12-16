/* TasmeeAlign: word-by-word alignment for the Tasmee' Pro panel (quran.html).
 *
 * DOM-free so it can be unit-tested in Node. Loaded by js/quran/tasmee-pro-v2.js
 * (classic script, defines the global TasmeeAlign; also CommonJS for tests).
 *
 * The recogniser hears a sliding window of the last few seconds, so every
 * transcript is aligned from the CURRENT pointer: words already matched, or
 * noise, fail against the expected word and are skipped; new words advance it.
 *
 *   TasmeeAlign.prepare("ٱلْعَٰلَمِينَ")        -> { norm: "العلمين", alt: "العالمين" }
 *   TasmeeAlign.align(["الحمد", "لله"], expected, ptr)
 *     -> { ptr, missed: [indices skipped], matched: words matched }
 */
/* global module */
(function (global) {
  "use strict";

  // Diacritics, Quranic annotation and tatweel only. \u escapes on purpose: a
  // literal RTL character class is easy to corrupt into a range that eats letters.
  const DIACS = /[ً-ٰٟـۖ-ۜ۟-۪ۨ-ࣰۭ-ࣿ﻿​-‍]/g;
  const PUNCT = /[،؛؟۔.,;:!?()[\]{}«»"'٠-٩۝]/g;

  function letters(s) {
    return s
      .replace(/[أإآٱا]/g, "ا") // alef forms
      .replace(/ى/g, "ي") // alef maqsura -> ya
      .replace(/ؤ/g, "و") // waw hamza -> waw
      .replace(/ئ/g, "ي") // ya hamza -> ya
      .replace(/ء/g, "") // lone hamza
      .replace(/ة/g, "ه"); // ta marbuta -> ha
  }

  // Mushaf word -> plain letters. Same mapping as _v2Norm in tasmee-pro-v2.js.
  function norm(w) {
    return letters(
      String(w || "")
        .replace(DIACS, "")
        .replace(PUNCT, ""),
    ).trim();
  }

  // The dagger alef (U+0670) is often a spoken alef: «ٱلْعَٰلَمِينَ» is heard and
  // transcribed as «العالمين». Keep it as a full alef for the second spelling.
  function altNorm(w) {
    return norm(String(w || "").replace(/ٰ/g, "ا"));
  }

  function prepare(word) {
    const n = norm(word);
    const a = altNorm(word);
    return { norm: n, alt: a !== n ? a : "" };
  }

  // Same tolerance the panel has always used: prefixes for words longer than
  // 3 letters, and one edit for words longer than 3 letters.
  function fuzzyEq(a, b) {
    if (a === b) return true;
    if (!a || !b) return false;
    if (a.length > 3 && (a.startsWith(b) || b.startsWith(a))) return true;
    if (Math.abs(a.length - b.length) > 2) return false;
    if (Math.min(a.length, b.length) <= 3) return false;
    let i = 0;
    let j = 0;
    let edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        i++;
        j++;
        continue;
      }
      if (++edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else {
        i++;
        j++;
      }
    }
    return edits + (a.length - i) + (b.length - j) <= 1;
  }

  function matches(spoken, exp) {
    if (!exp) return false;
    return fuzzyEq(spoken, exp.norm) || (!!exp.alt && fuzzyEq(spoken, exp.alt));
  }

  function joined(a, b) {
    if (!a || !b) return null;
    return {
      norm: a.norm + b.norm,
      alt: (a.alt || a.norm) + (b.alt || b.norm),
    };
  }

  const LOOKAHEAD = 3;
  // A skip is only trusted on a word long enough not to match by accident:
  // short words like «من» or «في» recur every few words.
  const MIN_SKIP_LEN = 3;

  function align(spoken, expected, ptr, opts) {
    const lookahead = (opts && opts.lookahead) || LOOKAHEAD;
    let p = Math.max(0, ptr | 0);
    const missed = [];
    let matched = 0;
    const words = (spoken || []).map(norm).filter(Boolean);

    for (let k = 0; k < words.length && p < expected.length; k++) {
      const tw = words[k];
      // the recogniser fused two words: «الحمدلله» for «الحمد لله». Checked first
      // because the prefix rule would otherwise accept it as the first word alone.
      const longest = Math.max(
        expected[p].norm.length,
        (expected[p].alt || "").length,
      );
      if (
        tw.length > longest + 1 &&
        matches(tw, joined(expected[p], expected[p + 1]))
      ) {
        p += 2;
        matched += 2;
        continue;
      }
      if (matches(tw, expected[p])) {
        p++;
        matched++;
        continue;
      }
      // the recogniser split one word: «ال» + «رحمن»
      if (k + 1 < words.length && matches(tw + words[k + 1], expected[p])) {
        p++;
        matched++;
        k++;
        continue;
      }
      if (tw.length < MIN_SKIP_LEN) continue;
      for (
        let ahead = 1;
        ahead <= lookahead && p + ahead < expected.length;
        ahead++
      ) {
        if (matches(tw, expected[p + ahead])) {
          for (let m = 0; m < ahead; m++) missed.push(p + m);
          p += ahead + 1;
          matched++;
          break;
        }
      }
    }
    return { ptr: p, missed, matched };
  }

  const api = { norm, altNorm, prepare, fuzzyEq, align };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else global.TasmeeAlign = api;
})(typeof self !== "undefined" ? self : this);
