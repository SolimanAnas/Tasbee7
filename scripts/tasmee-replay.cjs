// Replay real recitations through the real speech model, window by window,
// with the live tasmee pipeline exactly as the page schedules it.
// Downloads the Quran model from the app's model host and surah recordings
// with word timings from quran.com, and runs the worker's own mel and CTC code
// (js/tarteel-worker.js) on onnxruntime-node, one thread. Not part of the app.
//
// Needs ffmpeg and onnxruntime-node:
//   npm i --no-save --no-package-lock onnxruntime-node
//   node scripts/tasmee-replay.cjs
// Env: RECITERS=7,6,9 (quran.com recitation ids) PAGE_LIST=3,50
//      PHONE_FACTOR=10 (a phone is taken as this many times slower) SHOW=1
//      WIN=3.5 (live window, s) MINNEW=0.3 (new audio before the next window)
//      VARIANTS=clean,noisy,skip,sub  clean and phone-like recordings, and the
//        same recording with words cut out (skip) or swapped for a word from
//        elsewhere on the page (sub), so mistakes are real recitation mistakes
//      TRANSCRIPTS=file.json  keeps every window's transcript and model time;
//        OFFLINE=1 replays from that file only (no model, no downloads), so the
//        follow logic can be changed and measured again on the same windows
//      ALIGN=path/to/tasmee-align.js  the follow code to measure
"use strict";
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const OFFLINE = !!process.env.OFFLINE;
const ort = OFFLINE ? null : require("onnxruntime-node");
const ROOT = path.join(__dirname, "..");
const SIM = require(path.join(ROOT, "scripts/tasmee-follow-sim.cjs"));
const A = require(
  path.resolve(
    process.env.ALIGN || path.join(ROOT, "js/quran/tasmee-align.js"),
  ),
);
const K = require(path.join(ROOT, "js/khatira.js"));
const Q = require(path.join(ROOT, "data/quran.json"));
const PAGES = require(path.join(ROOT, "data/quran-pages.json")).pages;

const SR = 16000;
const CH = 1024 / SR; // the page's ScriptProcessor chunk
const WIN = +(process.env.WIN || 3.5);
const MINNEW = +(process.env.MINNEW || 0.3);
const VARIANTS = (process.env.VARIANTS || "clean,noisy,skip,sub").split(",");
const TFILE = process.env.TRANSCRIPTS || "";
const F = +(process.env.PHONE_FACTOR || 10); // phone ms = runner ms × F
const RECITERS = (process.env.RECITERS || "7,6,9").split(",").map(Number);
const PAGE_LIST = (process.env.PAGE_LIST || "3,50,250,300,377,450,529,582")
  .split(",")
  .map(Number);
const MODEL_URL =
  "https://pub-cc0cb21aa3184d36978638448759d480.r2.dev/fastconformer_quran_int8.onnx";
const VOCAB_URL =
  "https://pub-cc0cb21aa3184d36978638448759d480.r2.dev/fastconformer_quran_vocab.json";
const CACHE = path.join(require("os").tmpdir(), "tasmee-replay");
fs.mkdirSync(CACHE, { recursive: true });

// ── the worker's own mel + CTC code, loaded as is ──────────────────
function loadWorker() {
  let src = fs.readFileSync(path.join(ROOT, "js/tarteel-worker.js"), "utf8");
  src = src.replace(/^import[\s\S]*?from "\.\/tasmee-models\.js";\n/m, "");
  src = src.replace(/^import .*\n/m, "");
  src = src.replace("ort.env.wasm.numThreads = 1;", "");
  src +=
    "\nreturn { transcribe, setModel(s, v) { session = s; vocab = v; blankId = v.length - 1; } };";
  const self = {
    location: { href: "http://local/js/w.js" },
    postMessage() {},
    addEventListener() {},
  };

  return new Function(
    "ort",
    "self",
    "MODELS",
    "ORDER",
    "MODEL_CACHE",
    "modelKey",
    "vocabKey",
    src,
  )(
    ort,
    self,
    {},
    [],
    "",
    () => "",
    () => "",
  );
}

