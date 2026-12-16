#!/usr/bin/env python3
"""Export the Quran-tuned FastConformer for tasmee (js/tarteel-worker.js).

Turns the fp32 ONNX export of Muno459/fastconformer-quran into the two files the
app downloads, then checks them against what the worker expects:

  fastconformer_quran_int8.onnx    dynamic int8 weights (about a quarter of fp32)
  fastconformer_quran_vocab.json   {"0": "<unk>", ..., "1024": "<blk>"}

Licence: the model is NPL-1.1, no-profit only. It may be used while Zad Al-Muslim
has no ads, paid tiers, subscriptions or in-app purchases. See ATTRIBUTION.md.

Steps
  1. On https://huggingface.co/Muno459/fastconformer-quran, sign in and accept
     the access conditions (the repository is gated).
  2. Download the ONNX export and its tokens:
       pip install -U "huggingface_hub[cli]" onnx onnxruntime numpy pyyaml soundfile
       huggingface-cli login
       huggingface-cli download Muno459/fastconformer-quran \\
           onnx/model.onnx tokens.txt model_config.yaml --local-dir fc-quran
     (File names can change between revisions: list them with
      `huggingface-cli download Muno459/fastconformer-quran --dry-run` or on the
      repository's Files tab, and pass the paths below.)
  3. Export:
       python scripts/export-tasmee-model.py \\
           --onnx fc-quran/onnx/model.onnx --tokens fc-quran/tokens.txt \\
           --config fc-quran/model_config.yaml --out dist-model \\
           --check my-recitation.wav
  4. Upload both files from dist-model/ to the same R2 bucket and CORS rules as
     fastconformer_ar_ctc_q8.onnx, then set sizeMB in js/tasmee-models.js to the
     size this script prints.

Steps 2 to 4 can also run in the cloud, from a phone: run the "Export tasmee
model" workflow from the Actions tab. Its header lists the repository secrets it
needs (.github/workflows/export-tasmee-model.yml).

--check runs a 16 kHz mono WAV through the fp32 and int8 models with the same
mel features the app computes (a port of computeMelSpec), and prints both
transcripts. Use a recording of a known ayah from a phone. --mel slaney also
tries librosa-style Slaney mel bins, to see whether they read better than the
HTK bins the worker uses today.
"""

import argparse
import hashlib
import json
import os
import sys

import numpy as np

# Feature settings in js/tarteel-worker.js (keep in step with the worker).
JS = {
    "sample_rate": 16000,
    "n_fft": 512,
    "hop": 160,
    "win": 400,
    "features": 80,
    "preemph": 0.97,
    "dither": 1e-5,
    "log_guard": 1e-5,
    "normalize": "per_feature",
}


def die(msg):
    print("error: " + msg, file=sys.stderr)
    sys.exit(1)


def read_tokens(path):
    """tokens.txt lines are "<token> <id>"; the token itself may be a space-free BPE piece."""
    vocab = {}
    with open(path, encoding="utf-8") as fh:
        for line in fh:
            line = line.rstrip("\n")
            if not line.strip():
                continue
            tok, _, idx = line.rpartition(" ")
            if not idx.isdigit():
                die("unexpected line in tokens file: " + repr(line))
            vocab[int(idx)] = tok
    ids = sorted(vocab)
    if ids != list(range(len(ids))):
        die("token ids are not 0..N-1 without gaps")
    return [vocab[i] for i in ids]


def check_config(path):
    import yaml

    with open(path, encoding="utf-8") as fh:
        cfg = yaml.safe_load(fh)
    pre = cfg.get("preprocessor") or (cfg.get("model") or {}).get("preprocessor") or {}
    if not pre:
        print("  ! no preprocessor section found in", path)
        return
    sr = pre.get("sample_rate", 16000)
    got = {
        "sample_rate": sr,
        "n_fft": pre.get("n_fft"),
        "hop": round(float(pre.get("window_stride", 0.01)) * sr),
        "win": round(float(pre.get("window_size", 0.025)) * sr),
        "features": pre.get("features"),
        "preemph": pre.get("preemph", 0.97),
        "dither": pre.get("dither", 1e-5),
        "normalize": pre.get("normalize"),
    }
    print("  preprocessor in model_config.yaml:")
    mismatch = False
    for key, val in got.items():
        same = val is None or str(val) == str(JS[key]) or (
            isinstance(val, (int, float)) and abs(float(val) - float(JS[key])) < 1e-9
        )
        flag = "ok" if same else "DIFFERENT (worker uses %s)" % JS[key]
        mismatch |= not same
        print("    %-12s %-12s %s" % (key, val, flag))
    for key in ("log_zero_guard_value", "mag_power", "window", "pad_to"):
        if key in pre:
            note = " (worker adds %s before the log)" % JS["log_guard"] if key == "log_zero_guard_value" else ""
            print("    %-12s %s%s" % (key, pre[key], note))
    if mismatch:
        print("  ! the worker's features differ from training: transcripts may suffer.")


