// ════════════════════════════════════════════════════════════════════
//  Tasmee' Pro v2 — text-rendered mushaf page (quran.html, default)
//
//  Loaded AFTER ui-extras.js: redefines the rendering layer of the
//  Tasmee' Pro panel while reusing its audio capture + worker pipeline
//  (tpToggleRecord, _tarteelOnMsg, _tpShowError stay as-is).
//
//  Why no image masking: overlaying patches on the page raster needs
//  per-variant pixel calibration and breaks whenever it drifts. Here the
//  page is rebuilt as real text — 15 flex lines from ayarects(line, word)
//  — and hidden words are simply `color: transparent`, so the layout can
//  never collapse and ayah medallions stay in place.
// ════════════════════════════════════════════════════════════════════

const _v2 = {
  page: 0,
  words: [], // recitation order: {span, surah, ayah, word, norm, line}
  markers: {}, // "s_a" -> marker span
  ayahRanges: {}, // "s_a" -> {start, end} indices into words[]
  ptr: 0, // next expected word index
  errors: 0,
  peek: false,
  quranIndex: null, // "s_a" -> {words:[], surahName}
  fitRaf: null,
  completeShown: false, // the "page complete" toast shows once per page
  wakeLock: null,
};

// Word alignment lives in js/quran/tasmee-align.js (DOM-free, unit-tested).
// Loaded from here so quran.html needs no extra tag; it is precached, so it
// arrives long before the first word is recited. _v2Align falls back to a
// plain in-order match if it ever fails to load.
(function _v2LoadAlign() {
  if (window.TasmeeAlign || !document.currentScript) return;
  const s = document.createElement("script");
  s.src = new URL("tasmee-align.js", document.currentScript.src).href;
  s.async = true;
  document.head.appendChild(s);
})();

function _v2Align(spoken, ptr) {
  if (window.TasmeeAlign)
    return window.TasmeeAlign.align(spoken, _v2.words, ptr);
  let p = ptr;
  let matched = 0;
  for (const raw of spoken) {
    if (p >= _v2.words.length) break;
    if (_v2FuzzyEq(_v2Norm(raw), _v2.words[p].norm)) {
      p++;
      matched++;
    }
  }
  return { ptr: p, missed: [], matched };
}

const _V2_BASMALA_WORDS = 4;
const _V2_DIACS = /[ً-ٰٟـۖ-ۜ۟-۪ۨ-ࣰۭ-ࣿ﻿]/g;