async function fetchTo(url, file) {
  if (fs.existsSync(file)) return file;
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + " " + r.status);
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  return file;
}

// ── a page of one surah, its words and their times in the recording ─
function pageAyahs(p) {
  const [s0, a0] = PAGES[p - 1];
  const [s1, a1] = PAGES[p] || [115, 1];
  return Q.filter(
    (v) =>
      (v.surah > s0 || (v.surah === s0 && v.ayah >= a0)) &&
      (v.surah < s1 || (v.surah === s1 && v.ayah < a1)),
  );
}

async function clip(reciter, p, noisy) {
  if (OFFLINE) return null;
  const ayahs = pageAyahs(p);
  const surah = ayahs[0].surah;
  if (ayahs.some((v) => v.surah !== surah)) return null;
  const metaFile = path.join(CACHE, `meta-${reciter}-${surah}.json`);
  await fetchTo(
    `https://api.qurancdn.com/api/qdc/audio/reciters/${reciter}/audio_files?chapter=${surah}&segments=true`,
    metaFile,
  );
  const meta = K.parseMeta(JSON.parse(fs.readFileSync(metaFile, "utf8")));
  const words = SIM.pageWords(p);
  const first = meta.verses[ayahs[0].ayah];
  const last = meta.verses[ayahs[ayahs.length - 1].ayah];
  const t0 = Math.max(0, first.from / 1000 - 0.4);
  const t1 = last.to / 1000 + 0.6;
  // times of each page word, relative to the clip
  const items = [];
  let wi = 0;
  for (const v of ayahs) {
    let ws = v.text_uthmani.split(/\s+/).filter(Boolean);
    if (v.ayah === 1 && v.surah !== 1 && v.surah !== 9) ws = ws.slice(4);
    const tokens = K.wordsOf(ws.join(" "));
    const times = K.wordTimes(tokens, meta.verses[v.ayah]);
    const kept = ws.filter((raw) => /[ء-ي]/.test(A.prepare(raw).norm));
    if (kept.length !== tokens.length) return null;
    times.forEach((tm) => {
      items.push({
        i: wi++,
        start: tm.a / 1000 - t0,
        end: tm.b / 1000 - t0,
        skip: false,
      });
    });
  }
  if (items.length !== words.length) return null;
  const raw = path.join(CACHE, `pcm-${reciter}-${p}.f32`);
  if (!fs.existsSync(raw))
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-ss",
      String(t0),
      "-to",
      String(t1),
      "-i",
      meta.url,
      "-ac",
      "1",
      "-ar",
      String(SR),
      "-f",
      "f32le",
      raw,
    ]);
  const buf = fs.readFileSync(raw);
  let audio = new Float32Array(
    buf.buffer,
    buf.byteOffset,
    buf.length / 4,
  ).slice();
  if (noisy) audio = degrade(audio);
  return { words, audio, rec: { total: audio.length / SR, items } };
}

