// Simulated live tasmee: the old live pipeline (fixed 1.5 s timer, 7 s window,
// word-by-word align) against the new one (back-to-back 5 s windows,
// TasmeeAlign.follow). A reciter is played over real mushaf pages with pauses
// and occasional skips; a recogniser drops, splits, fuses and mishears words
// and clips the words at the window edges. No audio or model is involved.
//
// Run: node scripts/tasmee-follow-sim.cjs
// Env: PAGES=1,2,3 RUNS=6 SKIP=0.02 SLOW=1 IPS=0.18 (inference s per audio s) WIN=5
"use strict";
const path = require("path");
const ROOT = path.join(__dirname, "..");
const A = require(path.join(ROOT, "js/quran/tasmee-align.js"));
const Q = require(path.join(ROOT, "data/quran.json"));
const PAGES = require(path.join(ROOT, "data/quran-pages.json")).pages;

// ── seeded random ───────────────────────────────────────────────
let seed = 1;
function rnd() {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
}
const pick = (a) => a[Math.floor(rnd() * a.length)];

function pageWords(p) {
  const [s0, a0] = PAGES[p - 1];
  const [s1, a1] = PAGES[p] || [115, 1];
  const out = [];
  for (const v of Q) {
    const after0 = v.surah > s0 || (v.surah === s0 && v.ayah >= a0);
    const before1 = v.surah < s1 || (v.surah === s1 && v.ayah < a1);
    if (!after0 || !before1) continue;
    let ws = v.text_uthmani.split(/\s+/).filter(Boolean);
    if (v.ayah === 1 && v.surah !== 1 && v.surah !== 9) ws = ws.slice(4);
    ws.forEach((raw, i) => {
      const pr = A.prepare(raw);
      if (!/[ء-ي]/.test(pr.norm)) return;
      out.push({
        raw,
        norm: pr.norm,
        alt: pr.alt,
        ayahEnd: i === ws.length - 1,
      });
    });
  }
  return out;
}

// What a recogniser writes for a page word: the plain spelling.
function spokenForm(w) {
  let s = w.alt || w.norm;
  s = s
    .replace(/^(ال|وال|فال|بال)?صلوه$/, "$1صلاه")
    .replace(/زكوه$/, "زكاه")
    .replace(/حيوه$/, "حياه");
  return s;
}

const LET = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي";
const NEAR = {
  ت: "ط",
  ط: "ت",
  س: "ص",
  ص: "س",
  ذ: "ز",
  ز: "ذ",
  ض: "د",
  ق: "ك",
  ك: "ق",
  ح: "ه",
  ه: "ح",
  ع: "ا",
  ث: "س",
};
function garble(s, n) {
  const a = [...s];
  for (let k = 0; k < n; k++) {
    const i = Math.floor(rnd() * a.length);
    const r = rnd();
    if (r < 0.5) a[i] = NEAR[a[i]] || pick([...LET]);
    else if (r < 0.75) a.splice(i, 1);
    else a.splice(i, 0, pick([...LET]));
  }
  return a.join("");
}

// One recitation: timings, reciter skips, and how the recogniser hears each word.
function recite(words, cfg) {
  let t = 0.6;
  const items = [];
  words.forEach((w, i) => {
    const skip = rnd() < cfg.reciterSkip && i > 3 && w.norm.length >= 3;
    const len = w.norm.length;
    const dur = (0.22 + 0.085 * len) * (0.8 + rnd() * 0.6) * cfg.slow;
    const it = { i, skip, start: t, end: t, form: spokenForm(w) };
    if (!skip) {
      it.end = t + dur;
      t = it.end + 0.05;
    }
    if (w.ayahEnd) t += 0.5 + rnd() * 0.9; // breath at the end of an ayah
    // the recogniser's habit for this word (mostly stable between windows)
    const r = rnd();
    const short = len <= 2;
    if (r < (short ? 0.07 : 0.03)) it.asr = { drop: true };
    else if (r < 0.1)
      it.asr = { sub: garble(it.form, 1 + (rnd() < 0.4 ? 1 : 0)) };
    else if (r < 0.13)
      it.asr = { sub: pick(words).norm }; // a different word
    else if (r < 0.17) it.asr = { fuse: true };
    else if (r < 0.19 && it.form.startsWith("ال")) it.asr = { split: true };
    items.push(it);
  });
  return { items, total: t + 0.5 };
}