function _v2Norm(w) {
  return (w || "")
    .replace(_V2_DIACS, "")
    .replace(/[أإآٱا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ء/g, "")
    .replace(/ة/g, "ه")
    .trim();
}

function _v2Digits(n) {
  return String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
}

// ── Quran text (local, offline) ───────────────────────────────────────
// Surah names in data/quran.json use the Uthmani sukun (U+06E1, «عِمۡرَانَ») and once the
// alef wasla (U+0671, «ٱلْفَاتِحَةِ»); the UI font (Tajawal) has no glyph for either and
// draws boxes. Show the ordinary sukun and a plain alef instead.
function uiSurahName(n) {
  return String(n || "")
    .replace(/\u06E1/g, "\u0652")
    .replace(/\u0671/g, "\u0627");
}
async function _v2LoadQuranText() {
  if (_v2.quranIndex) return _v2.quranIndex;
  const res = await fetch("../data/quran.json");
  if (!res.ok) throw new Error("quran.json: " + res.status);
  const verses = await res.json();
  const idx = {};
  verses.forEach((v) => {
    let words = v.text_uthmani.replace(/﻿/g, "").trim().split(/\s+/);
    // mushaf rects exclude the basmala header on ayah 1 (except 1:1, 9:1)
    if (
      v.ayah === 1 &&
      v.surah !== 1 &&
      v.surah !== 9 &&
      words.length > _V2_BASMALA_WORDS
    ) {
      words = words.slice(_V2_BASMALA_WORDS);
    }
    idx[v.surah + "_" + v.ayah] = {
      words,
      surahName: uiSurahName(v.surah_name),
    };
  });
  _v2.quranIndex = idx;
  return idx;
}

// ── Page model from ayarects (page, line, word) ───────────────────────
function _v2QueryPage(pageNumber) {
  const rects = [];
  const stmt = db.prepare(
    "SELECT soraid, ayaid, line, word, minx, maxx FROM ayarects WHERE page = ? ORDER BY line, minx DESC",
  );
  stmt.bind([pageNumber]);
  while (stmt.step()) {
    const r = stmt.getAsObject();
    rects.push({ surah: r.soraid, ayah: r.ayaid, line: r.line, word: r.word });
  }
  stmt.free();

  // total rect count per ayah (across pages) — highest index is the medallion
  const maxWord = {};
  const stmt2 = db.prepare(
    "SELECT a.soraid s, a.ayaid y, MAX(a.word) m FROM ayarects a " +
      "JOIN (SELECT DISTINCT soraid, ayaid FROM ayarects WHERE page = ?) b " +
      "ON a.soraid = b.soraid AND a.ayaid = b.ayaid GROUP BY a.soraid, a.ayaid",
  );
  stmt2.bind([pageNumber]);
  while (stmt2.step()) {
    const r = stmt2.getAsObject();
    maxWord[r.s + "_" + r.y] = r.m;
  }
  stmt2.free();
  return { rects, maxWord };
}

// Map a rect (1-based word index) to its slice of the ayah's text words.
// Counts almost always line up (rects = words + medallion); when they
// don't, partition words proportionally so order is kept and nothing dups.
function _v2RectText(rect, maxW, ayahWords) {
  const slots = maxW - 1; // rects that carry text
  const M = ayahWords.length;
  if (slots <= 0) return "";
  const i = rect.word - 1; // 0-based slot
  if (slots === M) return ayahWords[i] || "";
  const from = Math.floor((i * M) / slots);
  const to = Math.floor(((i + 1) * M) / slots);
  return ayahWords.slice(from, to).join(" ");
}

// ── Render ────────────────────────────────────────────────────────────
function _v2RenderPage(pageNumber) {
  const host = document.getElementById("tpv2PageHost");
  host.innerHTML = "";
  host.classList.remove("peek");
  _v2.words = [];
  _v2.markers = {};
  _v2.ayahRanges = {};
  _v2.ptr = 0;

  const { rects, maxWord } = _v2QueryPage(pageNumber);
  if (!rects.length) {
    host.innerHTML =
      '<div style="margin:auto;font-family:Tajawal,sans-serif;color:var(--text-hint)">تعذر تحميل بيانات الصفحة</div>';
    return;
  }

  const totalLines = pageNumber <= 2 ? 8 : 15;
  const byLine = {};
  rects.forEach((r) => {
    (byLine[r.line] = byLine[r.line] || []).push(r);
  });

  // collect word elements per line first (recitation order needs ayah order)
  const flat = [];
  for (let L = 1; L <= totalLines; L++) {
    if (byLine[L]) continue;
    // gap line → surah header or basmala. Decide by the surah starting below.
    let next = null;
    for (let k = L + 1; k <= totalLines && !next; k++) {
      if (byLine[k]) next = byLine[k][0];
    }
    byLine[L] = next ? [] : null; // placeholder, classified during render
  }

  for (let L = 1; L <= totalLines; L++) {
    const items = byLine[L];
    const row = document.createElement("div");

    if (!items || !items.length) {
      // header/basmala row: header on the first gap line of a run, basmala after
      let next = null;
      for (let k = L + 1; k <= totalLines && !next; k++) {
        if (byLine[k] && byLine[k].length) next = byLine[k][0];
      }
      const prevIsGap = L > 1 && (!byLine[L - 1] || !byLine[L - 1].length);
      if (next && !prevIsGap) {
        const s =
          typeof SURAH_MAP !== "undefined" &&
          SURAH_MAP.find((x) => x.number === next.surah);
        row.className = "tpv2-surah-header";
        row.innerHTML =
          '<img src="../img/Sura_border.svg" alt="">' +
          "<span>سُورَةُ " +
          (s ? s.name : next.surah) +
          "</span>";
      } else if (next) {
        row.className = "tpv2-basmala";
        row.innerHTML =
          '<img src="../img/Basmala.svg" alt="بسم الله الرحمن الرحيم">';
      } else {
        row.className = "tpv2-line centered";
      }
      host.appendChild(row);
      continue;
    }

    row.className =
      "tpv2-line" + (pageNumber <= 2 || items.length < 4 ? " centered" : "");
    items.forEach((rect) => {
      const key = rect.surah + "_" + rect.ayah;
      const maxW = maxWord[key] || rect.word;
      if (rect.word === maxW) {
        const m = document.createElement("span");
        m.className = "tpv2-marker";
        // uthmani-colored.ttf ligates the digits themselves into a numbered
        // ayah medallion — adding U+06DD would draw a second empty sign
        m.textContent = _v2Digits(rect.ayah);
        m.title = "البدء من الآية " + _v2Digits(rect.ayah);
        m.onclick = () => _v2StartFromAyah(rect.surah, rect.ayah);
        row.appendChild(m);
        _v2.markers[key] = m;
        return;
      }
      const entry = _v2.quranIndex[key];
      const text = entry ? _v2RectText(rect, maxW, entry.words) : "";
      const norm = _v2Norm(text);
      const sp = document.createElement("span");
      sp.textContent = text;
      // pure ornaments (۞ rub-el-hizb, sajdah sign…) are never recited:
      // keep them visible and out of the matching sequence
      if (!/[ء-ي]/.test(norm)) {
        sp.className = "tpv2-ornament";
        row.appendChild(sp);
        return;
      }
      sp.className = "tpv2-word masked";
      row.appendChild(sp);
      flat.push({
        span: sp,
        surah: rect.surah,
        ayah: rect.ayah,
        word: rect.word,
        norm,
        // second spelling with the dagger alef read as a full alef
        alt: window.TasmeeAlign ? window.TasmeeAlign.prepare(text).alt : "",
        row,
      });
    });
    row.classList.toggle(
      "has-hidden",
      row.querySelector(".tpv2-word.masked") !== null,
    );
    host.appendChild(row);
  }

  // recitation order = surah, ayah, word-index
  flat.sort((a, b) => a.surah - b.surah || a.ayah - b.ayah || a.word - b.word);
  _v2.words = flat;
  flat.forEach((w, i) => {
    const key = w.surah + "_" + w.ayah;
    if (!_v2.ayahRanges[key]) _v2.ayahRanges[key] = { start: i, end: i };
    _v2.ayahRanges[key].end = i;
  });
  _v2MarkExpected();
  _v2FitFont();
}

// scale text so every line fits: height-driven, then shrink for overflow.
// Content width is summed from children (scrollWidth misses the half that
// centered/justified RTL lines spill on the inline-start side).
function _v2LineRatio(host) {
  let worst = 1;
  host.querySelectorAll(".tpv2-line").forEach((l) => {
    if (!l.clientWidth || !l.children.length) return;
    const gap = parseFloat(getComputedStyle(l).columnGap) || 0;
    let w = gap * (l.children.length - 1);
    for (const c of l.children) w += c.offsetWidth;
    worst = Math.max(worst, w / l.clientWidth);
  });
  return worst;
}

function _v2FitFont() {
  const host = document.getElementById("tpv2PageHost");
  if (!host) return;
  const rows = host.children.length || 15;
  let fs = Math.max(
    13,
    Math.min((host.clientHeight / rows) * 0.52, host.clientWidth / 14),
  );
  host.style.fontSize = fs + "px";
  for (let pass = 0; pass < 3; pass++) {
    const worst = _v2LineRatio(host);
    if (worst <= 1.01) break;
    fs = Math.max(10, fs / (worst * 1.02));
    host.style.fontSize = fs + "px";
  }
}

// ── Reveal / mask primitives ──────────────────────────────────────────
function _v2UpdateRules() {
  document
    .querySelectorAll("#tpv2PageHost .tpv2-line")
    .forEach((l) =>
      l.classList.toggle(
        "has-hidden",
        l.querySelector(".tpv2-word.masked") !== null,
      ),
    );
}

function _v2RevealWord(i, missed) {
  const w = _v2.words[i];
  if (!w || !w.span.classList.contains("masked")) return;
  w.span.classList.remove("masked", "expected");
  w.span.classList.add("just-revealed");
  if (missed) w.span.classList.add("missed");
  setTimeout(() => w.span.classList.remove("just-revealed"), 650);
  const key = w.surah + "_" + w.ayah;
  const range = _v2.ayahRanges[key];
  if (range && i === range.end && _v2.markers[key])
    _v2.markers[key].classList.add("lit");
}

function _v2MaskWord(i) {
  const w = _v2.words[i];
  if (!w) return;
  w.span.classList.add("masked");
  w.span.classList.remove("missed", "just-revealed", "expected");
  const key = w.surah + "_" + w.ayah;
  if (_v2.markers[key]) _v2.markers[key].classList.remove("lit");
}

function _v2MarkExpected() {
  document
    .querySelectorAll("#tpv2PageHost .tpv2-word.expected")
    .forEach((el) => el.classList.remove("expected"));
  const w = _v2.words[_v2.ptr];
  if (w) w.span.classList.add("expected");
  _v2UpdateRules();
  const done = _v2.ptr >= _v2.words.length && _v2.words.length > 0;
  document.getElementById("tasmeeProPanel").classList.toggle("complete", done);
  if (done && !_v2.completeShown) {
    _v2.completeShown = true;
    const n = _v2.errors;
    showCustomToast(
      n === 0
        ? "🎉 أتممت تسميع الصفحة كاملة بلا أخطاء — أحسنت!"
        : "🎉 أتممت تسميع الصفحة — " +
            _v2Digits(n) +
            " أخطاء، راجع الكلمات الملوّنة",
    );
  }
  if (!done) _v2.completeShown = false;
}

function _v2SetPtr(p) {
  const target = Math.max(0, Math.min(p, _v2.words.length));
  while (_v2.ptr < target) {
    _v2RevealWord(_v2.ptr);
    _v2.ptr++;
  }
  while (_v2.ptr > target) {
    _v2.ptr--;
    _v2MaskWord(_v2.ptr);
  }
  _v2MarkExpected();
}

function _v2CountError(n) {
  _v2.errors += n || 1;
  if (navigator.vibrate) navigator.vibrate(60);
  const badge = document.getElementById("tpErrorBadge");
  badge.textContent = _v2Digits(_v2.errors) + " أخطاء";
  badge.classList.remove("bump");
  void badge.offsetWidth;
  badge.classList.add("bump");
  document.getElementById("tpErrorPill").textContent =
    "أخطاء " + _v2Digits(_v2.errors);
  const w = _v2.words[_v2.ptr];
  if (w) {
    w.span.classList.add("flash-err");
    setTimeout(() => w.span.classList.remove("flash-err"), 650);
  }
}

// ── Live stream matching: reveal words as they are recited ───────────
function _v2FuzzyEq(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.length > 3 && (a.startsWith(b) || b.startsWith(a))) return true;
  if (Math.abs(a.length - b.length) > 2) return false;
  // single edit tolerance for words longer than 3 chars
  if (Math.min(a.length, b.length) <= 3) return false;
  let i = 0,
    j = 0,
    edits = 0;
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

function _tpHandleStreamResult(data) {
  if (!data.transcript) return;
  const strip = document.getElementById("tpLiveStrip");
  strip.innerHTML = "";
  const spoken = data.transcript.split(/\s+/).filter(Boolean);
  spoken.slice(-8).forEach((w, i) => {
    const sp = document.createElement("span");
    sp.className = "tp-live-word";
    sp.textContent = w;
    sp.style.animationDelay = i * 0.04 + "s";
    strip.appendChild(sp);
  });

  // The worker transcribes only the last ~7s, so the transcript is a
  // sliding window: TasmeeAlign anchors at the CURRENT pointer, so words
  // already matched (or noise) are skipped and new words advance it.
  _v2ApplyAlignment(_v2Align(spoken, _v2.ptr));
}

// Reveal what was recited; every skipped word is a mistake.
function _v2ApplyAlignment(r) {
  if (r.ptr <= _v2.ptr) return false;
  for (let i = _v2.ptr; i < r.ptr; i++) _v2RevealWord(i, r.missed.includes(i));
  _v2.ptr = r.ptr;
  if (r.missed.length) _v2CountError(r.missed.length);
  _v2MarkExpected();
  return true;
}

// ── Final chunk result (worker 'result' → _tarteelOnMsg) ─────────────
function _aiHandleResult(result) {
  _tarteelProcessing = false;
  document.getElementById("tpMicBtn").className = "tp-mic-btn";
  document.getElementById("tpRecTimer").textContent = "00:00";
  document.getElementById("tpLiveStrip").classList.remove("active");
  const spoken = ((result && result.transcript) || "")
    .split(/\s+/)
    .filter(Boolean);

  // 1. Word by word from the pointer: reveals only what was actually recited.
  if (spoken.length && _v2ApplyAlignment(_v2Align(spoken, _v2.ptr))) return;

  // 2. Nothing new matched word by word. A failed recognition is not the
  //    reciter's mistake, so it is never counted as one.
  if (!result || !result.surah) {
    if (spoken.length || _v2.ptr < _v2.words.length)
      showCustomToast(
        "لم أتعرّف على التلاوة بوضوح — اقترب من الميكروفون وأعد المحاولة",
      );
    return;
  }
  const key = result.surah + "_" + result.ayah;
  const range = _v2.ayahRanges[key];
  if (!range) {
    showCustomToast(
      (result.surahName || "سورة") +
        " — الآية " +
        _v2Digits(result.ayah) +
        " ليست في هذه الصفحة",
    );
    _v2CountError(); // a different passage was recited
    return;
  }
  if (_v2.ptr > range.end) return; // already recited, nothing to add
  // 3. The verse match is a whole-ayah guess: trust it to reveal the ayah only
  //    when it is close, otherwise point the reciter back to where they are.
  if ((result.score || 0) < 0.75) {
    showCustomToast(
      "سمعتُ الآية " +
        _v2Digits(result.ayah) +
        " بشكل جزئي — تابع من الكلمة المظلّلة",
    );
    return;
  }
  if (_v2.ptr < range.start) {
    const skipped = range.start - _v2.ptr;
    for (let i = _v2.ptr; i < range.start; i++) _v2RevealWord(i, true);
    _v2.ptr = range.start;
    _v2CountError(skipped);
    showCustomToast("انتقلت إلى آية متقدمة — راجع الكلمات الملوّنة قبلها");
  }
  _v2SetPtr(range.end + 1);
  showCustomToast(
    "✓ " +
      (result.surahName ? result.surahName + " — " : "") +
      "الآية " +
      _v2Digits(result.ayah),
  );
}

// ── Panel lifecycle ───────────────────────────────────────────────────
async function _v2Open(pageNumber) {
  try {
    await _v2LoadQuranText();
  } catch (e) {
    showCustomToast("تعذر تحميل نص المصحف");
    return;
  }
  if (!db || !dbReady) {
    showCustomToast("قاعدة البيانات غير جاهزة بعد — أعد المحاولة");
    return;
  }
  _v2.page = pageNumber;
  _v2.errors = 0;
  _v2.peek = false;
  _v2.completeShown = false;

  document.getElementById("tpPageLabel").textContent =
    "صفحة " + _v2Digits(pageNumber);
  const badge = document.getElementById("tpErrorBadge");
  badge.textContent = "٠ أخطاء";
  badge.setAttribute("aria-live", "polite");
  document.getElementById("tpErrorPill").textContent = "أخطاء ٠";
  const surah =
    typeof SURAH_MAP !== "undefined" &&
    [...SURAH_MAP].reverse().find((s) => pageNumber >= s.page);
  document.getElementById("tpv2Surah").textContent = surah
    ? "سورة " + surah.name
    : "";

  const mb = document.getElementById("tpMicBtn");
  mb.className = "tp-mic-btn";
  document.getElementById("tpMicIcon").style.display = "";
  document.getElementById("tpStopIcon").style.display = "none";
  document.getElementById("tpEyeBtn").classList.remove("active");
  document.getElementById("tasmeeProPanel").classList.remove("complete");

  document.getElementById("tasmeeProPanel").style.display = "flex";
  document.body.style.overflow = "hidden";
  requestAnimationFrame(() => _v2RenderPage(pageNumber));

  if (!localStorage.getItem("tpv2_marker_hint")) {
    localStorage.setItem("tpv2_marker_hint", "1");
    setTimeout(
      () => showCustomToast("💡 اضغط على رقم أي آية للبدء من عندها"),
      900,
    );
  }
}

async function startAITasmee() {
  if (!_tarteelReady) return;
  closeTarteelSheet();
  _v2Open(currentPage);
}

function closeTasmeePro() {
  _tarteelTasmeeMode = false;
  _tp.recording = false;
  _v2ReleaseWakeLock();
  clearInterval(_tp.timerInterval);
  clearInterval(_tpStreamTimer);
  if (_tp.stream) {
    _tp.stream.getTracks().forEach((t) => t.stop());
    _tp.stream = null;
  }
  if (_tpScriptProc) {
    _tpScriptProc.disconnect();
    _tpScriptProc = null;
  }
  if (_tpAudioCtx) {
    _tpAudioCtx.close().catch(() => {});
    _tpAudioCtx = null;
  }
  _tpAllSamples = [];
  _v2BufferLen = 0;
  _v2.words = [];
  _v2.markers = {};
  _v2.ayahRanges = {};
  _v2.ptr = 0;
  const host = document.getElementById("tpv2PageHost");
  if (host) host.innerHTML = "";
  document.getElementById("tpLiveStrip").classList.remove("active");
  document.getElementById("tpRecDot").className = "tp-rec-dot";
  document.getElementById("tasmeeProPanel").style.display = "none";
  document.body.style.overflow = "";
}

// ── Dock actions ──────────────────────────────────────────────────────
function tpToggleText() {
  _v2.peek = !_v2.peek;
  document.getElementById("tpEyeBtn").classList.toggle("active", _v2.peek);
  document.getElementById("tpv2PageHost").classList.toggle("peek", _v2.peek);
}

function tpPrev() {
  // step one word back
  _v2SetPtr(_v2.ptr - 1);
}

function tpSkipBack() {
  // re-mask the previous ayah and retry it
  const prev = _v2.words[_v2.ptr - 1];
  if (!prev) return;
  const range = _v2.ayahRanges[prev.surah + "_" + prev.ayah];
  _v2SetPtr(range ? range.start : 0);
  showCustomToast("أُعيد إخفاء الآية — أعد تلاوتها");
}

// start the session from any ayah: tap its medallion — everything before
// it is revealed as context, recitation begins at that ayah
function _v2StartFromAyah(surah, ayah) {
  const range = _v2.ayahRanges[surah + "_" + ayah];
  if (!range) return;
  _v2SetPtr(range.start);
  showCustomToast("البدء من الآية " + _v2Digits(ayah));
}

// ── Recording: rolling 12s buffer instead of unbounded accumulation ──
// ui-extras' version merged and structured-cloned the WHOLE recording to
// the worker every 1.8s (and ran the final inference on all of it), which
// got slower the longer you recited. The worker only looks at the last 7s
// anyway, so keep a 12s window: constant cost no matter how long the
// session runs, and the final 'recognize' stays fast and meaningful.
const _V2_BUFFER_SAMPLES = 16000 * 12;
let _v2BufferLen = 0;

function _v2MergeBuffer() {
  const merged = new Float32Array(_v2BufferLen);
  let pos = 0;
  _tpAllSamples.forEach((c) => {
    merged.set(c, pos);
    pos += c.length;
  });
  return merged;
}

// Keep the screen on while reciting: the page is the only prompt the reciter has.
async function _v2KeepAwake() {
  try {
    if ("wakeLock" in navigator && !_v2.wakeLock)
      _v2.wakeLock = await navigator.wakeLock.request("screen");
  } catch (e) {
    _v2.wakeLock = null; // not allowed (battery saver, hidden tab): not an error
  }
}

function _v2ReleaseWakeLock() {
  if (_v2.wakeLock) _v2.wakeLock.release().catch(() => {});
  _v2.wakeLock = null;
}

async function tpToggleRecord() {
  if (!_tarteelReady) return;
  if (_tp.recording) {
    _tp.recording = false;
    _v2ReleaseWakeLock();
    clearInterval(_tp.timerInterval);
    clearInterval(_tpStreamTimer);
    document.getElementById("tpLiveStrip").classList.remove("active");
    if (_tp.stream) {
      _tp.stream.getTracks().forEach((t) => t.stop());
      _tp.stream = null;
    }
    if (_tpScriptProc) {
      _tpScriptProc.disconnect();
      _tpScriptProc = null;
    }
    if (_tpAudioCtx) {
      _tpAudioCtx.close().catch(() => {});
      _tpAudioCtx = null;
    }
    document.getElementById("tpMicIcon").style.display = "";
    document.getElementById("tpStopIcon").style.display = "none";
    document.getElementById("tpRecDot").className = "tp-rec-dot";
    if (_v2BufferLen > 16000 * 0.8) {
      const merged = _v2MergeBuffer();
      _tpAllSamples = [];
      _v2BufferLen = 0;
      _tarteelTasmeeMode = true;
      document.getElementById("tpMicBtn").className = "tp-mic-btn processing";
      // limit the verse match to this page's ayahs: faster, and a page
      // recitation can't be mistaken for a similar ayah elsewhere
      _tarteelWorker.postMessage(
        {
          type: "recognize",
          audio: merged,
          candidates: Object.keys(_v2.ayahRanges),
        },
        [merged.buffer],
      );
    } else {
      _tpAllSamples = [];
      _v2BufferLen = 0;
      document.getElementById("tpMicBtn").className = "tp-mic-btn";
      document.getElementById("tpRecTimer").textContent = "00:00";
    }
  } else {
    try {
      _tp.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      _tpAudioCtx = new AudioContext({ sampleRate: 16000 });
      const src = _tpAudioCtx.createMediaStreamSource(_tp.stream);
      _tpScriptProc = _tpAudioCtx.createScriptProcessor(4096, 1, 1);
      _tpAllSamples = [];
      _v2BufferLen = 0;
      _tpScriptProc.onaudioprocess = (ev) => {
        if (!_tp.recording) return;
        _tpAllSamples.push(new Float32Array(ev.inputBuffer.getChannelData(0)));
        _v2BufferLen += 4096;
        while (_v2BufferLen > _V2_BUFFER_SAMPLES && _tpAllSamples.length > 1) {
          _v2BufferLen -= _tpAllSamples.shift().length;
        }
      };
      src.connect(_tpScriptProc);
      _tpScriptProc.connect(_tpAudioCtx.destination);
      _tp.recording = true;
      _tp.timerStart = Date.now();
      _tp.timerInterval = setInterval(() => {
        const s = Math.floor((Date.now() - _tp.timerStart) / 1000);
        document.getElementById("tpRecTimer").textContent =
          String(Math.floor(s / 60)).padStart(2, "0") +
          ":" +
          String(s % 60).padStart(2, "0");
      }, 1000);
      _tpStreamTimer = setInterval(() => {
        if (!_tp.recording || _v2BufferLen < 16000 * 1.2) return;
        _tarteelWorker.postMessage({ type: "stream", audio: _v2MergeBuffer() });
      }, 1500);
      document.getElementById("tpLiveStrip").classList.add("active");
      document.getElementById("tpLiveStrip").innerHTML =
        '<span class="tp-live-word" style="opacity:0.6;animation:none">جاري الاستماع...</span>';
      document.getElementById("tpMicBtn").className = "tp-mic-btn recording";
      document.getElementById("tpMicIcon").style.display = "none";
      document.getElementById("tpStopIcon").style.display = "";
      document.getElementById("tpRecDot").className = "tp-rec-dot recording";
      _v2KeepAwake();
    } catch (err) {
      _tpShowError(_tarteelMicErrorText(err));
    }
  }
}

window.addEventListener("resize", () => {
  if (document.getElementById("tasmeeProPanel").style.display === "none")
    return;
  cancelAnimationFrame(_v2.fitRaf);
  _v2.fitRaf = requestAnimationFrame(_v2FitFont);
});

// glyph widths change once Scheherazade/marker fonts arrive → refit
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    if (document.getElementById("tasmeeProPanel").style.display !== "none")
      _v2FitFont();
  });
}

// Test/demo hook: open the panel without the speech model (mic disabled
// until the model is downloaded, but rendering is fully inspectable).
window.tpv2OpenDemo = function (page) {
  _v2Open(page || currentPage);
};
window._tpv2 = _v2;
