// tarteel-worker.js - ES module Web Worker
// Pipeline: 16 kHz audio -> mel spectrogram -> ONNX CTC -> text
//   'recognize': full utterance -> verse match (whole Quran, or the candidate
//                verses the page sends, e.g. the ayat of the page being recited)
//   'stream':    last ~7 s -> transcript only (the page aligns it word by word)
//
// Models: see js/tasmee-models.js (FastConformer Quran first, NVIDIA FastConformer
// Arabic as the fallback). Pipeline originally from
// https://github.com/yazinsai/offline-tarteel (by Yazin Insai).
// See ATTRIBUTION.md for licences.

import * as ort from "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.24.2/dist/ort.wasm.bundle.min.mjs";
import {
  MODELS,
  ORDER,
  MODEL_CACHE,
  modelKey,
  vocabKey,
} from "./tasmee-models.js";

// Single thread: no SharedArrayBuffer, so no cross-origin isolation headers needed.
ort.env.wasm.numThreads = 1;

const APP_ROOT = new URL("../", self.location.href).href;

// Mel spectrogram constants (NeMo-compatible)
const SR = 16000,
  N_FFT = 512,
  HOP = 160,
  WIN = 400,
  N_MELS = 80;
const PREEMPH = 0.97,
  DITHER = 1e-5,
  LOG_GUARD = 1e-5;

let session = null;
let modelId = null; // model of the running session
let tryingId = null; // model being loaded (for progress messages)
let vocab = null; // token strings indexed by id
let blankId = 1024;
let quranVerses = null;
let verseNorm = null; // normalised text_clean, same order as quranVerses
let verseIndex = null; // "surah_ayah" -> index into quranVerses
let initPromise = null;

// ── FFT (Cooley-Tukey radix-2, iterative) ────────────────────────────────────
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i];
      re[i] = re[j];
      re[j] = t;
      t = im[i];
      im[i] = im[j];
      im[j] = t;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wRe = Math.cos(ang),
      wIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let uRe = 1,
        uIm = 0;
      for (let j = 0; j < len >> 1; j++) {
        const idx = i + j + (len >> 1);
        const vRe = re[idx] * uRe - im[idx] * uIm;
        const vIm = re[idx] * uIm + im[idx] * uRe;
        re[idx] = re[i + j] - vRe;
        im[idx] = im[i + j] - vIm;
        re[i + j] += vRe;
        im[i + j] += vIm;
        const tmp = uRe * wRe - uIm * wIm;
        uIm = uRe * wIm + uIm * wRe;
        uRe = tmp;
      }
    }
  }
}

// ── Hann window (periodic, matches NeMo) ─────────────────────────────────────
function makeHannWindow(n) {
  const w = new Float32Array(n);
  for (let i = 0; i < n; i++)
    w[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / n));
  return w;
}

// ── Mel filter bank (HTK mel scale, Slaney normalization) ────────────────────
// Each triangle covers only a few FFT bins, so keep [lo, hi) per filter and skip
// the zeros: about 10x less work per frame than a dense 80 x 257 product.
function makeMelFilters() {
  const hzToMel = (f) => 2595 * Math.log10(1 + f / 700);
  const melToHz = (m) => 700 * (Math.pow(10, m / 2595) - 1);
  const melMin = hzToMel(0),
    melMax = hzToMel(8000);

  const hzPts = new Array(N_MELS + 2);
  for (let i = 0; i <= N_MELS + 1; i++) {
    hzPts[i] = melToHz(melMin + ((melMax - melMin) * i) / (N_MELS + 1));
  }
  const bins = hzPts.map((f) => Math.floor(((N_FFT + 1) * f) / SR));

  const filters = [];
  for (let m = 0; m < N_MELS; m++) {
    const norm = 2.0 / (hzPts[m + 2] - hzPts[m]);
    const lo = bins[m],
      mid = bins[m + 1],
      hi = bins[m + 2];
    const w = new Float32Array(Math.max(0, hi - lo));
    for (let k = lo; k < mid; k++) w[k - lo] = (norm * (k - lo)) / (mid - lo);
    for (let k = mid; k < hi; k++) w[k - lo] = (norm * (hi - k)) / (hi - mid);
    filters.push({ lo, w });
  }
  return filters;
}

const hannWin = makeHannWindow(WIN);
const melFilters = makeMelFilters();
const fftRe = new Float32Array(N_FFT);
const fftIm = new Float32Array(N_FFT);