// A phone in a room: thinner sound and steady background noise at ~18 dB SNR.
function degrade(a) {
  let seed = 9;
  const rnd = () =>
    (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  let rms = 0;
  for (const x of a) rms += x * x;
  rms = Math.sqrt(rms / a.length);
  const nAmp = rms / Math.pow(10, 18 / 20);
  const out = new Float32Array(a.length);
  let lp = 0,
    hp = 0,
    prev = 0;
  for (let i = 0; i < a.length; i++) {
    lp += 0.45 * (a[i] - lp); // ~4.5 kHz low-pass
    hp = 0.97 * (hp + lp - prev); // ~80 Hz high-pass
    prev = lp;
    const g = (rnd() + rnd() + rnd() - 1.5) * 2;
    out[i] = hp + g * nAmp;
  }
  return out;
}

// ── recitation mistakes made in the audio itself ────────────────────
// Every ~14th long enough word (not in the first words of the page, never two
// close together) is cut out (skip) or replaced by the sound of a different
// word from elsewhere on the page (sub). The word's own timings come from
// quran.com, so the edit lands on the word, give or take its edges.
function targets(c) {
  const out = [];
  let last = -99;
  c.words.forEach((w, i) => {
    if (i < 5 || i > c.words.length - 4 || w.norm.length < 3) return;
    if (i - last < 9) return;
    if ((i * 7 + c.words.length) % 14 >= 2) return;
    out.push(i);
    last = i;
  });
  return out;
}

function shared(a, b) {
  // letters of a that b also has, in order (LCS) / length of the longer
  const m = a.length;
  const n = b.length;
  const d = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] =
        a[i - 1] === b[j - 1]
          ? d[i - 1][j - 1] + 1
          : Math.max(d[i - 1][j], d[i][j - 1]);
  return d[m][n] / Math.max(m, n);
}

function inject(c, kind) {
  const items = c.rec.items;
  const tg = new Set(targets(c));
  const parts = [];
  const out = [];
  let shift = 0;
  let pos = 0; // seconds of source audio already copied
  const seg = (a, b) =>
    c.audio.subarray(
      Math.round(a * SR),
      Math.min(c.audio.length, Math.round(b * SR)),
    );
  for (const it of items) {
    const x = Object.assign({}, it, {
      start: it.start + shift,
      end: it.end + shift,
    });
    if (tg.has(it.i)) {
      parts.push(seg(pos, it.start));
      const len = it.end - it.start;
      if (kind === "skip") {
        x.skip = true;
        x.end = x.start;
        shift -= len;
      } else {
        // a word that sounds different, of about the same length, far away
        const me = c.words[it.i].norm;
        const donor = items.find(
          (d) =>
            Math.abs(d.i - it.i) > 12 &&
            c.words[d.i].norm.length >= 3 &&
            shared(c.words[d.i].norm, me) < 0.5 &&
            d.end - d.start > len * 0.6 &&
            d.end - d.start < len * 1.6,
        );
        if (!donor) {
          parts.push(seg(it.start, it.end));
          pos = it.end;
          out.push(x);
          continue;
        }
        const dl = donor.end - donor.start;
        parts.push(seg(donor.start, donor.end));
        x.sub = c.words[donor.i].norm;
        x.end = x.start + dl;
        shift += dl - len;
      }
      pos = it.end;
    }
    out.push(x);
  }
  parts.push(seg(pos, c.audio.length / SR));
  const total = parts.reduce((s, a) => s + a.length, 0);
  const audio = new Float32Array(total);
  let o = 0;
  for (const a of parts) {
    audio.set(a, o);
    o += a.length;
  }
  return {
    words: c.words,
    audio,
    rec: { total: total / SR, items: out },
  };
}

function windowAudio(audio, tEnd, w) {
  const end = Math.round(tEnd * SR);
  const start = Math.max(0, end - Math.round(w * SR));
  const out = new Float32Array(end - start);
  const have = audio.subarray(start, Math.min(end, audio.length));
  out.set(have);
  return { out, start, end };
}

const q = (t) => Math.floor(t / CH + 1e-9) * CH;

