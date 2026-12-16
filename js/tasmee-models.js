// tasmee-models.js — the speech models that tasmee and verse recognition can run.
//
// An ES module shared by js/tarteel-worker.js (static import) and the Quran page
// (dynamic import from js/quran/ui-extras.js), so the worker and the page agree on
// file names, cache keys and download sizes.
//
// Models are tried in ORDER. The first one is the most accurate; the next ones are
// fallbacks, used when the first is not hosted yet, cannot be downloaded, or the
// user already has a fallback saved on the device and has not chosen to upgrade.

// Public bucket the models are served from (the same one the app has always used).
const HOST = "https://pub-cc0cb21aa3184d36978638448759d480.r2.dev/";

export const MODEL_CACHE = "tarteel-model-v1";

export const MODELS = {
  // FastConformer fine-tuned on Quran recitation (Muno459/fastconformer-quran,
  // June 2026 weights), exported to int8 by scripts/export-tasmee-model.py.
  // Model card leaderboard (600 unseen clips, diacritics ignored): 5.4% WER
  // overall, 8.9% on real phone recordings, against 7.4% / 16.8% for the NVIDIA
  // base model below. Same architecture and size as the base model, so it runs
  // at the same speed.
  // Licence: NPL-1.1, no-profit only (no ads, paid tiers or in-app purchases).
  // See ATTRIBUTION.md before adding anything paid to the app.
  "quran-fc": {
    id: "quran-fc",
    name: "نموذج التلاوة المتخصص",
    nameEn: "FastConformer Quran",
    file: "fastconformer_quran_int8.onnx",
    vocab: "fastconformer_quran_vocab.json",
    sizeMB: 120, // update from the export script's output
    urls: [HOST + "fastconformer_quran_int8.onnx"],
    vocabUrls: [HOST + "fastconformer_quran_vocab.json"],
  },

  // NVIDIA FastConformer Arabic CTC (stt_ar_fastconformer_hybrid_large_pcd),
  // uint8, CC-BY-4.0. General Arabic speech; the model the app shipped first.
  "nvidia-ar": {
    id: "nvidia-ar",
    name: "النموذج العربي العام",
    nameEn: "NVIDIA FastConformer Arabic",
    file: "fastconformer_ar_ctc_q8.onnx",
    vocab: null, // bundled: data/vocab.json
    sizeMB: 131,
    urls: [HOST + "fastconformer_ar_ctc_q8.onnx"],
    vocabUrls: [],
  },
};

export const ORDER = ["quran-fc", "nvidia-ar"];

// Cache keys stay on the app's own origin (./models/<file>) whatever host the
// file came from, so a saved model survives a change of host. The NVIDIA key is
// the one the app has always used: models users already saved are kept.
// `root` is the app root URL ("…/" above js/ and pages/).
export function modelKey(id, root) {
  return new URL("models/" + MODELS[id].file, root).href;
}

export function vocabKey(id, root) {
  const m = MODELS[id];
  return m.vocab
    ? new URL("models/" + m.vocab, root).href
    : new URL("data/vocab.json", root).href;
}

// Which models are saved on this device, in ORDER.
export async function savedModels(root) {
  if (typeof caches === "undefined") return [];
  const cache = await caches.open(MODEL_CACHE);
  const saved = [];
  for (const id of ORDER) {
    if (await cache.match(modelKey(id, root))) saved.push(id);
  }
  return saved;
}

// Is a model hosted? A GET (the same request the download makes, so it passes the
// same CORS rules) that is cancelled as soon as the headers arrive: only a few
// kilobytes are transferred.
export async function isHosted(id) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(MODELS[id].urls[0], {
      signal: ctrl.signal,
      cache: "no-store",
    });
    if (res.body) res.body.cancel().catch(() => {});
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    ctrl.abort();
  }
}