// ── Compute mel spectrogram ───────────────────────────────────────────────────
function computeMelSpec(audio) {
  const a = new Float32Array(audio.length);
  for (let i = 0; i < audio.length; i++)
    a[i] = audio[i] + DITHER * (Math.random() * 2 - 1);
  for (let i = a.length - 1; i > 0; i--) a[i] -= PREEMPH * a[i - 1];

  const nFrames = Math.max(1, Math.floor((a.length - WIN) / HOP) + 1);
  const nBins = N_FFT / 2 + 1;
  const re = fftRe,
    im = fftIm;
  const mel = new Float32Array(N_MELS * nFrames);
  const sums = new Float64Array(N_MELS); // summed before float32 rounding, as before

  for (let f = 0; f < nFrames; f++) {
    re.fill(0);
    im.fill(0);
    const start = f * HOP;
    for (let j = 0; j < WIN && start + j < a.length; j++)
      re[j] = a[start + j] * hannWin[j];
    fft(re, im);
    for (let k = 0; k < nBins; k++) re[k] = re[k] * re[k] + im[k] * im[k];
    for (let m = 0; m < N_MELS; m++) {
      const { lo, w } = melFilters[m];
      let v = 0;
      for (let k = 0; k < w.length; k++) v += w[k] * re[lo + k];
      v = Math.log(v + LOG_GUARD);
      mel[m * nFrames + f] = v;
      sums[m] += v;
    }
  }

  // per-feature normalisation (NeMo normalize: per_feature)
  for (let m = 0; m < N_MELS; m++) {
    const off = m * nFrames;
    const mean = sums[m] / nFrames;
    let sumSq = 0;
    for (let t = 0; t < nFrames; t++) {
      const d = mel[off + t] - mean;
      sumSq += d * d;
    }
    const std = Math.sqrt(sumSq / nFrames) || 1e-10;
    for (let t = 0; t < nFrames; t++)
      mel[off + t] = (mel[off + t] - mean) / std;
  }

  return { features: mel, timeFrames: nFrames };
}

// ── CTC greedy decoder ────────────────────────────────────────────────────────
// voc/blank are passed in: an upgrade can swap the model while a chunk is running.
function ctcDecode(logprobs, T, voc, blank) {
  const vocabSize = logprobs.length / T;
  const tokens = [];
  let prev = -1;
  for (let t = 0; t < T; t++) {
    let maxVal = -Infinity,
      maxIdx = 0;
    const offset = t * vocabSize;
    for (let v = 0; v < vocabSize; v++) {
      if (logprobs[offset + v] > maxVal) {
        maxVal = logprobs[offset + v];
        maxIdx = v;
      }
    }
    if (maxIdx !== prev && maxIdx !== blank) tokens.push(maxIdx);
    prev = maxIdx;
  }
  // U+2581 is the word-boundary token used in BPE
  return tokens
    .map((id) => voc[id] || "")
    .join("")
    .replace(/▁/g, " ")
    .trim();
}

// ── Arabic normalizer ─────────────────────────────────────────────────────────
const DIACS_RE = /[ؐ-ًؚ-ٰٟۖ-ۜ۟-۪ۤۧۨ-ۭـ]/g;
const NORM_MAP = {
  أ: "ا",
  إ: "ا",
  آ: "ا",
  ٱ: "ا",
  ة: "ه",
  ى: "ي",
};
function normalizeArabic(text) {
  text = text.replace(DIACS_RE, "");
  text = text.replace(/./g, (ch) =>
    NORM_MAP[ch] !== undefined ? NORM_MAP[ch] : ch,
  );
  return text.split(/\s+/).filter(Boolean).join(" ");
}

// ── Levenshtein distance ──────────────────────────────────────────────────────
function levenshtein(a, b) {
  const m = a.length,
    n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const row = new Uint32Array(n + 1);
  for (let j = 0; j <= n; j++) row[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = i;
    for (let j = 1; j <= n; j++) {
      const val =
        a[i - 1] === b[j - 1]
          ? row[j - 1]
          : 1 + Math.min(row[j], prev, row[j - 1]);
      row[j - 1] = prev;
      prev = val;
    }
    row[n] = prev;
  }
  return row[n];
}