def quantize(src, dst):
    from onnxruntime.quantization import QuantType, quantize_dynamic

    quantize_dynamic(src, dst, weight_type=QuantType.QUInt8)


def describe(path):
    import onnx

    m = onnx.load(path, load_external_data=False)
    ins = [(i.name, [d.dim_param or d.dim_value for d in i.type.tensor_type.shape.dim]) for i in m.graph.input]
    outs = [(o.name, [d.dim_param or d.dim_value for d in o.type.tensor_type.shape.dim]) for o in m.graph.output]
    return ins, outs


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


# ── Features: a numpy port of computeMelSpec in js/tarteel-worker.js ───────────
def mel_filters(kind):
    n_fft, sr, n_mels = JS["n_fft"], JS["sample_rate"], JS["features"]
    if kind == "htk":
        to_mel = lambda f: 2595 * np.log10(1 + f / 700.0)  # noqa: E731
        to_hz = lambda m: 700 * (10 ** (m / 2595.0) - 1)  # noqa: E731
    else:  # slaney, as librosa.filters.mel(htk=False)
        f_sp, min_log_hz = 200.0 / 3, 1000.0
        min_log_mel, logstep = min_log_hz / f_sp, np.log(6.4) / 27.0

        def to_mel(f):
            f = np.asarray(f, dtype=float)
            return np.where(f >= min_log_hz, min_log_mel + np.log(np.maximum(f, 1e-10) / min_log_hz) / logstep, f / f_sp)

        def to_hz(m):
            m = np.asarray(m, dtype=float)
            return np.where(m >= min_log_mel, min_log_hz * np.exp(logstep * (m - min_log_mel)), f_sp * m)

    hz = to_hz(np.linspace(to_mel(0.0), to_mel(sr / 2.0), n_mels + 2))
    fb = np.zeros((n_mels, n_fft // 2 + 1), dtype=np.float64)
    if kind == "htk":
        bins = np.floor((n_fft + 1) * hz / sr).astype(int)
        for m in range(n_mels):
            lo, mid, hi = bins[m], bins[m + 1], bins[m + 2]
            norm = 2.0 / (hz[m + 2] - hz[m])
            for k in range(lo, mid):
                fb[m, k] = norm * (k - lo) / (mid - lo)
            for k in range(mid, hi):
                fb[m, k] = norm * (hi - k) / (hi - mid)
    else:
        freqs = np.linspace(0, sr / 2.0, n_fft // 2 + 1)
        for m in range(n_mels):
            lower = (freqs - hz[m]) / (hz[m + 1] - hz[m])
            upper = (hz[m + 2] - freqs) / (hz[m + 2] - hz[m + 1])
            fb[m] = np.maximum(0, np.minimum(lower, upper)) * 2.0 / (hz[m + 2] - hz[m])
    return fb


def features(audio, kind):
    a = audio.astype(np.float64).copy()
    for i in range(len(a) - 1, 0, -1):
        a[i] -= JS["preemph"] * a[i - 1]
    win, hop, n_fft = JS["win"], JS["hop"], JS["n_fft"]
    n_frames = max(1, (len(a) - win) // hop + 1)
    window = 0.5 * (1 - np.cos(2 * np.pi * np.arange(win) / win))
    frames = np.zeros((n_frames, n_fft))
    for f in range(n_frames):
        seg = a[f * hop : f * hop + win]
        frames[f, : len(seg)] = seg * window[: len(seg)]
    power = np.abs(np.fft.rfft(frames, n=n_fft, axis=1)) ** 2
    # stored as float32 and normalised in float64, like the worker's Float32Array
    mel = np.log(power @ mel_filters(kind).T + JS["log_guard"]).T.astype(np.float32).astype(np.float64)
    mean = mel.mean(axis=1, keepdims=True)
    std = np.sqrt(((mel - mean) ** 2).mean(axis=1, keepdims=True))
    std[std == 0] = 1e-10
    return ((mel - mean) / std).astype(np.float32), n_frames


def transcribe(session, audio, vocab, kind):
    feats, frames = features(audio, kind)
    names = [i.name for i in session.get_inputs()]
    out = session.run(None, {names[0]: feats[None], names[1]: np.array([frames], dtype=np.int64)})[0]
    ids = out[0].argmax(axis=-1)
    blank = len(vocab) - 1
    toks, prev = [], -1
    for i in ids:
        if i != prev and i != blank:
            toks.append(vocab[i])
        prev = i
    return "".join(toks).replace("▁", " ").strip()


def load_wav(path):
    import soundfile as sf

    audio, sr = sf.read(path, dtype="float32", always_2d=True)
    audio = audio.mean(axis=1)
    if sr != JS["sample_rate"]:
        die("%s is %d Hz; convert it to 16 kHz mono first (ffmpeg -i in -ar 16000 -ac 1 out.wav)" % (path, sr))
    return audio


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--onnx", required=True, help="fp32 ONNX export (onnx/model.onnx)")
    ap.add_argument("--tokens", required=True, help="tokens.txt from the same repository")
    ap.add_argument("--config", help="model_config.yaml, to compare its features with the worker's")
    ap.add_argument("--out", default="dist-model", help="output folder")
    ap.add_argument("--check", nargs="*", default=[], help="16 kHz mono WAV files to transcribe")
    ap.add_argument("--mel", choices=["htk", "slaney", "both"], default="htk", help="mel bins for --check")
    args = ap.parse_args()

    if not os.path.isfile(args.onnx):
        die("not found: " + args.onnx)
    os.makedirs(args.out, exist_ok=True)
    model_out = os.path.join(args.out, "fastconformer_quran_int8.onnx")
    vocab_out = os.path.join(args.out, "fastconformer_quran_vocab.json")

    print("1. vocabulary")
    vocab = read_tokens(args.tokens)
    print("  %d tokens, last = %r" % (len(vocab), vocab[-1]))
    here = os.path.dirname(os.path.abspath(__file__))
    nvidia = os.path.join(here, "..", "data", "vocab.json")
    if os.path.isfile(nvidia):
        with open(nvidia, encoding="utf-8") as fh:
            old = json.load(fh)
        same = sum(1 for i, t in enumerate(vocab) if old.get(str(i)) == t)
        print("  same token at the same id as data/vocab.json: %d of %d" % (same, len(vocab)))

    if args.config:
        print("2. features")
        check_config(args.config)

    print("3. int8 quantisation")
    quantize(args.onnx, model_out)
    ins, outs = describe(model_out)
    print("  inputs ", ins)
    print("  outputs", outs)
    if len(ins) != 2:
        die("the worker expects two inputs (audio_signal [B,80,T], length [B])")
    last_dim = outs[0][1][-1] if outs and outs[0][1] else None
    if isinstance(last_dim, int) and last_dim == len(vocab) + 1:
        # tokens.txt may list only the BPE pieces: CTC's blank is the extra last
        # class, which the worker reads as the vocabulary's last entry.
        vocab.append("<blank>")
        print("  added the CTC blank as token %d, as in data/vocab.json" % (len(vocab) - 1))
    if isinstance(last_dim, int) and last_dim != len(vocab):
        die("model emits %d classes but the vocabulary has %d tokens" % (last_dim, len(vocab)))
    with open(vocab_out, "w", encoding="utf-8") as fh:
        json.dump({str(i): t for i, t in enumerate(vocab)}, fh, ensure_ascii=False, indent=0)

    if args.check:
        import onnxruntime as ort

        print("4. transcripts")
        fp32 = ort.InferenceSession(args.onnx, providers=["CPUExecutionProvider"])
        int8 = ort.InferenceSession(model_out, providers=["CPUExecutionProvider"])
        kinds = ["htk", "slaney"] if args.mel == "both" else [args.mel]
        for wav in args.check:
            audio = load_wav(wav)
            print("  " + wav)
            for kind in kinds:
                print("    %-6s fp32: %s" % (kind, transcribe(fp32, audio, vocab, kind)))
                print("    %-6s int8: %s" % (kind, transcribe(int8, audio, vocab, kind)))

    print("\nDone.")
    for path in (model_out, vocab_out):
        size = os.path.getsize(path)
        print("  %s  %.1f MB  sha256 %s" % (os.path.basename(path), size / 1048576, sha256(path)))
    print("Set sizeMB for quran-fc in js/tasmee-models.js to %d." % round(os.path.getsize(model_out) / 1048576))


if __name__ == "__main__":
    main()
