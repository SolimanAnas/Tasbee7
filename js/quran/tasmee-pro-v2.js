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
  // every mistake this session, for the mistakes list:
  // {kind: "missed", page, i, surah, ayah, text} or {kind: "other", surah, ayah}
  mistakes: [],
  peek: false,
  quranIndex: null, // "s_a" -> {words:[], surahName}
  fitRaf: null,
  completeShown: false, // the "page complete" toast shows once per page
  wakeLock: null,
  // live following
  heard: 0, // words matched since recording started (0 = still finding the place)
  stall: 0, // live windows in a row that heard words but matched none
  carry: [], // last words of the previous page, so a turn doesn't re-match them
  follow: null, // what TasmeeAlign.follow remembers between windows
  mismatch: null, // distinct recent failed live windows; not scoring state
  mismatchNoticeAt: -Infinity,
  streamSentAt: 0, // when the window now with the worker was sent (0 = none)
  streamSentEnd: 0, // audio sample count at the end of that window
  turnTimer: null,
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

function _v2Align(spoken, ptr, opts) {
  if (window.TasmeeAlign)
    return window.TasmeeAlign.align(spoken, _v2.words, ptr, opts);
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
  await _v2AddQpc(idx);
  _v2.quranIndex = idx;
  return idx;
}

// The page font (KFGQPC UthmanicHafs) is made for the King Fahd Complex "QPC
// Hafs" encoding. quran.json is the Tanzil encoding, which that font draws with
// a black dotted circle in place of the small high rounded zero (كَانُوا۟,
// أُو۟لَٰٓئِكَ). Draw each word from data/quran-qpc.json, as the text mushaf and
// takrar do, and keep the quran.json words for matching. An ayah whose QPC
// words don't have exactly the same letters keeps its quran.json words.
function _v2LoadTextSource() {
  if (window.QuranTextSource) return Promise.resolve(window.QuranTextSource);
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = new URL("../js/quran-text-source.js", location.href).href;
    s.onload = () => resolve(window.QuranTextSource || null);
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
  });
}
async function _v2AddQpc(idx) {
  try {
    const S = await _v2LoadTextSource();
    if (!S || !S.qpcTokens) return;
    const res = await fetch("../data/quran-qpc.json");
    if (!res.ok) return;
    const surahs = (await res.json()).surahs;
    if (!Array.isArray(surahs)) return;
    Object.keys(idx).forEach((key) => {
      const [s, a] = key.split("_").map(Number);
      const t = surahs[s - 1] && surahs[s - 1][a - 1];
      const disp = typeof t === "string" && S.qpcTokens(idx[key].words, t);
      if (disp && disp.length === idx[key].words.length) idx[key].disp = disp;
    });
  } catch {
    /* keep the quran.json words */
  }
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
  _v2.mismatch = null;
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
      const shown =
        entry && entry.disp ? _v2RectText(rect, maxW, entry.disp) : text;
      const norm = _v2Norm(text);
      const sp = document.createElement("span");
      sp.textContent = shown;
      // pure ornaments (۞ rub-el-hizb, sajdah sign…) are never recited:
      // keep them visible and out of the matching sequence. A pause mark the
      // QPC text writes on its word leaves nothing to draw here.
      if (!/[ء-ي]/.test(norm)) {
        if (!shown.trim()) return;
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
  _v2RefitWhenFontReady();
}

// The page font is only fetched once the panel first shows Quran text, so the
// first fit can measure the fallback font and leave the text small. Fit again
// as soon as the real font has arrived.
function _v2RefitWhenFontReady() {
  const fonts = document.fonts;
  if (!fonts || !fonts.load) return;
  const face = _V2_PROBE_PX + 'px "UthmanicHafs"';
  if (fonts.check(face)) return;
  fonts
    .load(face)
    .then(() => {
      if (document.getElementById("tasmeeProPanel").style.display !== "none")
        requestAnimationFrame(_v2FitFont);
    })
    .catch(() => {});
}

// Scale text to the page: as large as the widest line allows, so the words
// fill the width instead of floating in tall rows. Content width is summed
// from children (scrollWidth misses the half that centered/justified RTL
// lines spill on the inline-start side). Returns the widest line's width as
// a share of the line box (1 = exactly fits).
function _v2LineRatio(host) {
  let worst = 0;
  host.querySelectorAll(".tpv2-line").forEach((l) => {
    if (!l.clientWidth || !l.children.length) return;
    const gap = parseFloat(getComputedStyle(l).columnGap) || 0;
    let w = gap * (l.children.length - 1);
    for (const c of l.children) w += c.offsetWidth;
    worst = Math.max(worst, w / l.clientWidth);
  });
  return worst;
}

const _V2_PROBE_PX = 20;
const _V2_MAX_PX = 64;
// rows spread out to fill the page height, up to this many ems apart; past
// that (short pages, wide screens) the page closes up and is centred
const _V2_ROW_EM = 2.6;

function _v2FitFont() {
  const host = document.getElementById("tpv2PageHost");
  if (!host) return;
  // measure the full stage first, then decide whether rows should close up
  host.classList.remove("compact");
  host.style.removeProperty("--tpv2-row");
  const rows = host.children.length || 15;
  const rowH = host.clientHeight / rows;
  host.style.fontSize = _V2_PROBE_PX + "px";
  const ratio = _v2LineRatio(host);
  let fs = ratio > 0 ? (_V2_PROBE_PX / ratio) * 0.985 : _V2_PROBE_PX;
  fs = Math.max(12, Math.min(fs, rowH * 0.7, _V2_MAX_PX));
  host.style.fontSize = fs + "px";
  for (let pass = 0; pass < 3; pass++) {
    const worst = _v2LineRatio(host);
    if (worst <= 1.005) break;
    fs = Math.max(10, fs / (worst * 1.01));
    host.style.fontSize = fs + "px";
  }
  // short pages (or wide screens) would leave very big gaps between lines
  if (rowH > fs * _V2_ROW_EM) {
    host.style.setProperty("--tpv2-row", fs * _V2_ROW_EM + "px");
    host.classList.add("compact");
  }
  _v2PlaceListening();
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

function _v2RevealWord(i, missed, context) {
  const w = _v2.words[i];
  if (!w || !w.span.classList.contains("masked")) return;
  w.span.classList.remove("masked", "expected");
  if (context) {
    // shown so the page reads naturally, but it was not recited
    w.span.classList.add("context");
    return;
  }
  w.span.classList.add("just-revealed");
  if (missed) {
    w.span.classList.add("missed");
    _v2NoteMissed(i);
  }
  setTimeout(() => w.span.classList.remove("just-revealed"), 360);
  const key = w.surah + "_" + w.ayah;
  const range = _v2.ayahRanges[key];
  if (range && i === range.end && _v2.markers[key]) {
    _v2.markers[key].classList.add("lit");
    if (_tp.recording) _v2Fx("ayah");
  }
}

function _v2MaskWord(i) {
  const w = _v2.words[i];
  if (!w) return;
  // hidden again to be recited again: it is no longer a mistake
  _v2ForgetMissed(i);
  w.span.classList.add("masked");
  w.span.classList.remove(
    "missed",
    "wrong",
    "fixed",
    "just-revealed",
    "expected",
    "context",
    "current",
  );
  const key = w.surah + "_" + w.ayah;
  if (_v2.markers[key]) _v2.markers[key].classList.remove("lit");
}

function _v2MarkExpected() {
  document
    .querySelectorAll(
      "#tpv2PageHost .tpv2-word.expected, #tpv2PageHost .tpv2-word.current",
    )
    .forEach((el) => el.classList.remove("expected", "current"));
  const w = _v2.words[_v2.ptr];
  if (w) w.span.classList.add("expected");
  // A single page can contain several surahs.
  if (
    w &&
    Number(document.getElementById("tpv2Surah").dataset.number) !== w.surah
  )
    _v2SetHeader(
      _v2.page,
      SURAH_MAP.find((s) => s.number === w.surah),
    );
  // the word just recited stays highlighted until the next one is heard
  const last = _v2.words[_v2.ptr - 1];
  if (last && !last.span.classList.contains("context"))
    last.span.classList.add("current");
  _v2UpdateRules();
  const done = _v2.ptr >= _v2.words.length && _v2.words.length > 0;
  document.getElementById("tasmeeProPanel").classList.toggle("complete", done);
  // While reciting, a finished page turns to the next one and following goes on.
  if (done && _tp.recording && _v2.page < 604) {
    if (!_v2.turnTimer) {
      _v2Fx("page");
      showCustomToast(
        "✓ أتممت الصفحة " + _v2Digits(_v2.page) + " — ننتقل إلى التالية",
      );
      _v2.turnTimer = setTimeout(() => {
        _v2.turnTimer = null;
        if (_tp.recording && _v2.ptr >= _v2.words.length) _v2TurnPage();
      }, 250);
    }
    return;
  }
  if (done && !_v2.completeShown) {
    _v2.completeShown = true;
    _v2Fx("page");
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

// ── Mistakes: the count, and the list it opens ──────────────────────
function _v2NoteMissed(i) {
  const w = _v2.words[i];
  if (!w) return;
  const page = _v2.page;
  if (
    _v2.mistakes.some(
      (m) => m.kind === "missed" && m.page === page && m.i === i,
    )
  )
    return;
  _v2.mistakes.push({
    kind: "missed",
    page,
    i,
    surah: w.surah,
    ayah: w.ayah,
    text: w.span.textContent.trim() || w.word,
  });
}

function _v2ForgetMissed(i) {
  const page = _v2.page;
  const at = _v2.mistakes.findIndex(
    (m) => m.kind !== "other" && m.page === page && m.i === i,
  );
  if (at < 0) return;
  _v2.mistakes.splice(at, 1);
  _v2ShowErrorCount(false);
}

function _v2MistakeAt(i) {
  return _v2.mistakes.find(
    (m) => m.kind !== "other" && m.page === _v2.page && m.i === i,
  );
}

// Words on this page counted as mistakes and not said again since.
function _v2Flagged() {
  return _v2.mistakes
    .filter((m) => m.kind !== "other" && m.page === _v2.page && !m.fixed)
    .map((m) => m.i);
}

// A word said, but not this word. heard: the letters the recogniser wrote.
function _v2NoteWrong(i, heard) {
  const w = _v2.words[i];
  if (!w || _v2MistakeAt(i)) return false;
  w.span.classList.add("wrong");
  _v2.mistakes.push({
    kind: "wrong",
    page: _v2.page,
    i,
    surah: w.surah,
    ayah: w.ayah,
    text: w.span.textContent.trim() || w.word,
    heard: heard || "",
  });
  return true;
}

// The reciter went back and said a mistaken word correctly: it stays in the
// list, marked as corrected, and no longer counts.
function _v2NoteFixed(i) {
  const m = _v2MistakeAt(i);
  const w = _v2.words[i];
  if (!m || m.fixed || !w) return false;
  m.fixed = true;
  w.span.classList.remove("missed", "wrong");
  w.span.classList.add("fixed");
  return true;
}

// From the list: the reciter says this one was not a mistake.
function _v2Dismiss(m) {
  const at = _v2.mistakes.indexOf(m);
  if (at < 0) return;
  _v2.mistakes.splice(at, 1);
  const w = m.page === _v2.page ? _v2.words[m.i] : null;
  if (w) w.span.classList.remove("missed", "wrong", "fixed");
  _v2ShowErrorCount(false);
  _v2FillErrors();
}

// Called after a mistake was found. Missed words are already in the list
// (_v2RevealWord notes each one); a passage from elsewhere is added here.
function _v2CountError(other) {
  if (other) _v2.mistakes.push(Object.assign({ kind: "other" }, other));
  _v2Fx("mistake");
  _v2ShowErrorCount(true);
  const w = _v2.words[_v2.ptr];
  if (w) {
    w.span.classList.add("flash-err");
    setTimeout(() => w.span.classList.remove("flash-err"), 650);
  }
}

function _v2ShowErrorCount(bump) {
  _v2.errors = _v2.mistakes.filter((m) => !m.fixed).length;
  const n = _v2Digits(_v2.errors);
  const label = _v2.errors ? "عرض الأخطاء: " + n : "لا أخطاء";
  const pill = document.getElementById("tpErrorPill");
  const count = document.getElementById("tpErrCount");
  count.textContent = n;
  pill.setAttribute("aria-label", label);
  pill.classList.toggle("has-errors", _v2.errors > 0);
  if (bump) {
    count.classList.remove("bump");
    void count.offsetWidth;
    count.classList.add("bump");
  }
  const sheet = document.getElementById("tpErrSheet");
  if (sheet && !sheet.hidden) _v2FillErrors();
}

function _v2AyahName(surah, ayah) {
  const e = _v2.quranIndex && _v2.quranIndex[surah + "_" + ayah];
  const name = e && e.surahName ? e.surahName.replace(/^سورة\s+/, "") : "";
  return (name ? name + " " : "") + _v2Digits(ayah);
}

function _v2El(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}

// The list: one row per ayah, its missed words as buttons that show the word
// on the page; a passage recited from elsewhere gets a row of its own.
function _v2FillErrors() {
  const list = document.getElementById("tpErrList");
  const sum = document.getElementById("tpErrSummary");
  list.textContent = "";
  if (!_v2.mistakes.length) {
    sum.textContent = "لا أخطاء حتى الآن — أحسنت.";
    return;
  }
  const count = (f) => _v2.mistakes.filter(f).length;
  const missed = count((m) => m.kind === "missed" && !m.fixed);
  const wrong = count((m) => m.kind === "wrong" && !m.fixed);
  const other = count((m) => m.kind === "other");
  const fixed = count((m) => m.fixed);
  const parts = [];
  if (missed) parts.push(_v2Digits(missed) + " كلمة لم تُتلَ");
  if (wrong) parts.push(_v2Digits(wrong) + " كلمة قُرئت بغير لفظها");
  if (other) parts.push(_v2Digits(other) + " من موضع آخر");
  if (fixed) parts.push(_v2Digits(fixed) + " صحّحتها بنفسك");
  sum.textContent =
    parts.join("، ") +
    ". اضغط على كلمة لتراها في الصفحة، أو على ✕ إن لم تكن خطأ.";

  const rows = [];
  const byAyah = {};
  _v2.mistakes.forEach((m) => {
    if (m.kind === "other") {
      rows.push({ other: m });
      return;
    }
    const key = m.page + ":" + m.surah + "_" + m.ayah;
    if (!byAyah[key]) {
      byAyah[key] = { page: m.page, surah: m.surah, ayah: m.ayah, words: [] };
      rows.push(byAyah[key]);
    }
    byAyah[key].words.push(m);
  });
  rows.forEach((r) => {
    const li = _v2El("li", "tpv2-err-row");
    if (r.other) {
      li.classList.add("other");
      li.appendChild(_v2El("span", "tpv2-err-where", "تلاوة من موضع آخر"));
      li.appendChild(
        _v2El(
          "span",
          "tpv2-err-note",
          "سُمعت الآية " +
            _v2AyahName(r.other.surah, r.other.ayah) +
            " وهي ليست في هذه الصفحة",
        ),
      );
      list.appendChild(li);
      return;
    }
    const head = _v2El(
      "span",
      "tpv2-err-where",
      "الآية " + _v2AyahName(r.surah, r.ayah),
    );
    if (r.page !== _v2.page)
      head.appendChild(
        _v2El("span", "tpv2-err-page", " · صفحة " + _v2Digits(r.page)),
      );
    li.appendChild(head);
    const words = _v2El("span", "tpv2-err-words");
    r.words
      .sort((a, b) => a.i - b.i)
      .forEach((m) => {
        const kind = m.fixed ? "fixed" : m.kind;
        const tag = {
          missed: "لم تُتلَ",
          wrong: "بغير لفظها",
          fixed: "صُحّحت",
        }[kind];
        const chip = _v2El("span", "tpv2-err-chip " + kind);
        const b = _v2El("button", "tpv2-err-word", m.text);
        b.type = "button";
        b.setAttribute("aria-label", "أرني الكلمة " + m.text + "، " + tag);
        b.onclick = () => _v2ShowMistake(m);
        b.appendChild(_v2El("small", "tpv2-err-tag", tag));
        const x = _v2El("button", "tpv2-err-dismiss", "✕");
        x.type = "button";
        x.setAttribute("aria-label", "ليست خطأ: " + m.text);
        x.onclick = () => _v2Dismiss(m);
        chip.append(b, x);
        words.appendChild(chip);
      });
    li.appendChild(words);
    list.appendChild(li);
  });
}

function tpShowErrors() {
  const sheet = document.getElementById("tpErrSheet");
  if (!sheet) return;
  _v2FillErrors();
  sheet.hidden = false;
  requestAnimationFrame(() => sheet.classList.add("open"));
  const close = sheet.querySelector(".tpv2-errsheet-close");
  if (close) close.focus();
}

function tpCloseErrors() {
  const sheet = document.getElementById("tpErrSheet");
  if (!sheet || sheet.hidden) return;
  sheet.classList.remove("open");
  setTimeout(() => {
    sheet.hidden = true;
  }, 220);
}

// Close the list and point at the word on the page.
function _v2ShowMistake(m) {
  if (m.page !== _v2.page) {
    showCustomToast("هذه الكلمة في الصفحة " + _v2Digits(m.page));
    return;
  }
  const w = _v2.words[m.i];
  if (!w) return;
  tpCloseErrors();
  w.span.scrollIntoView({ block: "center", behavior: "smooth" });
  w.span.classList.remove("found");
  void w.span.offsetWidth;
  w.span.classList.add("found");
  setTimeout(() => w.span.classList.remove("found"), 2400);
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
  // Ignore in-flight audio from before a manual destination change.
  if (data.destination != null && data.destination !== _v2Destination) return;
  // the worker is free again: send the next window straight away
  _v2.streamSentAt = 0;
  _v2StreamNext();
  if (!data.transcript) return;
  const spoken = data.transcript.split(/\s+/).filter(Boolean);

  // Letter by letter against the page around the pointer (TasmeeAlign.follow):
  // one misheard word no longer stops the following, and a skipped word is a
  // mistake only once two windows agree.
  if (_v2Follow(spoken)) return;

  // Older word-by-word matching, kept for when tasmee-align.js is missing.
  // The worker transcribes only the last few seconds, so the transcript is a
  // sliding window. Drop its start where it repeats words already matched,
  // then align the rest from the CURRENT pointer.
  const A = window.TasmeeAlign;
  const fresh = A ? A.trimOverlap(spoken, _v2Recited()) : spoken;
  if (_v2ApplyAlignment(_v2Align(fresh, _v2.ptr, { confirmSkips: true }))) {
    _v2.stall = 0;
    return;
  }
  if (fresh.length >= 3) _v2.stall++;
  // Not following yet (the reciter began somewhere other than the pointer),
  // or lost for two windows in a row: find the place on the page.
  if (_v2.heard === 0 || _v2.stall >= 2) _v2Relocate(spoken);
}

// What follow() remembers between windows: words already heard and words
// that look skipped (a skip counts once a second window agrees), and a jump
// waiting for the next window. Forgotten when the pointer or page changes
// any other way (a tap on an ayah, a step back, a new page).
function _v2FollowState() {
  const f = _v2.follow;
  if (f && f.page === _v2.page && f.ptr === _v2.ptr && f.n === _v2.words.length)
    return f;
  _v2.follow = {
    page: _v2.page,
    ptr: _v2.ptr,
    n: _v2.words.length,
    skips: [],
    seen: [],
    jump: null,
    unclear: {},
  };
  return _v2.follow;
}

// A failed partial window is not enough to warn: wait for three informative
// windows with new words in each. Overlapping copies, clipped fragments and
// noise cannot vote repeatedly. This never changes matching or mistake counts.
function _v2ObserveMismatch(spoken, lost) {
  if (!_tp.recording) return;
  if (!lost) {
    _v2.mismatch = null;
    return;
  }
  const words = spoken.map(_v2Norm).filter((word) => /^[ء-ي]{2,}$/.test(word));
  const evidence = [...new Set(words.filter((word) => word.length >= 3))];
  if (words.length < 4 || evidence.length < 3 || words.join("").length < 15)
    return;

  const now = performance.now();
  if (!_v2.mismatch || now - _v2.mismatch.at > 12000)
    _v2.mismatch = { at: now, windows: 0, seen: new Set(), notified: false };
  const run = _v2.mismatch;
  if (run.notified || evidence.filter((word) => !run.seen.has(word)).length < 2)
    return;
  evidence.forEach((word) => run.seen.add(word));
  run.at = now;
  run.windows++;
  if (run.windows < 3 || now - _v2.mismatchNoticeAt < 10000) return;

  run.notified = true;
  _v2.mismatchNoticeAt = now;
  _v2Fx("notice");
  showCustomToast(
    '<span class="tpv2-mismatch-toast">لم تتطابق التلاوة مع هذه الصفحة. تأكّد من الصفحة ثم تابع.</span>',
  );
}

// Follow one window of recognised words. Returns false only when
// tasmee-align.js has no follow(), so the caller can use the old matching.
function _v2Follow(spoken) {
  const A = window.TasmeeAlign;
  if (!A || !A.follow || !_v2.words.length) return false;
  const f = _v2FollowState();
  const starting = _v2.heard === 0;
  const r = A.follow(spoken, _v2.words, _v2.ptr, {
    back: _v2.carry,
    starting,
    wide: _v2.stall >= 2,
    seenSkips: f.skips,
    seenHeard: f.seen,
    seenJump: f.jump,
    seenUnclear: f.unclear,
    flagged: _v2Flagged(),
  });
  _v2ObserveMismatch(spoken, r.lost);
  if (r.lost) _v2.stall++;
  else if (r.found) _v2.stall = 0;
  f.jump = r.pendingJump;
  f.unclear = r.unclear || {};
  r.pendingSkips.forEach((k) => f.skips.includes(k) || f.skips.push(k));
  r.seen.forEach((k) => k >= _v2.ptr && !f.seen.includes(k) && f.seen.push(k));
  let fixed = false;
  (r.corrected || []).forEach((k) => {
    if (_v2NoteFixed(k)) fixed = true;
  });
  // a wrong word is often found once the pointer has passed it
  const wrongNow = (list, upto) => {
    let n = 0;
    (list || []).forEach((m) => {
      if (m.i < upto && _v2NoteWrong(m.i, m.heard)) n++;
    });
    return n;
  };
  if (r.ptr <= _v2.ptr) {
    if (wrongNow(r.wrong, _v2.ptr)) _v2CountError();
    else if (fixed) {
      _v2ShowErrorCount(false);
      _v2Fx("fixed");
    }
    return true;
  }

  const from = _v2.ptr;
  for (let i = from; i < r.ptr; i++)
    _v2RevealWord(i, r.missed.includes(i), r.context.includes(i));
  _v2.ptr = r.ptr;
  _v2.heard += Math.max(1, r.matched);
  f.ptr = r.ptr;
  f.skips = f.skips.filter((k) => k >= r.ptr);
  f.seen = f.seen.filter((k) => k >= r.ptr);
  if (wrongNow(r.wrong, r.ptr) || r.missed.length) _v2CountError();
  else if (fixed) {
    _v2ShowErrorCount(false);
    _v2Fx("fixed");
  }
  if (r.jumped) {
    const w = _v2.words[from + r.context.length];
    if (r.context.length && w)
      showCustomToast("بدأتَ من الآية " + _v2Digits(w.ayah) + " — أتابع معك");
    else if (r.missed.length)
      showCustomToast("انتقلت إلى آية متقدمة — راجع الكلمات الملوّنة قبلها");
  }
  _v2MarkExpected();
  return true;
}

// What was already matched, oldest first: the tail of this page, after the
// last words of the previous page when the page has just turned.
function _v2Recited() {
  const mine = _v2.words.slice(Math.max(0, _v2.ptr - 12), _v2.ptr);
  return mine.length >= 2 ? mine : _v2.carry.concat(mine);
}

// Reveal what was recited; every skipped word is a mistake.
function _v2ApplyAlignment(r) {
  if (r.ptr <= _v2.ptr) return false;
  for (let i = _v2.ptr; i < r.ptr; i++) _v2RevealWord(i, r.missed.includes(i));
  _v2.ptr = r.ptr;
  _v2.heard += r.matched;
  if (r.missed.length) _v2CountError();
  _v2MarkExpected();
  return true;
}

// Find where the reciter is on the page and follow from there. At the start
// of a recording the words before that place are shown as context (the
// reciter chose where to begin); later, jumping ahead skips words, and those
// count as mistakes. Going back to repeat a passage is never a mistake.
function _v2Relocate(spoken, exact = false) {
  const A = window.TasmeeAlign;
  if (!A || !_v2.words.length) return;
  const starting = _v2.heard === 0;
  const loc = A.locate(spoken, _v2.words, _v2.ptr, {
    minRun: starting ? 3 : 4,
    exact,
  });
  if (!loc || loc.ambiguous || loc.end <= _v2.ptr) return;
  const skipped = Math.max(0, loc.start - _v2.ptr);
  for (let i = _v2.ptr; i < loc.start; i++)
    _v2RevealWord(i, !starting, starting);
  for (let i = Math.max(_v2.ptr, loc.start); i < loc.end; i++) _v2RevealWord(i);
  _v2.ptr = loc.end;
  _v2.heard += loc.length;
  _v2.stall = 0;
  const w = _v2.words[loc.start];
  if (skipped && starting) {
    showCustomToast("بدأتَ من الآية " + _v2Digits(w.ayah) + " — أتابع معك");
  } else if (skipped) {
    _v2CountError();
    showCustomToast("انتقلت إلى آية متقدمة — راجع الكلمات الملوّنة قبلها");
  }
  _v2MarkExpected();
}

// The page is done while reciting: render the next page and keep following.
function _v2TurnPage() {
  if (_v2.page >= 604) return;
  _v2.carry = _v2.words.slice(-12).map((w) => ({ norm: w.norm, alt: w.alt }));
  const next = _v2.page + 1;
  _v2.page = next;
  _v2.completeShown = false;
  _v2SetHeader(next);
  _v2RenderPage(next);
  // keep the mushaf behind the panel on the same page
  if (typeof goToPage === "function") goToPage(next);
}

// Header: surah name and page number.
function _v2SetHeader(pageNumber, selected) {
  const surah =
    selected || [...SURAH_MAP].reverse().find((s) => pageNumber >= s.page);
  const name = document.getElementById("tpv2Surah");
  name.dataset.number = surah.number;
  name.querySelector("span").textContent =
    _v2Digits(surah.number) + " - " + surah.name;
  name.setAttribute(
    "aria-label",
    "اختر السورة: " + surah.name + "، " + _v2Digits(surah.number),
  );
  document.querySelector("#tpPageLabel span").textContent =
    "صفحة " + _v2Digits(pageNumber);
}

function _v2Pick(button) {
  const dialog = document.getElementById("tpDestination");
  if (_v2Choosing || dialog.open) return;
  const input = document.getElementById("tpPickInput");
  const byPage = button.id === "tpPageLabel";
  document.getElementById("tpPickTitle").textContent = byPage
    ? "اختر الصفحة"
    : "اختر السورة";
  document.getElementById("tpPickGo").hidden = !byPage;
  input.inputMode = byPage ? "numeric" : "search";
  input.placeholder = byPage
    ? "رقم الصفحة من ١ إلى ٦٠٤"
    : "ابحث باسم السورة أو رقمها";
  input.setAttribute("aria-label", input.placeholder);
  input.value = byPage ? _v2Digits(_v2.page) : "";
  _v2FilterPick();
  button.focus();
  dialog.showModal();
  input.select();
  dialog.querySelector("[aria-current]")?.scrollIntoView({ block: "center" });
}

function _v2PickText(value) {
  return value
    .trim()
    .replace(/[٠-٩۰-۹]/g, (d) => d.charCodeAt(0) % 16)
    .replace(/[أإآ]/g, "ا")
    .replace(/[ً-ْ]/g, "");
}

function _v2FilterPick() {
  const input = document.getElementById("tpPickInput");
  const list = document.getElementById("tpPickList");
  const error = document.getElementById("tpPickError");
  error.textContent = "";
  input.removeAttribute("aria-invalid");
  list.replaceChildren();
  if (input.inputMode === "numeric") return;
  const term = _v2PickText(input.value);
  const current = Number(document.getElementById("tpv2Surah").dataset.number);
  for (const s of SURAH_MAP) {
    if (!_v2PickText(s.name).includes(term) && String(s.number) !== term)
      continue;
    const item = document.createElement("button");
    item.type = "button";
    item.textContent = _v2Digits(s.number) + " · " + s.name;
    const page = document.createElement("small");
    page.textContent = "صفحة " + _v2Digits(s.page);
    item.append(page);
    if (s.number === current) item.setAttribute("aria-current", "true");
    item.onclick = () => _v2Choose(s.page, s);
    list.append(item);
  }
  if (!list.childElementCount) error.textContent = "لا توجد سورة مطابقة";
}

function _v2SubmitPick() {
  const input = document.getElementById("tpPickInput");
  if (input.inputMode !== "numeric") {
    const list = document.getElementById("tpPickList");
    if (list.childElementCount === 1) list.firstChild.click();
    else list.firstChild?.focus();
    return;
  }
  const value = input.value
    .trim()
    .replace(/[٠-٩۰-۹]/g, (d) => d.charCodeAt(0) % 16);
  if (!/^\d{1,3}$/.test(value) || +value < 1 || +value > 604) {
    document.getElementById("tpPickError").textContent =
      "أدخل رقم صفحة من ١ إلى ٦٠٤";
    input.setAttribute("aria-invalid", "true");
    input.select();
    return;
  }
  _v2Choose(Number(value));
}

let _v2Destination = 0;
let _v2Choosing = false;
async function _v2Choose(page, surah, fromSwipe = false) {
  const dialog = document.getElementById("tpDestination");
  const panel = document.getElementById("tasmeeProPanel");
  const stillAtSource = () =>
    fromSwipe ? !dialog.open && panel.style.display !== "none" : dialog.open;
  const announce = (text) => {
    if (fromSwipe) showCustomToast(text);
    else document.getElementById("tpPickError").textContent = text;
  };
  if (_v2Choosing || !stillAtSource()) return;
  const current = Number(document.getElementById("tpv2Surah").dataset.number);
  if (page === _v2.page && (!surah || current === surah.number)) {
    if (!fromSwipe) dialog.close();
    return;
  }
  if (_tarteelTasmeeMode) {
    announce("انتظر انتهاء مراجعة التلاوة ثم أعد المحاولة");
    return;
  }
  if (_v2.started || _v2.ptr || _v2.errors) {
    const destination = _v2Destination;
    const fromPage = _v2.page;
    _v2Choosing = true;
    try {
      // AppDialog opens above the native picker; cancelling leaves its query
      // and focus intact. Capture continues while the user decides.
      const agreed = await AppDialog.confirm(
        "سيُنهى التسميع الحالي ويُمسح تقدّم الجلسة. هل تريد الانتقال؟",
        { title: "الانتقال في المصحف", ok: "انتقل", danger: true },
      );
      if (!agreed || !stillAtSource() || destination !== _v2Destination) return;
      if (fromPage !== _v2.page || _tarteelTasmeeMode) {
        announce(fromSwipe
          ? "تغيّرت جلسة التسميع. حاول الانتقال مرة أخرى."
          : "تغيّرت جلسة التسميع. اختر الصفحة أو السورة مرة أخرى.");
        return;
      }
    } finally {
      _v2Choosing = false;
    }
  }
  if (!fromSwipe) dialog.close();
  _v2Destination++;
  _v2StopCapture();
  _v2ResetPage(page);
  _v2RenderPage(page);
  if (surah) {
    _v2SetHeader(page, surah);
    const range = _v2.ayahRanges[surah.number + "_1"];
    if (range?.start) _v2SetPtr(range.start);
  }
  if (typeof goToPage === "function") goToPage(page);
}

// Use the same RTL direction, distance and flick thresholds as the Mushaf.
function _v2BindPageSwipe(stage) {
  stage.style.touchAction = "pan-y pinch-zoom";
  let start = null;
  let suppressClickUntil = 0;
  stage.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) {
      start = null;
      return;
    }
    const touch = event.touches[0];
    start = {
      id: touch.identifier, x: touch.clientX, y: touch.clientY,
      time: performance.now(), page: _v2.page, destination: _v2Destination,
      horizontal: false,
    };
  }, { passive: true });

  stage.addEventListener("touchmove", (event) => {
    if (!start) return;
    const touch = event.touches[0];
    if (event.touches.length !== 1 || touch.identifier !== start.id) {
      start = null;
      return;
    }
    const dx = Math.abs(touch.clientX - start.x);
    const dy = Math.abs(touch.clientY - start.y);
    if (!start.horizontal && dy > 12 && dy >= dx) {
      start = null;
      return;
    }
    if (dx >= 10 && dx > dy * 1.2) start.horizontal = true;
    if (start.horizontal && event.cancelable) event.preventDefault();
  }, { passive: false });

  stage.addEventListener("touchend", (event) => {
    const gesture = start;
    start = null;
    if (!gesture?.horizontal || event.touches.length) return;
    suppressClickUntil = performance.now() + 350;
    const touch = Array.from(event.changedTouches).find((t) => t.identifier === gesture.id);
    if (!touch || gesture.page !== _v2.page || gesture.destination !== _v2Destination) return;
    const dx = touch.clientX - gesture.x;
    if (Math.abs(dx) <= Math.abs(touch.clientY - gesture.y) * 1.2) return;
    const distance = Math.abs(dx);
    const threshold = Math.min(100, Math.max(55, stage.clientWidth * 0.19));
    const flick = distance > 30 && distance / Math.max(1, performance.now() - gesture.time) > 0.55;
    if (distance < threshold && !flick) return;
    const next = _v2.page + Math.sign(dx);
    if (next >= 1 && next <= 604) void _v2Choose(next, null, true);
  }, { passive: true });

  stage.addEventListener("touchcancel", () => { start = null; }, { passive: true });
  stage.addEventListener("click", (event) => {
    if (performance.now() >= suppressClickUntil) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}

// The page where an ayah starts, from the mushaf layout database.
function _v2PageOfAyah(surah, ayah) {
  try {
    const stmt = db.prepare(
      "SELECT MIN(page) p FROM ayarects WHERE soraid = ? AND ayaid = ?",
    );
    stmt.bind([surah, ayah]);
    const p = stmt.step() ? stmt.getAsObject().p : null;
    stmt.free();
    return p || null;
  } catch {
    return null;
  }
}

// A verse candidate is a hint, not proof of recitation. The worker searches
// the open page's candidates, so even different speech can name a local ayah.
// Only a complete, contiguous match of whole words can authorize the fallback.
function _v2FinalAyahMatches(spoken, key) {
  const A = window.TasmeeAlign;
  const entry = _v2.quranIndex && _v2.quranIndex[key];
  if (!A || !entry) return false;
  const heard = spoken.map(A.norm).filter((word) => /[ء-ي]/.test(word));
  const expected = entry.words
    .map(A.prepare)
    .filter((word) => /[ء-ي]/.test(word.norm));
  if (!expected.length || expected.length > heard.length) return false;
  if (
    expected.length === 1 &&
    (heard.length !== 1 || expected[0].norm.length < 4)
  )
    return false;
  return heard.some(
    (_, i) =>
      i + expected.length <= heard.length &&
      expected.every(
        ({ norm, alt }, k) => heard[i + k] === norm || heard[i + k] === alt,
      ),
  );
}

// ── Final chunk result (worker 'result' → _tarteelOnMsg) ─────────────
function _aiHandleResult(result) {
  _tarteelProcessing = false;
  _v2SetMic("ready");
  _v2Listening(false);
  const spoken = ((result && result.transcript) || "")
    .split(/\s+/)
    .filter(Boolean);

  // 1. Word by word from the pointer: reveals only what was actually recited.
  const A = window.TasmeeAlign;
  if (spoken.length && A && A.follow) {
    const before = _v2.ptr;
    _v2Follow(spoken);
    if (_v2.ptr !== before) return;
  } else {
    const fresh = A ? A.trimOverlap(spoken, _v2Recited()) : spoken;
    if (fresh.length && _v2ApplyAlignment(_v2Align(fresh, _v2.ptr))) return;
  }
  // Nothing followed yet: the reciter may have begun elsewhere on the page.
  if (spoken.length && _v2.heard === 0) {
    const before = _v2.ptr;
    _v2Relocate(spoken, true);
    if (_v2.ptr !== before) return;
  }

  // 2. Nothing new matched word by word. A failed recognition is not the
  //    reciter's mistake, so it is never counted as one.
  const key = result && result.surah ? result.surah + "_" + result.ayah : null;
  if (!key || (result.score || 0) < 0.75 || !_v2FinalAyahMatches(spoken, key)) {
    if (_v2.ptr < _v2.words.length)
      showCustomToast("لم أتمكّن من مطابقة التلاوة — تابع من موضعك");
    return;
  }
  const range = _v2.ayahRanges[key];
  // Nothing followed on this page yet and the recitation is clearly from
  // another page: open that page there instead of calling it a mistake.
  const elsewhere =
    !range && _v2.heard === 0 ? _v2PageOfAyah(result.surah, result.ayah) : null;
  if (elsewhere && elsewhere !== _v2.page) {
    _v2.page = elsewhere;
    _v2.carry = [];
    _v2.completeShown = false;
    _v2SetHeader(elsewhere);
    _v2RenderPage(elsewhere);
    if (typeof goToPage === "function") goToPage(elsewhere);
    const r = _v2.ayahRanges[key];
    if (r) {
      for (let i = 0; i < r.start; i++) _v2RevealWord(i, false, true);
      _v2.ptr = r.start;
      _v2SetPtr(r.end + 1);
      _v2.heard = r.end + 1 - r.start;
    }
    showCustomToast(
      "الآية " +
        _v2Digits(result.ayah) +
        " في الصفحة " +
        _v2Digits(elsewhere) +
        " — انتقلتُ إليها، تابع التلاوة",
    );
    return;
  }
  if (!range) {
    showCustomToast(
      (result.surahName || "سورة") +
        " — الآية " +
        _v2Digits(result.ayah) +
        " ليست في هذه الصفحة",
    );
    // a different passage was recited
    _v2CountError({ surah: result.surah, ayah: result.ayah });
    return;
  }
  if (_v2.ptr > range.end) return; // already recited, nothing to add
  // 3. The fallback is backed by a whole recited ayah, not just a guess.
  if (_v2.ptr < range.start) {
    for (let i = _v2.ptr; i < range.start; i++) _v2RevealWord(i, true);
    _v2.ptr = range.start;
    _v2CountError();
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
  _v2ResetPage(pageNumber);
  _v2FxShow();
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

function _v2ResetPage(pageNumber) {
  _v2.page = pageNumber;
  _v2.follow = null;
  _v2.errors = 0;
  _v2.mistakes = [];
  _v2.peek = false;
  _v2.completeShown = false;
  _v2.heard = 0;
  _v2.stall = 0;
  _v2.mismatchNoticeAt = -Infinity;
  _v2.carry = [];

  _v2SetHeader(pageNumber);
  _v2ShowErrorCount(false);
  tpCloseErrors();

  _v2.started = false;
  _v2TimerReset();
  _v2SetMic("idle");
  _v2SetEye();
  document.getElementById("tasmeeProPanel").classList.remove("complete");
}

function _v2StopCapture() {
  _tarteelTasmeeMode = false;
  _tp.recording = false;
  clearTimeout(_v2.turnTimer);
  _v2.turnTimer = null;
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
  _v2Listening(false);
  document.getElementById("tpRecDot").className = "tp-rec-dot";
}

function closeTasmeePro() {
  _v2Destination++;
  document.getElementById("tpDestination").close();
  tpCloseErrors();
  _v2StopCapture();
  _v2.words = [];
  _v2.markers = {};
  _v2.ayahRanges = {};
  _v2.ptr = 0;
  const host = document.getElementById("tpv2PageHost");
  if (host) host.innerHTML = "";
  document.getElementById("tasmeeProPanel").style.display = "none";
  document.body.style.overflow = "";
}

// ── Dock actions ──────────────────────────────────────────────────────
function tpToggleText() {
  _v2.peek = !_v2.peek;
  _v2SetEye();
  document.getElementById("tpv2PageHost").classList.toggle("peek", _v2.peek);
}

// «أظهر» while the text is hidden, «أخفِ» while it shows
function _v2SetEye() {
  const btn = document.getElementById("tpEyeBtn");
  btn.classList.toggle("active", _v2.peek);
  btn.setAttribute("aria-pressed", String(_v2.peek));
  btn.setAttribute("aria-label", _v2.peek ? "إخفاء النص" : "إظهار النص");
  document.getElementById("tpEyeLabel").textContent = _v2.peek
    ? "أخفِ"
    : "أظهر";
}

// ── Feedback: vibration and soft sounds ─────────────────────────────
// Every sound is a short burst of filtered noise (a soft tap, a low knock),
// never a held pitch, so nothing sounds like music or an instrument. They
// are quiet and short so the microphone hardly hears them. One button in the
// header steps through sound and vibration → vibration only → off.
const _V2_FX_KEY = "tasmeeFeedback";
const _V2_FX_MODES = {
  all: ["الصوت والاهتزاز", "tpFxAll"],
  vibrate: ["الاهتزاز فقط", "tpFxVib"],
  off: ["بلا صوت ولا اهتزاز", "tpFxOff"],
};
// vib: navigator.vibrate pattern. taps: [delay s, band Hz, Q, length s, gain]
const _V2_FX = {
  start: { rank: 1, vib: 18, taps: [[0, 1800, 1.2, 0.05, 0.16]] },
  pause: { rank: 1, vib: 12, taps: [[0, 1300, 1.2, 0.05, 0.12]] },
  ayah: { rank: 0, vib: 8, taps: [[0, 2600, 1.4, 0.035, 0.06]] },
  fixed: { rank: 1, vib: [10, 40, 10], taps: [[0, 2200, 1.4, 0.04, 0.1]] },
  notice: { rank: 2, vib: 60, taps: [[0, 520, 1.2, 0.09, 0.22]] },
  mistake: {
    rank: 3,
    vib: [35, 45, 35],
    taps: [
      [0, 260, 1.3, 0.12, 0.42],
      [0.09, 220, 1.3, 0.12, 0.32],
    ],
  },
  page: {
    rank: 2,
    vib: [15, 40, 15, 40, 40],
    taps: [
      [0, 2000, 1.3, 0.05, 0.15],
      [0.12, 2000, 1.3, 0.05, 0.15],
      [0.24, 1500, 1.3, 0.07, 0.18],
    ],
  },
};
let _v2FxCtx = null;
let _v2FxNoise = null;
let _v2FxLast = { at: 0, rank: -1 };

function _v2FxMode() {
  let m = null;
  try {
    m = localStorage.getItem(_V2_FX_KEY);
  } catch (e) {
    m = null;
  }
  return _V2_FX_MODES[m] ? m : "all";
}

// Browsers start audio only from a tap: called from the record and the
// feedback buttons.
function _v2FxWake() {
  if (_v2FxMode() !== "all") return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    if (!_v2FxCtx) {
      _v2FxCtx = new AC();
      const len = Math.round(_v2FxCtx.sampleRate * 0.25);
      _v2FxNoise = _v2FxCtx.createBuffer(1, len, _v2FxCtx.sampleRate);
      const d = _v2FxNoise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (_v2FxCtx.state === "suspended") _v2FxCtx.resume().catch(() => {});
  } catch (e) {
    _v2FxCtx = null;
  }
}

function _v2FxTap(at, band, q, len, gain) {
  const c = _v2FxCtx;
  const src = c.createBufferSource();
  src.buffer = _v2FxNoise;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = band;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  src.connect(f).connect(g).connect(c.destination);
  src.start(at, Math.random() * 0.1);
  src.stop(at + len + 0.02);
}

function _v2Fx(kind) {
  const fx = _V2_FX[kind];
  const mode = _v2FxMode();
  if (!fx || mode === "off") return;
  // several events from one window: the most important one is felt
  const now = performance.now();
  if (now - _v2FxLast.at < 300 && fx.rank <= _v2FxLast.rank) return;
  _v2FxLast = { at: now, rank: fx.rank };
  try {
    if (navigator.vibrate) navigator.vibrate(fx.vib);
  } catch (e) {
    /* vibration not allowed here */
  }
  if (mode !== "all" || !_v2FxCtx || _v2FxCtx.state !== "running") return;
  const t = _v2FxCtx.currentTime + 0.01;
  fx.taps.forEach(([d, band, q, len, gain]) =>
    _v2FxTap(t + d, band, q, len, gain),
  );
}

function _v2FxShow() {
  const mode = _v2FxMode();
  const btn = document.getElementById("tpFxBtn");
  if (!btn) return;
  btn.setAttribute("aria-label", "التنبيهات: " + _V2_FX_MODES[mode][0]);
  btn.title = _V2_FX_MODES[mode][0];
  for (const m in _V2_FX_MODES) {
    const icon = document.getElementById(_V2_FX_MODES[m][1]);
    if (icon) icon.style.display = m === mode ? "" : "none";
  }
}

function tpToggleFx() {
  const order = ["all", "vibrate", "off"];
  const next = order[(order.indexOf(_v2FxMode()) + 1) % order.length];
  try {
    localStorage.setItem(_V2_FX_KEY, next);
  } catch (e) {
    /* private mode: the choice lasts for this visit */
  }
  _v2FxShow();
  _v2FxWake();
  _v2FxLast = { at: 0, rank: -1 };
  _v2Fx("start");
  showCustomToast(_V2_FX_MODES[next][0]);
}

// The main dock button. "ready" means idle before the first recording
// of this page and paused after it.
const _V2_MIC = {
  idle: ["ابدأ", "ابدأ التسميع", "tpMicIcon"],
  recording: ["توقّف مؤقت", "إيقاف التسميع مؤقتًا", "tpStopIcon"],
  processing: ["لحظة…", "جارٍ تحليل التلاوة", ""],
  paused: ["استئناف", "استئناف التسميع", "tpPlayIcon"],
};
function _v2SetMic(state) {
  if (state === "ready") state = _v2.started ? "paused" : "idle";
  const btn = document.getElementById("tpMicBtn");
  if (!btn || !_V2_MIC[state]) return;
  const [label, aria, icon] = _V2_MIC[state];
  btn.className = "tpv2-dbtn tpv2-main is-" + state;
  btn.setAttribute("aria-label", aria);
  document.getElementById("tpMicLabel").textContent = label;
  for (const id of ["tpMicIcon", "tpStopIcon", "tpPlayIcon"]) {
    document.getElementById(id).style.display = id === icon ? "" : "none";
  }
}

// ── Recitation timer in the header ─────────────────────────────────
// Counts recording time only: it freezes on pause and resumes from there.
function _v2TimerText(ms) {
  const s = Math.floor(ms / 1000);
  return (
    String(Math.floor(s / 60)).padStart(2, "0") +
    ":" +
    String(s % 60).padStart(2, "0")
  );
}
function _v2TimerElapsed() {
  return _tp.timerAcc + (_tp.timerStart ? Date.now() - _tp.timerStart : 0);
}
function _v2TimerShow() {
  document.getElementById("tpRecTimer").textContent =
    _v2TimerText(_v2TimerElapsed());
  document.getElementById("tpRecPill").classList.toggle("on", !!_v2.started);
}
function _v2TimerStart() {
  _tp.timerStart = Date.now();
  clearInterval(_tp.timerInterval);
  _tp.timerInterval = setInterval(_v2TimerShow, 1000);
  _v2TimerShow();
}
function _v2TimerPause() {
  if (_tp.timerStart) _tp.timerAcc += Date.now() - _tp.timerStart;
  _tp.timerStart = 0;
  clearInterval(_tp.timerInterval);
  _v2TimerShow();
}
function _v2TimerReset() {
  _tp.timerAcc = 0;
  _tp.timerStart = 0;
  clearInterval(_tp.timerInterval);
  _v2TimerShow();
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

// Live windows go back to back: the next one is sent as soon as the worker
// returns the last, instead of on a fixed 1.5 s timer that dropped every tick
// landing while the model was busy. A shorter window (3.5 s) is quicker to run
// and still holds a few words of overlap with the one before.
const _V2_STREAM_SAMPLES = 16000 * 3.5;
const _V2_STREAM_MIN_NEW = 16000 * 0.3; // wait for a little new audio
const _V2_STREAM_MIN_AUDIO = 16000 * 1.0;
const _V2_STREAM_TIMEOUT_MS = 8000; // the worker dropped one: send again
let _v2TotalSamples = 0;

function _v2StreamNext() {
  if (!_tp.recording || !_tarteelWorker) return;
  if (_v2.streamSentAt && Date.now() - _v2.streamSentAt < _V2_STREAM_TIMEOUT_MS)
    return; // one window at a time
  if (_v2BufferLen < _V2_STREAM_MIN_AUDIO) return;
  if (_v2TotalSamples - (_v2.streamSentEnd || 0) < _V2_STREAM_MIN_NEW) return;
  const audio = _v2MergeBuffer(_V2_STREAM_SAMPLES);
  _v2.streamSentAt = Date.now();
  _v2.streamSentEnd = _v2TotalSamples;
  _tarteelWorker.postMessage(
    { type: "stream", audio, destination: _v2Destination },
    [audio.buffer],
  );
}

// The buffered audio as one array; with max, only its last max samples.
function _v2MergeBuffer(max) {
  const len = max ? Math.min(max, _v2BufferLen) : _v2BufferLen;
  const merged = new Float32Array(len);
  let pos = len;
  for (let i = _tpAllSamples.length - 1; i >= 0 && pos > 0; i--) {
    const c = _tpAllSamples[i];
    const take = Math.min(c.length, pos);
    merged.set(take === c.length ? c : c.subarray(c.length - take), pos - take);
    pos -= take;
  }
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

function _v2PlaceListening() {
  const tab = document.getElementById("tpLiveStrip");
  if (!tab?.classList.contains("active")) return;
  const panel = document.getElementById("tasmeeProPanel");
  const panelRect = panel.getBoundingClientRect();
  const dock = panel.querySelector(".tpv2-dock").getBoundingClientRect();
  const host = document.getElementById("tpv2PageHost");
  const bottom = dock.top - 2;
  tab.style.removeProperty("--listening-left");
  // Use glyph bounds, not the page card: the pill may straddle its empty edge.
  const range = document.createRange();
  const lines = [...host.querySelectorAll(".tpv2-line")].slice(-4);
  const glyphs = lines.flatMap((line) =>
    [...line.children].map((word) => {
      range.selectNodeContents(word);
      return range.getBoundingClientRect();
    }),
  );
  for (const placement of ["dock", "compact"]) {
    tab.dataset.placement = placement;
    const rect = tab.getBoundingClientRect();
    const top = bottom - rect.height;
    const overlaps = glyphs.some(
      (g) =>
        g.width > 0 &&
        g.height > 0 &&
        g.right > rect.left &&
        g.left < rect.right &&
        g.bottom + 2 > top &&
        g.top < bottom,
    );
    if (!overlaps) {
      tab.style.setProperty("--listening-top", top - panelRect.top + "px");
      return;
    }
  }
  // On very short screens use the unused upper half of the timer slot.
  tab.dataset.placement = "header";
  const timer = document.getElementById("tpRecPill").getBoundingClientRect();
  const header = panel.querySelector(".tpv2-header").getBoundingClientRect();
  tab.style.setProperty(
    "--listening-left",
    (timer.left + timer.right) / 2 - panelRect.left + "px",
  );
  tab.style.setProperty(
    "--listening-top",
    header.bottom - panelRect.top - 42 + "px",
  );
}

function _v2Listening(active) {
  const tab = document.getElementById("tpLiveStrip");
  if (tab.classList.contains("active") === active) return;
  tab.classList.toggle("active", active);
  tab.style.removeProperty("--pulse");
  if (active) _v2PlaceListening();
}

async function tpToggleRecord() {
  if (!_tarteelReady) return;
  _v2.mismatch = null;
  _v2FxWake();
  if (_tp.recording) {
    _tp.recording = false;
    _v2Fx("pause");
    _v2ReleaseWakeLock();
    _v2TimerPause();
    clearInterval(_tpStreamTimer);
    _v2Listening(false);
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
    document.getElementById("tpRecDot").className = "tp-rec-dot";
    if (_v2BufferLen > 16000 * 0.8) {
      const merged = _v2MergeBuffer();
      _tpAllSamples = [];
      _v2BufferLen = 0;
      _tarteelTasmeeMode = true;
      _v2SetMic("processing");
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
      _v2SetMic("ready");
    }
  } else {
    if (!(await _tpMicExplain())) return;
    try {
      const destination = _v2Destination;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (destination !== _v2Destination) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      _tp.stream = stream;
      _tpAudioCtx = new AudioContext({ sampleRate: 16000 });
      const src = _tpAudioCtx.createMediaStreamSource(_tp.stream);
      _tpScriptProc = _tpAudioCtx.createScriptProcessor(1024, 1, 1);
      _tpAllSamples = [];
      _v2BufferLen = 0;
      _v2TotalSamples = 0;
      _v2.streamSentAt = 0;
      _v2.streamSentEnd = 0;
      const meter = document.getElementById("tpLiveStrip");
      const reduced = matchMedia("(prefers-reduced-motion: reduce)");
      let buffers = 0;
      _tpScriptProc.onaudioprocess = (ev) => {
        if (!_tp.recording) return;
        const samples = new Float32Array(ev.inputBuffer.getChannelData(0));
        _tpAllSamples.push(samples);
        _v2BufferLen += ev.inputBuffer.length;
        _v2TotalSamples += ev.inputBuffer.length;
        while (_v2BufferLen > _V2_BUFFER_SAMPLES && _tpAllSamples.length > 1) {
          _v2BufferLen -= _tpAllSamples.shift().length;
        }
        _v2StreamNext();
        // Sample the existing buffer roughly eight times per second.
        if (!reduced.matches && ++buffers % 2 === 0) {
          let energy = 0;
          for (let i = 0; i < samples.length; i += 32)
            energy += samples[i] ** 2;
          const rms = Math.sqrt((energy * 32) / samples.length);
          meter.style.setProperty(
            "--pulse",
            (1 + Math.min(0.55, rms * 5)).toFixed(2),
          );
        }
      };
      src.connect(_tpScriptProc);
      _tpScriptProc.connect(_tpAudioCtx.destination);
      _tp.recording = true;
      _v2.heard = 0; // find the place again: the reciter may start anywhere
      _v2.stall = 0;
      _v2.carry = [];
      _v2.follow = null;
      // Watchdog for a missing result. Audio callbacks normally start the stream.
      _tpStreamTimer = setInterval(_v2StreamNext, 250);
      _v2Listening(true);
      _v2.started = true;
      _v2TimerStart();
      _v2SetMic("recording");
      _v2Fx("start");
      document.getElementById("tpRecDot").className = "tp-rec-dot recording";
      _v2KeepAwake();
    } catch (err) {
      _tpShowError(_tarteelMicErrorText(err));
      _tpMicRetryDialog(err);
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

_v2BindPageSwipe(document.getElementById("tpv2Stage"));

// Test/demo hook: open the panel without the speech model (mic disabled
// until the model is downloaded, but rendering is fully inspectable).
window.tpv2OpenDemo = function (page) {
  _v2Open(page || currentPage);
};
window._tpv2 = _v2;
