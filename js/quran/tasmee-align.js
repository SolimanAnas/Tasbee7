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
 *   TasmeeAlign.trimOverlap(spoken, recited)
 *     -> spoken without the words at its start that were already matched
 *   TasmeeAlign.locate(spoken, expected, ptr)
 *     -> { start, end, length, ambiguous } where the recitation is, or null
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

  function exactMatch(spoken, expected) {
    return !!expected && (spoken === expected.norm || spoken === expected.alt);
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

  // opts.confirmSkips: a skip is only taken when the next heard word matches
  // the word after the skipped ones. The live window often ends mid-phrase, so
  // an unconfirmed skip waits for the next window instead of counting a mistake.
  function align(spoken, expected, ptr, opts) {
    const lookahead = (opts && opts.lookahead) || LOOKAHEAD;
    const confirmSkips = !!(opts && opts.confirmSkips);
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
      let pending = false;
      for (
        let ahead = 1;
        ahead <= lookahead && p + ahead < expected.length;
        ahead++
      ) {
        if (!matches(tw, expected[p + ahead])) continue;
        if (confirmSkips && p + ahead + 1 < expected.length) {
          if (k + 1 >= words.length) {
            pending = true; // the next window will tell
            break;
          }
          if (!matches(words[k + 1], expected[p + ahead + 1])) continue;
        }
        for (let m = 0; m < ahead; m++) missed.push(p + m);
        p += ahead + 1;
        matched++;
        break;
      }
      if (pending) break;
    }
    return { ptr: p, missed, matched };
  }

  // The live window repeats the last few seconds, so its first words were
  // usually matched by the previous window. Find where the recited words
  // (the tail of what was already matched, oldest first) end inside the
  // window and keep only what comes after. Needs two words in a row to agree,
  // or one long word at the very end of the recited tail, so a short common
  // word cannot cut the window by accident.
  function trimOverlap(spoken, recited) {
    const words = (spoken || []).filter((w) => norm(w));
    const tail = recited || [];
    if (!words.length || !tail.length) return words;
    const n = words.map(norm);
    const last = tail[tail.length - 1];
    const prev = tail.length > 1 ? tail[tail.length - 2] : null;
    for (let k = n.length - 1; k >= 0; k--) {
      if (!matches(n[k], last)) continue;
      const confirmed =
        (k > 0 && prev && matches(n[k - 1], prev)) ||
        (n[k].length >= 4 && k === n.length - 1);
      if (confirmed) return words.slice(k + 1);
    }
    return words;
  }

  // Where on the page is the reciter? Finds the longest run of heard words
  // that match consecutive page words (from any heard word, at any page
  // word). Returns the run as page indices [start, end), or null when no run
  // reaches minRun. A run found more than once (a repeated phrase, common in
  // sūrat al-Qamar or ar-Raḥmān) is marked ambiguous unless one copy starts
  // at or after the pointer and is the nearest to it.
  function locate(spoken, expected, ptr, opts) {
    const minRun = (opts && opts.minRun) || 3;
    const n = (spoken || []).map(norm).filter(Boolean);
    const from = Math.max(0, ptr | 0);
    const match = opts && opts.exact ? exactMatch : matches;
    let best = 0;
    let hits = [];
    for (let k = 0; k < n.length; k++) {
      for (let s = 0; s < expected.length; s++) {
        let L = 0;
        while (
          k + L < n.length &&
          s + L < expected.length &&
          match(n[k + L], expected[s + L])
        )
          L++;
        if (L < minRun || L < best) continue;
        if (L > best) {
          best = L;
          hits = [];
        }
        if (!hits.includes(s)) hits.push(s);
      }
    }
    if (!best) return null;
    let start = hits[0];
    let ambiguous = hits.length > 1;
    if (ambiguous) {
      const ahead = hits.filter((s) => s >= from).sort((a, b) => a - b);
      if (ahead.length) {
        start = ahead[0];
        ambiguous = ahead.length > 1 && ahead[0] !== from;
      }
    }
    return { start, end: start + best, length: best, ambiguous };
  }

  // ── Live following by letter alignment ─────────────────────────────
  //
  // The recogniser hears the last few seconds again and again, splits and
  // fuses words, writes the plain spelling where the mushaf has the Uthmani
  // one (الصلاة / الصلوة) and gets a letter or a short word wrong now and
  // then. Matching word by word breaks on each of those. Here the heard
  // letters are aligned with the page letters around the pointer (spaces
  // ignored, Smith-Waterman local alignment), so the place is decided by
  // every letter in the window at once.

  // After norm(): letters that are written in one spelling and not the other,
  // or stretched in recitation. Leaving one out costs little.
  const SOFT = "اوي";
  // Letters the recogniser confuses with each other.
  const NEAR = ["تط", "سصث", "ذزظضد", "قك", "حهخ", "عا", "غع"];
  const NEAR_OF = {};
  NEAR.forEach((g) => {
    for (const c of g) NEAR_OF[c] = (NEAR_OF[c] || "") + g;
  });

  const S_EXACT = 2;
  const S_NEAR = 0.5;
  const S_WRONG = -1.2;
  function gap(ch) {
    return SOFT.includes(ch) ? 0.35 : 1.1;
  }
  function sub(a, b) {
    if (a === b) return S_EXACT;
    if (NEAR_OF[a] && NEAR_OF[a].includes(b)) return S_NEAR;
    return S_WRONG;
  }

  // heard: string of letters. exp: array of {ch, w} (letter, word index).
  // Returns every local maximum end column with its score, best first.
  function dp(heard, exp) {
    const m = heard.length;
    const n = exp.length;
    const W = n + 1;
    const S = new Float32Array((m + 1) * W);
    const T = new Uint8Array((m + 1) * W); // 0 stop, 1 diag, 2 heard extra, 3 page letter missing
    let best = 0;
    // best score ending at each page column (any heard row), and its row
    const colBest = new Float32Array(W);
    const colRow = new Int32Array(W);
    for (let i = 1; i <= m; i++) {
      const h = heard[i - 1];
      const gh = gap(h);
      const row = i * W;
      const up = (i - 1) * W;
      for (let j = 1; j <= n; j++) {
        const e = exp[j - 1].ch;
        let s = 0;
        let t = 0;
        const d = S[up + j - 1] + sub(h, e);
        if (d > s) {
          s = d;
          t = 1;
        }
        const u = S[up + j] - gh;
        if (u > s) {
          s = u;
          t = 2;
        }
        const l = S[row + j - 1] - gap(e);
        if (l > s) {
          s = l;
          t = 3;
        }
        S[row + j] = s;
        T[row + j] = t;
        // later rows win ties: the newest letters matter most
        if (s >= colBest[j] && s > 0) {
          colBest[j] = s;
          colRow[j] = i;
        }
        if (s > best) best = s;
      }
    }
    return { S, T, W, best, colBest, colRow };
  }

  // Walk back from (i, j) and sum up what each page word got: letters heard
  // as written (exact), heard as another letter (near; of those, wrong when
  // the recogniser does not confuse the two), and missing; hi0..hi1 are the
  // heard letters given to the word.
  function blank() {
    return { exact: 0, near: 0, wrong: 0, missing: 0, hi0: -1, hi1: -1 };
  }
  function trace(r, heard, exp, i, j) {
    const per = {};
    const endI = i;
    const endJ = j;
    while (i > 0 && j > 0) {
      const t = r.T[i * r.W + j];
      if (t === 0) break;
      if (t === 1) {
        const x = exp[j - 1];
        const p = (per[x.w] = per[x.w] || blank());
        const h = heard[i - 1];
        if (h === x.ch) p.exact++;
        else {
          p.near++;
          if (!(NEAR_OF[h] && NEAR_OF[h].includes(x.ch))) p.wrong++;
        }
        p.hi0 = i - 1;
        if (p.hi1 < 0) p.hi1 = i - 1;
        i--;
        j--;
      } else if (t === 2) {
        i--;
      } else {
        const x = exp[j - 1];
        const p = (per[x.w] = per[x.w] || blank());
        p.missing++;
        j--;
      }
    }
    return {
      per,
      startI: i,
      endI,
      startJ: j, // page letters before this column are outside the match
      endJ,
    };
  }

  // Page words -> letter array. words[k] is {norm, alt}; index is k + offset.
  function pageLetters(words, from, to, offset) {
    const exp = [];
    const span = {}; // word -> [firstLetter, lastLetter + 1]
    for (let k = from; k < to; k++) {
      const w = words[k];
      const s = (w && w.norm) || "";
      if (!s) continue;
      span[k + offset] = [exp.length, exp.length + s.length];
      for (const ch of s) exp.push({ ch, w: k + offset });
    }
    return { exp, span };
  }

  function heardLetters(spoken) {
    return (spoken || []).map(norm).join("").replace(/\s+/g, "");
  }

  // Best region in [from, to), with refrain handling: when the same phrase is
  // on the page more than once, the copy nearest the pointer wins; when that
  // is still a tie the result is marked ambiguous.
  function bestRegion(heard, words, from, to, ptr, offset) {
    const { exp, span } = pageLetters(words, from, to, offset);
    if (!exp.length || !heard.length) return null;
    const r = dp(heard, exp);
    if (r.best <= 0) return null;
    // candidate ends: columns within 8% of the best score
    const floor = r.best * 0.92;
    const cands = [];
    for (let j = 1; j <= exp.length; j++) {
      if (r.colBest[j] < floor) continue;
      // keep only the peak of each run of neighbouring columns
      if (j < exp.length && r.colBest[j + 1] >= r.colBest[j]) continue;
      cands.push(j);
    }
    const regions = cands.map((j) => {
      const tr = trace(r, heard, exp, r.colRow[j], j);
      tr.score = r.colBest[j];
      tr.firstWord = exp[tr.startJ] ? exp[tr.startJ].w : exp[j - 1].w;
      tr.lastWord = exp[j - 1].w;
      return tr;
    });
    // distinct places (regions that do not overlap)
    const places = [];
    regions
      .sort((a, b) => b.score - a.score)
      .forEach((g) => {
        if (
          !places.some(
            (p) => g.firstWord <= p.lastWord && g.lastWord >= p.firstWord,
          )
        )
          places.push(g);
      });
    const dist = (g) =>
      g.lastWord < ptr - 1
        ? ptr - g.lastWord + 50
        : Math.abs(g.firstWord - ptr);
    places.sort((a, b) => dist(a) - dist(b) || b.score - a.score);
    const pick = places[0];
    pick.places = places.length;
    pick.span = span;
    pick.bestScore = r.best;
    return pick;
  }

  // How each word in a region was heard.
  //   heard   : most of its letters came through (or, for the word the window
  //             ends in, its opening letters: the reciter is still saying it)
  //   unclear : the recogniser wrote something else in its place
  //   skipped : nothing was heard for it
  function grade(reg, k, atEnd) {
    const p = reg.per[k];
    const s = reg.span[k];
    if (!s) return "none";
    const len = s[1] - s[0];
    if (!p) return "skipped";
    const got = p.exact + p.near;
    if (
      p.exact >= Math.max(1, Math.ceil(len * 0.5)) ||
      (len <= 2 && got === len)
    )
      return "heard";
    if (atEnd && p.exact >= Math.min(3, len) && p.exact >= len * 0.45)
      return "heard";
    // letters borrowed from a neighbour do not make a word heard
    if (got === 0 || p.missing >= len * 0.6) return "skipped";
    return "unclear";
  }

  // Follow the reciter from ptr with one window of heard words.
  //   opts.back     : words recited just before index 0 (previous page), oldest first
  //   opts.starting : nothing followed yet: the reciter may begin anywhere,
  //                   and the words before that place are not mistakes
  //   opts.wide     : search the whole page first (lost for a while)
  //   opts.seenSkips: pendingSkips of the previous window
  //   opts.seenJump : pendingJump of the previous window
  // Returns { ptr, missed, context, matched, found, lost, jumped,
  // pendingSkips, pendingJump }. Skips and jumps wait for the next window to
  // agree before they are taken, so one misheard window cannot cost a mistake
  // or move the place.
  function follow(spoken, words, ptr, opts) {
    const o = opts || {};
    const back = o.back || [];
    const p0 = Math.max(0, Math.min(ptr | 0, words.length));
    const out = {
      ptr: p0,
      missed: [],
      context: [],
      matched: 0,
      found: false,
      lost: false,
      jumped: false,
      pendingSkips: [],
      pendingJump: null,
      seen: [],
      wrong: [],
      unclear: {},
      corrected: [],
    };
    const heard = heardLetters(spoken);
    const heardWords = o.starting ? new Set((spoken || []).map(norm)) : null;
    // A slow reciter's windows can fall between two words, or hear one
    // word unclearly: a new place proposed just before is kept for a few
    // windows instead of being forgotten.
    function keepJump() {
      const j = o.seenJump;
      if (j && (j.age || 0) < 3)
        out.pendingJump = { ...j, age: (j.age || 0) + 1 };
    }
    if (heard.length < 2 || !words.length) {
      keepJump();
      return out;
    }

    const all = back.concat(words);
    const offset = -back.length;

    // Enough agreement to trust a place: a few exact letters for a short
    // window, about half of what was heard for a longer one. A whole-page
    // search asks for more, as a short phrase can match anywhere.
    function trusted(reg, wide) {
      if (!reg) return false;
      let exact = 0;
      for (const k in reg.per) exact += reg.per[k].exact;
      const need = Math.max(
        wide ? 8 : 4,
        Math.min(
          wide ? 14 : 10,
          Math.ceil(heard.length * (wide ? 0.55 : 0.45)),
        ),
      );
      // A chance run of matching letters in another surah must not
      // bootstrap a session, even if the absolute exact-letter count is high.
      // Check both sides, so a short partial match cannot win just because
      // an unrelated window is long. First acquisition also needs whole
      // words, not just similar letters; allow clipped words after locking.
      if (exact < need) return false;
      if (
        exact < (o.starting ? 0.6 : 0.63) * heard.length ||
        exact < 0.7 * (reg.endJ - reg.startJ)
      )
        return false;
      if (!heardWords) return true;
      let anchored = 0;
      for (let k = Math.max(p0, reg.firstWord); k <= reg.lastWord; k++) {
        const w = words[k];
        const p = reg.per[k];
        if (!w || !p || p.exact < w.norm.length - 1 || w.norm.length < 3)
          continue;
        if (!heardWords.has(w.norm) && !(w.alt && heardWords.has(w.alt)))
          continue;
        // the word the reciter began with, or the one right after a short
        // first word (like «عمّ»), is enough on its own
        if (k === p0 || (k === p0 + 1 && shortStart())) return true;
        if (++anchored >= 2) return true;
      }
      return false;
    }
    // The word at the pointer is short and was heard whole, as a word.
    function shortStart() {
      const w = words[p0];
      return !!w && w.norm.length < 3 && heardWords.has(w.norm);
    }
    function graded(reg) {
      const endedAtNewest = reg.endI >= heard.length - 1;
      const g = {};
      let lastHeard = -1;
      for (let k = Math.max(reg.firstWord, 0); k <= reg.lastWord; k++) {
        g[k] = grade(reg, k, k === reg.lastWord && endedAtNewest);
        if (g[k] === "heard") lastHeard = k;
      }
      reg.gradeOf = g;
      reg.lastHeard = lastHeard;
      return reg;
    }

    let reg = null;
    if (!o.wide) {
      const r = bestRegion(
        heard,
        all,
        Math.max(0, p0 - offset - (o.behind || 12)),
        Math.min(all.length, p0 - offset + (o.ahead || 28)),
        p0,
        offset,
      );
      if (trusted(r, false)) reg = graded(r);
    }
    // Lost around the pointer: look at the whole page. Taken only when one
    // place on the page stands out (a refrain heard alone is not enough).
    if (!reg) {
      const r = bestRegion(heard, all, 0, all.length, p0, offset);
      if (!trusted(r, true)) {
        out.lost = heard.length >= 8;
        keepJump();
        return out;
      }
      if (r.places > 1) {
        keepJump();
        return out; // the same words are in more than one place
      }
      reg = graded(r);
    }
    out.found = true;
    if (reg.lastHeard < p0) {
      checkWords(reg, {}); // repeating what was already recited
      keepJump();
      return out;
    }

    // The region starts after the pointer: a jump forward, or, at the start,
    // the place the reciter chose to begin. A word or two at the very start
    // of the window are just garbled.
    let start = Math.max(reg.firstWord, 0);
    if (start > p0 && start - p0 <= 2 && reg.startI > 2 && !o.starting)
      start = p0;
    for (let k = Math.max(reg.firstWord, 0); k <= reg.lastWord; k++)
      if (reg.gradeOf[k] === "heard") out.seen.push(k);
    // The words between the pointer and this window were already heard (or
    // found missing) in earlier windows and have since slid out of the
    // window: carry on from here instead of treating it as a jump.
    const seenHeard = o.seenHeard || [];
    const seenSkips = o.seenSkips || [];
    let caught = start > p0 && !o.starting;
    for (let k = p0; caught && k < start; k++)
      if (!seenHeard.includes(k) && !seenSkips.includes(k)) caught = false;
    if (caught) {
      for (let k = p0; k < start; k++)
        if (!seenHeard.includes(k) && (words[k].norm || "").length >= 3)
          out.missed.push(k);
    } else if (start > p0) {
      // A new place is taken when the next window goes on from it: at least
      // one more word heard after it. Three heard words are needed to propose
      // it, so a single (possibly misheard) word cannot move the place.
      let solid = 0;
      for (let k = start; k <= reg.lastHeard; k++)
        if (reg.gradeOf[k] === "heard") solid++;
      const prev = o.seenJump;
      const same =
        prev &&
        reg.firstWord <= prev.last + 2 &&
        reg.lastHeard >= prev.last - 1;
      // At the very start no mistake is at stake, so a place heard the same
      // way twice is enough.
      const goesOn =
        same && (reg.lastHeard > prev.last || (o.starting && solid >= 2));
      if (!goesOn) {
        if (same) out.pendingJump = { start: prev.start, last: prev.last };
        else if (solid >= 3 || (o.starting && solid >= 2))
          out.pendingJump = { start, last: reg.lastHeard };
        else keepJump();
        return out;
      }
      start = Math.max(p0, Math.min(prev.start, start));
      // words an earlier window heard were recited, whatever the pointer did
      for (let k = p0; k < start; k++)
        if (o.starting) out.context.push(k);
        else if (!seenHeard.includes(k)) out.missed.push(k);
      out.jumped = true;
    }

    // Walk from the pointer: a skipped run is a mistake only when two heard
    // words follow it and it has three letters or more (the recogniser drops
    // short particles like «في» by itself), and two windows agree.
    // a word heard in an earlier window counts, even if this one missed it
    const gradeOf = {};
    for (let k = p0; k <= reg.lastWord; k++) {
      const g = reg.gradeOf[k] || "skipped";
      gradeOf[k] = g === "skipped" && seenHeard.includes(k) ? "unclear" : g;
    }
    const lastHeard = reg.lastHeard;
    let newPtr = Math.max(p0, start);
    for (let k = newPtr; k <= lastHeard; ) {
      const g = gradeOf[k] || "skipped";
      if (g !== "skipped") {
        if (g === "heard") out.matched++;
        k++;
        newPtr = k;
        continue;
      }
      let e = k;
      let letters = 0;
      while (e <= lastHeard && (gradeOf[e] || "skipped") === "skipped") {
        const s = reg.span[e];
        letters += s ? s[1] - s[0] : 0;
        e++;
      }
      let after = 0;
      for (let q = e; q <= lastHeard && after < 2; q++)
        if (gradeOf[q] === "heard") after++;
      // near the end of the page, the words that are left are enough
      if (after < Math.min(2, words.length - e) || e >= words.length) break;
      if (letters >= 3) {
        let again = true;
        for (let q = k; q < e; q++) if (!seenSkips.includes(q)) again = false;
        if (!again) {
          for (let q = k; q < e; q++) out.pendingSkips.push(q);
          break;
        }
        // Something was said there, just not these words: a wrong word,
        // not a skipped one.
        const said = between(k, e);
        if (said.length >= Math.max(2, letters * 0.5))
          for (let q = k; q < e; q++) out.wrong.push({ i: q, heard: said });
        else for (let q = k; q < e; q++) out.missed.push(q);
      }
      k = e;
      newPtr = e;
    }
    out.ptr = Math.min(newPtr, words.length);
    checkWords(reg, gradeOf);
    return out;

    // Heard letters between the words before k and from e on.
    function between(k, e) {
      const a = reg.per[k - 1];
      const b = reg.per[e];
      if (!a || !b || a.hi1 < 0 || b.hi0 < 0) return "";
      return heard.slice(a.hi1 + 1, b.hi0);
    }

    // A word recited wrongly: a word of three letters or more between two
    // heard words, whose letters were mostly heard as other letters (not
    // ones the recogniser mixes up), and what was heard is not close to the
    // word. Taken once a second window hears the same thing. Words behind
    // the pointer are checked as well: the pointer has usually moved past
    // the word by the time the second window comes. A word already counted
    // as a mistake that is now heard clearly was said again correctly.
    function checkWords(reg, gradeOf) {
      const seenUnclear = o.seenUnclear || {};
      const flagged = o.flagged || [];
      const g = (k) => gradeOf[k] || reg.gradeOf[k];
      const from = Math.max(0, reg.firstWord + 1, p0 - (o.behind || 12));
      for (let k = from; k < reg.lastHeard; k++) {
        const w = words[k];
        const p = reg.per[k];
        const sp = reg.span[k];
        if (!w || !sp || !p) continue;
        const len = sp[1] - sp[0];
        if (flagged.includes(k)) {
          if (
            k < p0 &&
            g(k) === "heard" &&
            p.exact >= len - 1 &&
            (g(k - 1) === "heard" || g(k + 1) === "heard")
          )
            out.corrected.push(k);
          continue;
        }
        if (len < 3 || g(k) !== "unclear") continue;
        if (g(k - 1) !== "heard" || g(k + 1) !== "heard") continue;
        const good = p.exact + p.near - p.wrong;
        if (good >= len * 0.5 || p.wrong + p.missing < 2) continue;
        const said = p.hi0 >= 0 ? heard.slice(p.hi0, p.hi1 + 1) : "";
        if (said.length < 2 || matches(said, w)) continue;
        out.unclear[k] = said;
        if (seenUnclear[k] !== undefined) out.wrong.push({ i: k, heard: said });
      }
    }
  }

  const api = {
    norm,
    altNorm,
    prepare,
    fuzzyEq,
    align,
    trimOverlap,
    locate,
    follow,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else global.TasmeeAlign = api;
})(typeof self !== "undefined" ? self : this);