// ── Verse matching ────────────────────────────────────────────────────────────
// candidates: optional ["surah_ayah", ...] to search (the page being recited);
// otherwise the whole Quran.
function matchVerse(transcript, candidates) {
  const normT = normalizeArabic(transcript);
  if (!normT) return null;
  let pool = null;
  if (Array.isArray(candidates) && candidates.length) {
    pool = candidates.map((k) => verseIndex[k]).filter((i) => i !== undefined);
  }
  let bestScore = -1,
    best = -1;
  const n = pool ? pool.length : quranVerses.length;
  for (let p = 0; p < n; p++) {
    const i = pool ? pool[p] : p;
    const normV = verseNorm[i];
    const maxLen = Math.max(normT.length, normV.length);
    if (maxLen === 0) continue;
    // cheap bound: the length difference alone already caps the score
    if (1 - Math.abs(normT.length - normV.length) / maxLen <= bestScore)
      continue;
    const score = 1 - levenshtein(normT, normV) / maxLen;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  if (best < 0) return null;
  const v = quranVerses[best];
  return {
    surah: v.surah,
    ayah: v.ayah,
    text: v.text_uthmani,
    // UI font (Tajawal) has neither the Uthmani sukun nor the wasla
    surahName: String(v.surah_name || "")
      .replace(/\u06E1/g, "\u0652")
      .replace(/\u0671/g, "\u0627"),
    score: bestScore,
  };
}

// ── Downloads ─────────────────────────────────────────────────────────────────
async function fetchWithProgress(url, onProgress) {
  const resp = await fetch(url, { redirect: "follow" });
  if (!resp.ok) throw new Error("HTTP " + resp.status + " when fetching model");
  const total = parseInt(resp.headers.get("content-length") || "0");
  const reader = resp.body.getReader();
  const chunks = [];
  let received = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    if (total > 0) onProgress(Math.round((received / total) * 100), received);
  }
  if (total > 0 && received < total) throw new Error("Download cut off");
  const buf = new Uint8Array(received);
  let pos = 0;
  for (const c of chunks) {
    buf.set(c, pos);
    pos += c.length;
  }
  return buf.buffer;
}

function post(type, extra) {
  self.postMessage(Object.assign({ type }, extra));
}

function loading(progress, status) {
  post("loading", { progress, status, model: tryingId });
}

// Vocabulary: a {"id": "token"} object (data/vocab.json format) or a sherpa-style
// tokens.txt converted by scripts/export-tasmee-model.py. Returned as an array.
function toVocabArray(obj) {
  const ids = Object.keys(obj).map(Number);
  const arr = new Array(Math.max.apply(null, ids) + 1).fill("");
  for (const id of ids) arr[id] = obj[id];
  return arr;
}

async function loadVocab(id, cache) {
  const key = vocabKey(id, APP_ROOT);
  const m = MODELS[id];
  if (!m.vocab) {
    const r = await fetch(key);
    if (!r.ok) throw new Error("vocab.json not found (" + r.status + ")");
    return toVocabArray(await r.json());
  }
  const hit = await cache.match(key);
  if (hit) return toVocabArray(await hit.json());
  let lastErr = null;
  for (const url of m.vocabUrls) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const text = await r.text();
      const parsed = JSON.parse(text);
      await cache.put(
        key,
        new Response(text, { headers: { "Content-Type": "application/json" } }),
      );
      return toVocabArray(parsed);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error("vocabulary not available");
}

