// Replay real recitations through the real speech model, window by window,
// with the old and the new live tasmee pipelines (scripts/tasmee-follow-sim.cjs).
// Downloads the Quran model from the app's model host and surah recordings
// with word timings from quran.com, and runs the worker's own mel and CTC code
// (js/tarteel-worker.js) on onnxruntime-node, one thread. Not part of the app.
//
// Needs ffmpeg and onnxruntime-node:
//   npm i --no-save --no-package-lock onnxruntime-node
//   node scripts/tasmee-replay.cjs
// Env: RECITERS=7,6,9 (quran.com recitation ids) PAGE_LIST=3,50
//      PHONE_FACTOR=10 (a phone is taken as this many times slower) SHOW=1
"use strict";
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const ort = require("onnxruntime-node");
const ROOT = path.join(__dirname, "..");
const SIM = require(path.join(ROOT, "scripts/tasmee-follow-sim.cjs"));
const K = require(path.join(ROOT, "js/khatira.js"));
const Q = require(path.join(ROOT, "data/quran.json"));
const PAGES = require(path.join(ROOT, "data/quran-pages.json")).pages;

const SR = 16000;
const CH = 4096 / SR; // ScriptProcessor chunk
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
    const kept = ws.filter((raw) =>
      /[ء-ي]/.test(
        require(path.join(ROOT, "js/quran/tasmee-align.js")).prepare(raw).norm,
      ),
    );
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

function windowAudio(audio, tEnd, w) {
  const end = Math.round(tEnd * SR);
  const start = Math.max(0, end - Math.round(w * SR));
  const out = new Float32Array(end - start);
  const have = audio.subarray(start, Math.min(end, audio.length));
  out.set(have);
  return out;
}

const q = (t) => Math.floor(t / CH + 1e-9) * CH;

async function runPipe(W, name, c, stats) {
  const st = name === "old" ? SIM.oldPipe(c.words) : SIM.newPipe(c.words);
  st.name = name;
  const total = c.rec.total + 3;
  const say = async (tq, w) => {
    const a = windowAudio(c.audio, tq, w);
    const t = performance.now();
    const text = await W.transcribe(a);
    const ms = performance.now() - t;
    stats.ms += ms;
    stats.sec += a.length / SR;
    stats.n++;
    return { text, dur: (ms * F) / 1000 };
  };
  if (name === "old") {
    let busyUntil = 0;
    for (let t = 1.5; t < total; t += 1.5) {
      const tq = q(t);
      if (tq < 1.2 || t < busyUntil) continue;
      const { text, dur } = await say(tq, Math.min(7, tq));
      busyUntil = t + dur;
      st.onWindow(text.split(/\s+/).filter(Boolean), t + dur);
    }
  } else {
    let t = q(1.0) + CH;
    let lastEnd = 0;
    while (t < total) {
      let tq = q(t);
      while (tq - lastEnd < 0.3 - 1e-9) tq += CH;
      const { text, dur } = await say(tq, Math.min(5, tq));
      lastEnd = tq;
      const done = Math.max(t, tq) + dur;
      st.onWindow(text.split(/\s+/).filter(Boolean), done);
      if (process.env.SHOW && stats.shown++ < 25)
        console.log(" ", name, tq.toFixed(1), "|", text);
      t = done;
    }
  }
  return SIM.score(c.words, c.rec, st);
}

function line(name, a) {
  const sum = (f) => a.reduce((s, x) => s + x[f], 0);
  const lags = a.flatMap((x) => x.lags).sort((x, y) => x - y);
  const recited = sum("n") - sum("trueMiss");
  return [
    name.padEnd(4),
    "followed " + ((sum("ok") / recited) * 100).toFixed(1) + "%",
    "| false mistakes " +
      sum("falseMiss") +
      " (" +
      ((sum("falseMiss") / recited) * 100).toFixed(1) +
      "%)",
    "| never shown " + sum("never"),
    "| lag median " +
      lags[Math.floor(lags.length / 2)].toFixed(2) +
      "s p90 " +
      lags[Math.floor(lags.length * 0.9)].toFixed(2) +
      "s",
  ].join(" ");
}

(async () => {
  const W = loadWorker();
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
  for (const noisy of [false, true]) {
    const tot = { old: [], new: [] };
    const stats = { ms: 0, sec: 0, n: 0, shown: 0 };
    for (const r of RECITERS)
      for (const p of PAGE_LIST) {
        let c;
        try {
          c = await clip(r, p, noisy);
        } catch (e) {
          console.log("skip", r, p, e.message);
          continue;
        }
        if (!c) {
          console.log("skip", r, p, "(words or surahs do not line up)");
          continue;
        }
        const per = {};
        for (const name of ["old", "new"]) {
          const s = await runPipe(W, name, c, stats);
          tot[name].push(s);
          per[name] = s;
        }
        const pc = (s) => ((s.ok / s.n) * 100).toFixed(0) + "%/" + s.falseMiss;
        console.log(
          `reciter ${r} page ${p} (${c.rec.total.toFixed(0)} s, ${c.words.length} words): old ${pc(per.old)} new ${pc(per.new)}`,
        );
      }
    console.log(
      `\n== ${noisy ? "phone-like (noise, thin sound)" : "studio recording"}, phone factor ${F} ==`,
    );
    console.log(
      `runner inference: ${(stats.ms / stats.sec / 1000).toFixed(3)} s per s of audio over ${stats.n} windows`,
    );
    console.log(line("old", tot.old));
    console.log(line("new", tot.new));
    console.log("");
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