// The page's own handling of one window (_v2Follow in tasmee-pro-v2.js).
function livePipe(words) {
  const st = {
    ptr: 0,
    heard: 0,
    stall: 0,
    missed: new Set(),
    wrong: new Map(),
    flaggedAt: {},
    revealAt: {},
    f: { skips: [], seen: [], jump: null, unclear: {} },
  };
  st.onWindow = (spoken, now) => {
    const f = st.f;
    const r = A.follow(spoken, words, st.ptr, {
      starting: st.heard === 0,
      wide: st.stall >= 2,
      seenSkips: f.skips,
      seenHeard: f.seen,
      seenJump: f.jump,
      seenUnclear: f.unclear,
    });
    if (r.lost) st.stall++;
    else if (r.found) st.stall = 0;
    f.jump = r.pendingJump;
    r.pendingSkips.forEach((k) => f.skips.includes(k) || f.skips.push(k));
    r.seen.forEach((k) => k >= st.ptr && !f.seen.includes(k) && f.seen.push(k));
    if (r.unclear) f.unclear = r.unclear;
    // a word recited wrongly can be found after the pointer moved past it
    (r.wrong || []).forEach((m) => {
      const k = m.i;
      if (st.wrong.has(k) || st.missed.has(k)) return;
      st.wrong.set(k, m.heard);
      st.flaggedAt[k] = now;
    });
    (r.corrected || []).forEach((k) => {
      st.missed.delete(k);
      st.wrong.delete(k);
    });
    if (r.ptr <= st.ptr) return;
    for (let i = st.ptr; i < r.ptr; i++) {
      st.revealAt[i] = now;
      if (r.missed.includes(i)) {
        st.missed.add(i);
        st.flaggedAt[i] = now;
      }
    }
    st.ptr = r.ptr;
    st.heard += Math.max(1, r.matched);
    f.skips = f.skips.filter((k) => k >= r.ptr);
    f.seen = f.seen.filter((k) => k >= r.ptr);
  };
  return st;
}

function score(c, st) {
  const s = {
    n: 0,
    ok: 0,
    falseFlag: 0,
    never: 0,
    skips: 0,
    skipsCaught: 0,
    subs: 0,
    subsCaught: 0,
    subsAsWrong: 0,
    lags: [],
    flagLags: [],
    falseList: [],
  };
  const items = c.rec.items;
  items.forEach((it, idx) => {
    const flagged = st.missed.has(it.i) || st.wrong.has(it.i);
    if (it.skip || it.sub) {
      const next = items[idx + 1];
      if (it.skip) s.skips++;
      else s.subs++;
      if (flagged) {
        if (it.skip) s.skipsCaught++;
        else {
          s.subsCaught++;
          if (st.wrong.has(it.i)) s.subsAsWrong++;
        }
        const ref = it.skip ? (next ? next.end : it.end) : it.end;
        s.flagLags.push(st.flaggedAt[it.i] - ref);
      }
      return;
    }
    s.n++;
    if (!(it.i in st.revealAt)) {
      s.never++;
      return;
    }
    if (flagged) {
      s.falseFlag++;
      s.falseList.push(c.words[it.i].norm);
    } else s.ok++;
    s.lags.push(st.revealAt[it.i] - it.end);
  });
  return s;
}

const cache = { clips: {}, win: {} };
if (TFILE && fs.existsSync(TFILE))
  Object.assign(cache, JSON.parse(fs.readFileSync(TFILE, "utf8")));

async function replay(W, key, c, stats) {
  const st = livePipe(c.words);
  const total = c.rec.total + 3;
  let t = q(1.0) + CH;
  let lastEnd = 0;
  while (t < total) {
    let tq = q(t);
    while (tq - lastEnd < MINNEW - 1e-9) tq += CH;
    const wk = `${key}|${WIN}|${Math.round(tq * SR)}`;
    let hit = cache.win[wk];
    if (!hit) {
      if (OFFLINE) throw new Error("no transcript for " + wk);
      const { out } = windowAudio(c.audio, tq, Math.min(WIN, tq));
      const t0 = performance.now();
      const text = await W.transcribe(out);
      hit = cache.win[wk] = [text, Math.round(performance.now() - t0)];
    }
    const [text, ms] = hit;
    stats.ms += ms;
    stats.sec += Math.min(WIN, tq);
    stats.n++;
    const dur = (ms * F) / 1000;
    lastEnd = tq;
    const done = Math.max(t, tq) + dur;
    st.onWindow(text.split(/\s+/).filter(Boolean), done);
    if (process.env.SHOW && stats.shown++ < 40)
      console.log("  ", tq.toFixed(1), "|", text);
    t = done;
  }
  return score(c, st);
}