// Transcript of the audio between t0 and t1.
function hear(rec, t0, t1, cfg) {
  const out = [];
  let fuse = false;
  for (const it of rec.items) {
    if (it.skip || it.end <= t0 || it.start >= t1) continue;
    const d = it.end - it.start;
    const inside = (Math.min(it.end, t1) - Math.max(it.start, t0)) / d;
    let s = it.form;
    let a = it.asr;
    if (a && rnd() < cfg.unstable) a = null; // this window heard it right
    if (!a && rnd() < cfg.unstable * 0.1) a = { sub: garble(s, 1) };
    if (a && a.drop) continue;
    if (a && a.sub) s = a.sub;
    if (it.start < t0) {
      if (inside < 0.5) continue;
      s = s.slice(Math.round(s.length * (1 - inside)));
    }
    if (it.end > t1) {
      if (inside < 0.3) continue;
      s = s.slice(0, Math.max(1, Math.round(s.length * inside)));
    }
    if (fuse && out.length) out[out.length - 1] += s;
    else if (a && a.split) out.push(s.slice(0, 2), s.slice(2));
    else out.push(s);
    fuse = !!(a && a.fuse);
  }
  return out;
}

// ── the two pipelines ───────────────────────────────────────────
function oldPipe(words) {
  const st = { ptr: 0, heard: 0, stall: 0, missed: new Set(), revealAt: {} };
  st.onWindow = (spoken, now) => {
    const recited = words.slice(Math.max(0, st.ptr - 12), st.ptr);
    const fresh = A.trimOverlap(spoken, recited);
    const r = A.align(fresh, words, st.ptr, { confirmSkips: true });
    if (r.ptr > st.ptr) {
      for (let i = st.ptr; i < r.ptr; i++) {
        st.revealAt[i] = now;
        if (r.missed.includes(i)) st.missed.add(i);
      }
      st.ptr = r.ptr;
      st.heard += r.matched;
      st.stall = 0;
      return;
    }
    if (fresh.length >= 3) st.stall++;
    if (st.heard === 0 || st.stall >= 2) {
      const starting = st.heard === 0;
      const loc = A.locate(spoken, words, st.ptr, { minRun: starting ? 3 : 4 });
      if (!loc || loc.ambiguous || loc.end <= st.ptr) return;
      for (let i = st.ptr; i < loc.end; i++) {
        st.revealAt[i] = now;
        if (i < loc.start && !starting) st.missed.add(i);
      }
      st.ptr = loc.end;
      st.heard += loc.length;
      st.stall = 0;
    }
  };
  return st;
}

function newPipe(words) {
  const st = {
    ptr: 0,
    heard: 0,
    stall: 0,
    missed: new Set(),
    revealAt: {},
    pend: new Set(),
    seen: new Set(),
  };
  st.onWindow = (spoken, now) => {
    const r = A.follow(spoken, words, st.ptr, {
      starting: st.heard === 0,
      wide: st.stall >= 2,
      seenSkips: [...st.pend],
      seenHeard: [...st.seen],
      seenJump: st.jump,
      seenUnclear: st.unclear,
      flagged: [...st.missed],
    });
    st.unclear = r.unclear || {};
    // words said wrongly count as mistakes too; a corrected one no longer does
    for (const m of r.wrong || [])
      if (m.i < Math.max(st.ptr, r.ptr)) st.missed.add(m.i);
    for (const k of r.corrected || []) st.missed.delete(k);
    for (const k of r.pendingSkips) st.pend.add(k);
    for (const k of r.seen) if (k >= st.ptr) st.seen.add(k);
    st.jump = r.pendingJump;
    if (r.lost) st.stall++;
    else if (r.found) st.stall = 0;
    if (r.ptr > st.ptr) {
      for (let i = st.ptr; i < r.ptr; i++) {
        st.revealAt[i] = now;
        if (r.missed.includes(i)) st.missed.add(i);
      }
      st.ptr = r.ptr;
      st.heard += Math.max(1, r.matched);
      for (const k of [...st.pend]) if (k < st.ptr) st.pend.delete(k);
      for (const k of [...st.seen]) if (k < st.ptr) st.seen.delete(k);
    }
  };
  return st;
}

// Scheduling: old = fixed 1.5 s ticks, 7 s window, busy ticks dropped.
// new = next window as soon as the last result is back, shorter window.
function run(pipe, rec, cfg, sched) {
  const infer = (w) => cfg.inferBase + cfg.inferPerSec * w;
  let busyUntil = 0;
  let lastEnd = 0;
  const events = [];
  if (sched.mode === "tick") {
    for (let t = sched.tick; t < rec.total + 3; t += sched.tick) {
      if (t < 1.2 + 0.0) continue;
      if (t < busyUntil) continue; // worker busy: tick dropped
      const w = Math.min(sched.window, t);
      const done = t + infer(w);
      busyUntil = done;
      events.push({ at: done, t0: t - w, t1: t });
    }
  } else {
    let t = 1.0;
    while (t < rec.total + 3) {
      const w = Math.min(sched.window, t);
      const done = t + infer(w);
      events.push({ at: done, t0: t - w, t1: t });
      lastEnd = t;
      t = Math.max(done, lastEnd + sched.minNew);
    }
  }
  for (const e of events) pipe.onWindow(hear(rec, e.t0, e.t1, cfg), e.at);
}