// Model bytes from the device cache, or downloaded (when allowed) and saved.
async function loadModelBytes(id, cache, allowDownload) {
  const key = modelKey(id, APP_ROOT);
  const hit = await cache.match(key);
  if (hit) {
    loading(95, "جاري التهيئة من الذاكرة...");
    return await hit.arrayBuffer();
  }
  if (!allowDownload) return null;
  let lastErr = null;
  for (const url of MODELS[id].urls) {
    try {
      loading(0, "جاري تحميل النموذج...");
      const buf = await fetchWithProgress(url, (pct, bytes) =>
        loading(
          Math.round(pct * 0.92),
          pct + "% · " + Math.round(bytes / 1048576) + " م.ب",
        ),
      );
      await cache.put(
        key,
        new Response(new Uint8Array(buf), {
          headers: { "Content-Type": "application/octet-stream" },
        }),
      );
      return buf;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error("Failed to fetch model from all sources");
}

async function loadQuran() {
  if (quranVerses) return;
  const r = await fetch(new URL("data/quran.json", APP_ROOT).href);
  if (!r.ok) throw new Error("quran.json not found (" + r.status + ")");
  quranVerses = await r.json();
  verseNorm = quranVerses.map((v) => normalizeArabic(v.text_clean || ""));
  verseIndex = {};
  quranVerses.forEach((v, i) => {
    verseIndex[v.surah + "_" + v.ayah] = i;
  });
}

// ── Init ──────────────────────────────────────────────────────────────────────
// models: ids to try, best first (default: every model in ORDER).
// download: false = only use a model already saved on the device.
// For each model: saved copy, else download; on failure, the next one.
async function initModel(opts) {
  const want = (opts && opts.models) || ORDER;
  const allowDownload = !(opts && opts.download === false);
  try {
    loading(0, "جاري تحميل البيانات...");
    await loadQuran();
    const cache = await caches.open(MODEL_CACHE);
    let lastErr = null;
    for (const id of want) {
      if (!MODELS[id]) continue;
      try {
        tryingId = id;
        const bytes = await loadModelBytes(id, cache, allowDownload);
        if (!bytes) continue;
        const v = await loadVocab(id, cache);
        loading(98, "جاري إعداد النموذج...");
        let next;
        try {
          next = await ort.InferenceSession.create(bytes, {
            executionProviders: ["wasm"],
            graphOptimizationLevel: "all",
          });
        } catch (err) {
          // a saved file that no longer loads is dropped, so the next try downloads it
          await cache.delete(modelKey(id, APP_ROOT));
          throw err;
        }
        // the old model may still be finishing a chunk: release it a bit later
        const old = session;
        if (old && old.release)
          setTimeout(() => old.release().catch(() => {}), 30000);
        session = next;
        modelId = id;
        vocab = v;
        blankId = v.length - 1;
        post("ready", { model: id });
        return;
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error("لا يوجد نموذج محفوظ على الجهاز");
  } catch (e) {
    post("error", {
      message: (e && e.message) || String(e),
      during: "init",
      model: modelId, // still running, if an earlier model was loaded
    });
  }
}

// ── Inference ─────────────────────────────────────────────────────────────────
async function transcribe(audio) {
  const { features, timeFrames } = computeMelSpec(audio);
  const inputTensor = new ort.Tensor("float32", features, [
    1,
    N_MELS,
    timeFrames,
  ]);
  const lenTensor = new ort.Tensor(
    "int64",
    BigInt64Array.from([BigInt(timeFrames)]),
    [1],
  );
  // one model for the whole chunk, even if an upgrade lands meanwhile
  const s = session;
  const voc = vocab;
  const blank = blankId;
  const out = await s.run({
    [s.inputNames[0]]: inputTensor,
    [s.inputNames[1]]: lenTensor,
  });
  const logprobs = out[s.outputNames[0]];
  const T = logprobs.dims[1];
  const vocabSize = logprobs.dims[2];
  return ctcDecode(logprobs.data.subarray(0, T * vocabSize), T, voc, blank);
}

async function recognize(audio, candidates) {
  try {
    post("processing");
    const t0 = performance.now();
    const transcript = await transcribe(audio);
    const match = matchVerse(transcript, candidates);
    post("result", {
      result: Object.assign({}, match, { transcript }),
      ms: Math.round(performance.now() - t0),
      seconds: +(audio.length / SR).toFixed(1),
    });
  } catch (e) {
    post("error", { message: (e && e.message) || String(e) });
  }
}

// ── Stream recognition (silent partial results, last ~7 s at most) ────────────
let _streamBusy = false;
const STREAM_MAX_SAMPLES = SR * 7;

async function recognizeStream(audio, destination) {
  if (!session || _streamBusy) return;
  _streamBusy = true;
  try {
    const slice =
      audio.length > STREAM_MAX_SAMPLES
        ? audio.subarray(audio.length - STREAM_MAX_SAMPLES)
        : audio;
    const t0 = performance.now();
    const transcript = await transcribe(slice);
    // No verse match here: the page aligns the words against the EXPECTED text.
    post("stream_result", {
      destination,
      transcript,
      ms: Math.round(performance.now() - t0),
    });
  } catch {
    // silent for the reciter, but the page waits for an answer before it
    // sends the next window
    post("stream_result", { destination, transcript: "", ms: 0 });
  }
  _streamBusy = false;
}

// ── Message handler ───────────────────────────────────────────────────────────
// Messages are queued behind init, so a 'recognize' sent right after 'init'
// waits for the model instead of failing. Once a model is running, they run at
// once, also while an upgrade to a better model downloads in the background.
self.onmessage = function (e) {
  const d = e.data || {};
  if (d.type === "init") {
    initPromise = initModel(d);
    return;
  }
  const run = () => {
    if (!session) {
      if (d.type === "recognize")
        post("error", { message: "النموذج غير جاهز بعد" });
      return;
    }
    if (d.type === "recognize") recognize(d.audio, d.candidates);
    if (d.type === "stream") recognizeStream(d.audio, d.destination);
  };
  if (session || !initPromise) run();
  else initPromise.then(run);
};

self.addEventListener("unhandledrejection", (e) => {
  post("error", {
    message: (e.reason && e.reason.message) || String(e.reason),
  });
});