function line(name, a) {
  const sum = (f) => a.reduce((s, x) => s + x[f], 0);
  const lags = a.flatMap((x) => x.lags).sort((x, y) => x - y);
  const fl = a.flatMap((x) => x.flagLags).sort((x, y) => x - y);
  const med = (v) => (v.length ? v[Math.floor(v.length / 2)].toFixed(2) : "-");
  const p90 = (v) =>
    v.length ? v[Math.floor(v.length * 0.9)].toFixed(2) : "-";
  const parts = [
    name.padEnd(6),
    "followed " + ((sum("ok") / sum("n")) * 100).toFixed(1) + "%",
    "| false mistakes " + sum("falseFlag") + "/" + sum("n"),
    "| never shown " + sum("never"),
    "| lag median " + med(lags) + "s p90 " + p90(lags) + "s",
  ];
  if (sum("skips"))
    parts.push("| skips caught " + sum("skipsCaught") + "/" + sum("skips"));
  if (sum("subs"))
    parts.push(
      "| wrong words caught " +
        sum("subsCaught") +
        "/" +
        sum("subs") +
        " (named wrong " +
        sum("subsAsWrong") +
        ")",
    );
  if (fl.length)
    parts.push("| flagged after " + med(fl) + "s p90 " + p90(fl) + "s");
  return parts.join(" ");
}

(async () => {
  let W = null;
  if (!OFFLINE) {
    W = loadWorker();
    const model = await fetchTo(MODEL_URL, path.join(CACHE, "model.onnx"));
    const vocabObj = JSON.parse(
      fs.readFileSync(
        await fetchTo(VOCAB_URL, path.join(CACHE, "vocab.json")),
        "utf8",
      ),
    );
    const ids = Object.keys(vocabObj).map(Number);
    const vocab = new Array(Math.max(...ids) + 1).fill("");
    for (const id of ids) vocab[id] = vocabObj[id];
    const session = await ort.InferenceSession.create(model, {
      executionProviders: ["cpu"],
      intraOpNumThreads: 1,
      interOpNumThreads: 1,
      graphOptimizationLevel: "all",
    });
    W.setModel(session, vocab);
  }
  const all = {};
  for (const v of VARIANTS) {
    const tot = [];
    const stats = { ms: 0, sec: 0, n: 0, shown: 0 };
    for (const r of RECITERS)
      for (const p of PAGE_LIST) {
        const key = `${v}|${r}|${p}`;
        let c;
        if (OFFLINE) {
          if (!cache.clips[key]) continue;
          c = { words: SIM.pageWords(p), audio: null, rec: cache.clips[key] };
        } else {
          let base;
          try {
            base = await clip(r, p, v === "noisy");
          } catch (e) {
            console.log("skip", r, p, e.message);
            continue;
          }
          if (!base) {
            console.log("skip", r, p, "(words or surahs do not line up)");
            continue;
          }
          c = v === "skip" || v === "sub" ? inject(base, v) : base;
          cache.clips[key] = c.rec;
        }
        const s = await replay(W, key, c, stats);
        tot.push(s);
        if (process.env.LIST && s.falseList.length)
          console.log("  false", key, s.falseList.join(" "));
      }
    all[v] = tot;
    console.log(
      `== ${v}, window ${WIN} s, phone factor ${F}: ${stats.n} windows, runner ${(stats.ms / stats.sec / 1000).toFixed(3)} s per s of audio`,
    );
    console.log(line(v, tot));
  }
  if (TFILE && !OFFLINE) fs.writeFileSync(TFILE, JSON.stringify(cache));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