function score(words, rec, st) {
  let ok = 0,
    falseMiss = 0,
    trueMiss = 0,
    caught = 0,
    never = 0,
    early = 0;
  const lags = [];
  rec.items.forEach((it) => {
    if (it.skip) {
      trueMiss++;
      if (st.missed.has(it.i)) caught++;
      else if (process.env.DEBUG && st.name === "new")
        console.log(
          "uncaught",
          words[it.i].norm,
          it.i in st.revealAt,
          words
            .slice(Math.max(0, it.i - 2), it.i + 3)
            .map((w) => w.norm)
            .join(" "),
        );
      return;
    }
    if (!(it.i in st.revealAt)) {
      never++;
      if (process.env.DEBUG2 && st.name === "new")
        console.log(
          "never",
          it.i,
          words.length,
          words
            .slice(Math.max(0, it.i - 3), it.i + 2)
            .map((w) => w.norm)
            .join(" "),
        );
      return;
    }
    if (st.missed.has(it.i)) falseMiss++;
    else ok++;
    if (st.revealAt[it.i] < it.start) {
      early = (early || 0) + 1;
      if (process.env.DEBUG3 && st.name === "new")
        console.log(
          "early",
          it.i,
          (it.start - st.revealAt[it.i]).toFixed(2),
          words
            .slice(Math.max(0, it.i - 3), it.i + 2)
            .map((w) => w.norm)
            .join(" "),
        );
    }
    lags.push(st.revealAt[it.i] - it.end);
  });
  lags.sort((a, b) => a - b);
  const mean = lags.reduce((a, b) => a + b, 0) / (lags.length || 1);
  return {
    early,
    n: words.length,
    ok,
    falseMiss,
    never,
    trueMiss,
    caught,
    mean,
    p90: lags[Math.floor(lags.length * 0.9)] || 0,
    lags,
  };
}

function main() {
  const pages = (
    process.env.PAGES ||
    "1,2,3,50,106,250,293,377,404,500,529,531,532,560,582,600"
  )
    .split(",")
    .map(Number);
  const runs = +(process.env.RUNS || 6);
  const cfgBase = {
    reciterSkip: +(process.env.SKIP || 0.02),
    slow: +(process.env.SLOW || 1),
    unstable: 0.3,
    inferBase: 0.08,
    inferPerSec: +(process.env.IPS || 0.18),
  };
  const oldS = { mode: "tick", tick: 1.5, window: 7 };
  const newS = {
    mode: "chain",
    window: +(process.env.WIN || 5),
    minNew: +(process.env.MINNEW || 0.3),
  };
  const tot = { old: [], new: [] };
  for (const p of pages) {
    const words = pageWords(p);
    for (let k = 0; k < runs; k++) {
      seed = p * 1000 + k + 7;
      const rec = recite(words, cfgBase);
      for (const [name, mk, sch] of [
        ["old", oldPipe, oldS],
        ["new", newPipe, newS],
      ]) {
        seed = p * 7777 + k * 13 + 1; // same ASR randomness stream for both
        const st = mk(words);
        st.name = name;
        run(st, rec, cfgBase, sch);
        tot[name].push(score(words, rec, st));
      }
    }
  }
  for (const name of ["old", "new"]) {
    const a = tot[name];
    const sum = (f) => a.reduce((s, x) => s + x[f], 0);
    const lags = a.flatMap((x) => x.lags).sort((x, y) => x - y);
    const recited = sum("n") - sum("trueMiss");
    console.log(
      name.padEnd(4),
      "followed",
      ((sum("ok") / recited) * 100).toFixed(1) + "%",
      "| false mistakes",
      sum("falseMiss"),
      "(" + ((sum("falseMiss") / recited) * 100).toFixed(1) + "%)",
      "| never shown",
      sum("never"),
      "| shown early",
      sum("early"),
      "| real skips caught",
      sum("caught") + "/" + sum("trueMiss"),
      "| lag mean",
      (lags.reduce((s, x) => s + x, 0) / lags.length).toFixed(2) + "s",
      "median",
      lags[Math.floor(lags.length / 2)].toFixed(2) + "s",
      "p90",
      lags[Math.floor(lags.length * 0.9)].toFixed(2) + "s",
    );
  }
}
// Run as a script; required, it lends the two pipelines and the scoring to
// other harnesses (a replay of real recordings through the real model).
if (require.main === module) main();
else module.exports = { oldPipe, newPipe, score, pageWords };
