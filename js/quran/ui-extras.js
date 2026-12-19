// ── Tarteel integration ───────────────────────────────────────────────────
let _tarteelWorker = null;
let _tarteelReady = false;
let _tarteelRecording = false;
let _tarteelProcessing = false;
let _tarteelResult = null;
let _tarteelStream = null;
let _tarteelRecorder = null;

// ── Opened from home's «تسميع» card (pages/quran.html?tasmee=1) ───────────
// The speech model sheet opens (a model saved on the device loads by itself,
// otherwise it offers the download) and the tasmee panel follows once the
// model is ready. The parameter is dropped from the address straight away, so
// a reload or a step back opens the plain mushaf.
let _tarteelOpenTasmee = false;
const _tasmeeFromLink = (() => {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get("tasmee") !== "1") return false;
    url.searchParams.delete("tasmee");
    history.replaceState(
      history.state,
      "",
      url.pathname + url.search + url.hash,
    );
    return true;
  } catch (e) {
    return false;
  }
})();

function _tasmeeOpenFromLink() {
  if (_tarteelReady) {
    _v2Open(currentPage);
    return;
  }
  _tarteelOpenTasmee = true;
  openTarteelSheet();
}

if (_tasmeeFromLink) {
  // the tasmee panel reads the page from the mushaf database: wait for it
  window.addEventListener("load", () => {
    const started = Date.now();
    const wait = setInterval(() => {
      if (typeof dbReady !== "undefined" && dbReady) {
        clearInterval(wait);
        _tasmeeOpenFromLink();
      } else if (Date.now() - started > 20000) {
        clearInterval(wait);
        openTarteelSheet();
      }
    }, 100);
  });
}

// ── Speech models (js/tasmee-models.js, shared with the worker) ───────────
let _tarteelModelId = null; // model running in the worker
let _tarteelAutoInit = false; // loading a model already saved on the device
let _tarteelUpgrading = false; // downloading a better model in the background
let _tarteelRegistryP = null;
const _TARTEEL_ROOT = new URL("../", document.baseURI).href;

function _tarteelRegistry() {
  if (!_tarteelRegistryP)
    _tarteelRegistryP = import(
      new URL("../js/tasmee-models.js", document.baseURI).href
    );
  return _tarteelRegistryP;
}

function openTarteelSheet() {
  document.getElementById("tarteelSheet").classList.add("visible");
  document.getElementById("tarteelBackdrop").classList.add("visible");
  _tarteelApplyMode();
  if (!_tarteelWorker) _tarteelInitWorker();
  _tarteelPrepareSheet();
}

// Verse recognition and Tasmee share one speech model and one sheet. Coming in
// through Tasmee, say what the download is for, so it does not look like a
// different feature opened.
let _tarteelSizeMB = 0;
let _tarteelDlFailed = false; // the last download failed: the button offers a retry
let _tarteelDownloading = false; // a download the user started is under way
function _tarteelApplyMode() {
  const tasmee = _tarteelOpenTasmee;
  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  const show = (id, on, display) => {
    const el = document.getElementById(id);
    if (el) el.style.display = on ? display || "" : "none";
  };
  set("tarteelTitle", tasmee ? "تجهيز التسميع الذكي" : "التعرف على الآية");
  set(
    "tarteelSubtitle",
    tasmee
      ? "حمّل نموذج التعرّف على التلاوة مرة واحدة، لتتمكن من التسميع والمراجعة دون اتصال بالإنترنت."
      : "اتلُ آية ونتعرف عليها بدون إنترنت",
  );
  show("tarteelLaterBtn", tasmee, "");
  show("tarteelCloseRow", !tasmee || _tarteelReady, "");
  _tarteelLabelDownload(_tarteelSizeMB);
}

// A model saved earlier loads straight away: no download button to tap again.
// Otherwise the button says how big the one-time download is.
async function _tarteelPrepareSheet() {
  if (_tarteelReady) {
    _tarteelMaybeOfferUpgrade();
    return;
  }
  if (_tarteelAutoInit) return;
  try {
    const reg = await _tarteelRegistry();
    const saved = await reg.savedModels(_TARTEEL_ROOT);
    if (saved.length) {
      _tarteelAutoInit = true;
      document.getElementById("tarteelDownloadBtn").disabled = true;
      _tarteelWorker.postMessage({
        type: "init",
        models: saved,
        download: false,
      });
    } else {
      _tarteelSizeMB = Math.max(...reg.ORDER.map((id) => reg.MODELS[id].sizeMB));
      _tarteelLabelDownload(_tarteelSizeMB);
    }
  } catch (e) {
    // registry unavailable (very old browser): the download button still works
  }
}

function _tarteelLabelDownload(mb) {
  const btn = document.getElementById("tarteelDownloadBtn");
  const label = [...btn.childNodes]
    .reverse()
    .find((n) => n.nodeType === 3 && n.textContent.trim());
  const note = document.getElementById("tarteelSizeNote");
  if (_tarteelDlFailed) {
    if (label) label.textContent = " إعادة المحاولة ";
    if (note) note.style.display = mb ? "" : "none";
    if (note && mb) note.textContent = "حجم التحميل حوالي " + _tpArabicNum(mb) + " م.ب.";
    return;
  }
  if (_tarteelOpenTasmee) {
    if (label) label.textContent = " تحميل وبدء التسميع ";
    if (note) {
      note.style.display = mb ? "" : "none";
      if (mb) note.textContent = "حجم التحميل حوالي " + _tpArabicNum(mb) + " م.ب.";
    }
    return;
  }
  if (note) note.style.display = "none";
  if (!label) return;
  label.textContent = mb
    ? " تحميل النموذج (حتى " + _tpArabicNum(mb) + " م.ب، مرة واحدة) "
    : " تحميل النموذج ";
}

// Worker messages are English or technical; say what happened in Arabic.
function _tarteelFriendlyError(msg) {
  const m = String(msg || "");
  if (/[\u0600-\u06FF]/.test(m)) return m; // already Arabic
  if (/quota|space|storage/i.test(m))
    return "لا توجد مساحة كافية على الجهاز لحفظ النموذج";
  if (/fetch|network|HTTP|load failed|cut off|abort/i.test(m))
    return "تعذر التحميل — تحقق من الاتصال بالإنترنت وأعد المحاولة";
  return "تعذر تشغيل النموذج — أعد المحاولة";
}

// getUserMedia errors arrive in English; say what to do in Arabic.
function _tarteelMicErrorText(err) {
  const name = (err && err.name) || "";
  if (name === "NotAllowedError" || name === "SecurityError")
    return "لم يُسمح باستخدام الميكروفون — فعّل إذن الميكروفون للتطبيق من الإعدادات";
  if (name === "NotFoundError" || name === "OverconstrainedError")
    return "لم يُعثر على ميكروفون في الجهاز";
  if (name === "NotReadableError" || name === "AbortError")
    return "الميكروفون مستخدم في تطبيق آخر — أغلقه وأعد المحاولة";
  return "تعذر تشغيل الميكروفون — أعد المحاولة";
}

// Before the system asks for the microphone the first time, say why Tasmee needs it
// and where the sound goes. Resolves true to go on. A device that already granted
// the permission, or a user who has seen this once, is not asked again.
const _TASMEE_MIC_EXPLAINED_KEY = "tasmee_mic_explained";
async function _tpMicExplain() {
  try {
    if (localStorage.getItem(_TASMEE_MIC_EXPLAINED_KEY) === "1") return true;
    if (navigator.permissions && navigator.permissions.query) {
      const st = await navigator.permissions.query({ name: "microphone" });
      if (st.state === "granted") return true;
    }
  } catch (e) {
    /* no permissions API or storage: just ask */
  }
  if (typeof AppDialog === "undefined") return true;
  const ok = await AppDialog.confirm(
    "يحتاج التسميع إلى الميكروفون ليسمع تلاوتك. تُعالَج التلاوة على جهازك ولا يُحفظ لها تسجيل. سيطلب منك الجهاز الإذن الآن.",
    { title: "استخدام الميكروفون", ok: "متابعة", cancel: "ليس الآن", icon: "question" },
  );
  if (ok) {
    try {
      localStorage.setItem(_TASMEE_MIC_EXPLAINED_KEY, "1");
    } catch (e) {
      /* private mode */
    }
  }
  return ok;
}

// The microphone could not start: a toast alone is gone in seconds, so offer to try
// again (after allowing it in settings, say) or to carry on reading without it.
async function _tpMicRetryDialog(err) {
  if (typeof AppDialog === "undefined") return;
  const again = await AppDialog.confirm(_tarteelMicErrorText(err), {
    title: "تعذّر استخدام الميكروفون",
    ok: "إعادة المحاولة",
    cancel: "متابعة القراءة",
    icon: "warn",
  });
  if (again) tpToggleRecord();
}

// ── Upgrade offer: only the general model is saved, the Quran model is online ─
const _TARTEEL_UPGRADE_KEY = "tarteel_upgrade";

function _tarteelUpgradeState() {
  try {
    return JSON.parse(localStorage.getItem(_TARTEEL_UPGRADE_KEY) || "{}");
  } catch (e) {
    return {};
  }
}

async function _tarteelMaybeOfferUpgrade() {
  if (_tarteelUpgrading || !_tarteelModelId || !navigator.onLine) return;
  let reg;
  try {
    reg = await _tarteelRegistry();
  } catch (e) {
    return;
  }
  const best = reg.ORDER[0];
  if (_tarteelModelId === best) return;
  const st = _tarteelUpgradeState();
  const now = Date.now();
  if (st.snoozeUntil && now < st.snoozeUntil) return;
  // ask the host at most once a day whether the better model is up yet
  if (!st.checkedAt || now - st.checkedAt > 864e5) {
    st.hosted = await reg.isHosted(best);
    st.checkedAt = now;
    localStorage.setItem(_TARTEEL_UPGRADE_KEY, JSON.stringify(st));
  }
  if (st.hosted) _tarteelShowUpgradeRow(reg.MODELS[best]);
}

function _tarteelShowUpgradeRow(model) {
  let row = document.getElementById("tarteelUpgradeRow");
  if (!row) {
    row = document.createElement("div");
    row.id = "tarteelUpgradeRow";
    row.className = "tarteel-upgrade";
    row.innerHTML =
      '<div class="tarteel-upgrade-text" id="tarteelUpgradeText"></div>' +
      '<div class="tarteel-btn-row">' +
      '<button class="tarteel-action-btn primary" id="tarteelUpgradeBtn" onclick="tarteelUpgrade()">تحديث النموذج</button>' +
      '<button class="tarteel-action-btn secondary" onclick="tarteelSnoozeUpgrade()">لاحقاً</button>' +
      "</div>";
    document.getElementById("tarteelStatusRow").after(row);
  }
  document.getElementById("tarteelUpgradeText").textContent =
    "يتوفر " +
    model.name +
    ": تعرّف أدق على التلاوة، خاصة بميكروفون الهاتف. تحميل مرة واحدة بحجم " +
    _tpArabicNum(model.sizeMB) +
    " م.ب تقريباً.";
  document.getElementById("tarteelUpgradeBtn").disabled = false;
  row.style.display = "";
}

function _tarteelHideUpgradeRow() {
  const row = document.getElementById("tarteelUpgradeRow");
  if (row) row.style.display = "none";
}

async function tarteelUpgrade() {
  const reg = await _tarteelRegistry();
  _tarteelUpgrading = true;
  document.getElementById("tarteelUpgradeBtn").disabled = true;
  document.getElementById("tarteelUpgradeText").textContent =
    "جاري تحميل النموذج المتخصص... يمكنك الاستمرار في الاستخدام";
  // the current model keeps working until the new one is ready
  _tarteelWorker.postMessage({ type: "init", models: [reg.ORDER[0]] });
}

function tarteelSnoozeUpgrade() {
  const st = _tarteelUpgradeState();
  st.snoozeUntil = Date.now() + 7 * 864e5;
  localStorage.setItem(_TARTEEL_UPGRADE_KEY, JSON.stringify(st));
  _tarteelHideUpgradeRow();
}

function closeTarteelSheet() {
  _tarteelOpenTasmee = false;
  document.getElementById("tarteelSheet").classList.remove("visible");
  document.getElementById("tarteelBackdrop").classList.remove("visible");
  if (_tarteelRecording) _tarteelStopCapture();
}

function _tarteelInitWorker() {
  const worker = new Worker("../js/tarteel-worker.js", { type: "module" });
  _tarteelWorker = worker;
  worker.onmessage = (e) => {
    if (_tarteelWorker === worker) _tarteelOnMsg(e);
  };
  worker.onerror = (e) => {
    e.preventDefault();
    if (_tarteelWorker !== worker) return;
    if (!_tarteelReady) {
      worker.terminate();
      _tarteelWorker = null;
      _tarteelAutoInit = false;
    }
    // a worker that cannot load (offline, runtime not cached) reports no message or line
    const msg =
      e.message ||
      (e.error && e.error.message) ||
      (e.lineno
        ? "سطر " + e.lineno + " في " + e.filename
        : "تعذر تحميل مكوّنات التعرّف — تحقق من الاتصال بالإنترنت وأعد المحاولة");
    if (!_tarteelReady && _tarteelDownloading) {
      _tarteelDownloading = false;
      _tarteelDlFailed = true;
      _tarteelLabelDownload(_tarteelSizeMB);
      _tarteelShowCancel(false);
    }
    _tarteelShowError(msg);
  };
}

function _tarteelOnMsg(e) {
  const { type, progress, status, result, message } = e.data;
  if (type === "loading") {
    if (_tarteelUpgrading) {
      const t = document.getElementById("tarteelUpgradeText");
      if (t) t.textContent = "جاري تحميل النموذج المتخصص: " + (status || "");
    } else _tarteelSetLoading(progress, status);
  } else if (type === "ready") {
    _tarteelModelId = e.data.model || null;
    _tarteelAutoInit = false;
    if (_tarteelUpgrading) {
      _tarteelUpgrading = false;
      _tarteelHideUpgradeRow();
      showCustomToast("✓ تم التحديث إلى النموذج المتخصص في التلاوة");
    }
    _tarteelSetReady();
    tarteelUpdateSettingsRow();
    _tarteelMaybeOfferUpgrade();
  } else if (type === "error" && e.data.during === "init") {
    _tarteelInitFailed(e.data);
  } else if (type === "processing") {
    if (_tarteelTasmeeMode) _aiSetProcessing();
    else _tarteelSetProcessing();
  } else if (type === "result") {
    if (_tarteelTasmeeMode) {
      _tarteelTasmeeMode = false;
      _aiHandleResult(result);
    } else _tarteelShowResult(result);
  } else if (type === "stream_result") {
    if (typeof _tpHandleStreamResult === "function")
      _tpHandleStreamResult(e.data);
  } else if (type === "error") {
    if (_tarteelTasmeeMode) {
      _tarteelTasmeeMode = false;
      _tpShowError(_tarteelFriendlyError(message));
    } else _tarteelShowError(_tarteelFriendlyError(message));
  }
}

function _tarteelInitFailed(data) {
  if (_tarteelUpgrading) {
    // the current model is still loaded and keeps working
    _tarteelUpgrading = false;
    _tarteelHideUpgradeRow();
    showCustomToast(
      "تعذر تحميل النموذج المتخصص — النموذج الحالي ما زال يعمل. " +
        _tarteelFriendlyError(data.message),
    );
    return;
  }
  if (data.model) return; // an earlier model is still running
  if (_tarteelAutoInit) {
    // the saved copy could not be used: offer a fresh download instead
    _tarteelAutoInit = false;
    document.getElementById("tarteelDot").className = "tarteel-status-dot";
    document.getElementById("tarteelStatusText").textContent =
      "يلزم تحميل النموذج من جديد";
    document.getElementById("tarteelProgressBar").style.display = "none";
    document.getElementById("tarteelDownloadBtn").disabled = false;
    _tarteelShowCancel(false);
    return;
  }
  _tarteelDownloading = false;
  _tarteelDlFailed = true;
  _tarteelLabelDownload(_tarteelSizeMB);
  _tarteelShowCancel(false);
  _tarteelShowError(_tarteelFriendlyError(data.message));
}

function tarteelDownload() {
  if (!_tarteelWorker) _tarteelInitWorker();
  _tarteelAutoInit = false;
  _tarteelDlFailed = false;
  _tarteelDownloading = true;
  _tarteelLabelDownload(_tarteelSizeMB);
  document.getElementById("tarteelDownloadBtn").disabled = true;
  document.getElementById("tarteelProgressBar").style.display = "block";
  _tarteelShowCancel(true);
  _tarteelWorker.postMessage({ type: "init" });
}

function _tarteelShowCancel(on) {
  const b = document.getElementById("tarteelCancelBtn");
  if (b) b.style.display = on ? "" : "none";
}

// Stop a download in progress: ending the worker ends its fetches. A fresh worker
// takes its place, and nothing half-downloaded is kept as a ready model.
function tarteelCancelDownload() {
  if (_tarteelReady) return;
  if (_tarteelWorker) _tarteelWorker.terminate();
  _tarteelWorker = null;
  _tarteelInitWorker();
  _tarteelDlFailed = false;
  _tarteelDownloading = false;
  _tarteelShowCancel(false);
  document.getElementById("tarteelProgressBar").style.display = "none";
  document.getElementById("tarteelProgressFill").style.width = "0%";
  document.getElementById("tarteelDot").className = "tarteel-status-dot";
  document.getElementById("tarteelStatusText").textContent =
    "أُلغي التحميل — يمكنك البدء من جديد";
  document.getElementById("tarteelDownloadBtn").disabled = false;
  _tarteelLabelDownload(_tarteelSizeMB);
}

function _tarteelSetLoading(pct, status) {
  const dot = document.getElementById("tarteelDot");
  dot.className = "tarteel-status-dot loading";
  document.getElementById("tarteelStatusText").textContent =
    status || "جاري التحميل...";
  document.getElementById("tarteelProgressBar").style.display = "block";
  document.getElementById("tarteelProgressFill").style.width = pct + "%";
}

function _tarteelReadyText() {
  return "جاهز — يعمل بدون إنترنت";
}

function _tarteelSetReady() {
  _tarteelDownloading = false;
  _tarteelShowCancel(false);
  document.getElementById("tarteelDot").className = "tarteel-status-dot ready";
  document.getElementById("tarteelStatusText").textContent =
    _tarteelReadyText();
  if (_tarteelModelId)
    _tarteelRegistry()
      .then((reg) => {
        const m = reg.MODELS[_tarteelModelId];
        if (m && _tarteelReady && !_tarteelProcessing && !_tarteelRecording)
          document.getElementById("tarteelStatusText").textContent =
            _tarteelReadyText() + " · " + m.name;
      })
      .catch(() => {});
  document.getElementById("tarteelProgressBar").style.display = "none";
  document.getElementById("tarteelDownloadRow").style.display = "none";
  document.getElementById("tarteelRecordArea").style.display = "block";
  document.getElementById("tarteelStartTasmeeRow").style.display = "flex";
  _tarteelReady = true;
  if (_tarteelOpenTasmee && dbReady) startAITasmee();
  _tarteelOpenTasmee = false;
}

function _tarteelSetProcessing() {
  _tarteelProcessing = true;
  document.getElementById("tarteelDot").className =
    "tarteel-status-dot loading";
  document.getElementById("tarteelStatusText").textContent = "جاري التحليل...";
  document.getElementById("tarteelRecordCircle").classList.add("processing");
  document.getElementById("tarteelRecordLabel").textContent =
    "جاري المعالجة...";
  document.getElementById("tarteelRecordCircle").disabled = true;
}

function _tarteelShowResult(result) {
  _tarteelProcessing = false;
  _tarteelResult = result;

  document.getElementById("tarteelDot").className = "tarteel-status-dot ready";
  document.getElementById("tarteelStatusText").textContent =
    _tarteelReadyText();
  document.getElementById("tarteelRecordCircle").classList.remove("processing");
  document.getElementById("tarteelRecordCircle").disabled = false;
  document.getElementById("tarteelRecordLabel").textContent = "اضغط للتسجيل";

  if (result && result.surah) {
    const surahEntry =
      typeof SURAH_MAP !== "undefined"
        ? SURAH_MAP.find((s) => s.number === result.surah)
        : null;
    const surahName =
      result.surahName ||
      (surahEntry ? surahEntry.name : "سورة " + result.surah);
    document.getElementById("tarteelResultSurah").textContent =
      surahName + " — الآية " + result.ayah;
    document.getElementById("tarteelResultText").textContent =
      result.text || "";
    const pct = Math.round((result.score || 0) * 100);
    document.getElementById("tarteelConfidence").textContent =
      "دقة: " + pct + "%";
    document.getElementById("tarteelResultCard").classList.add("visible");
  } else {
    document.getElementById("tarteelResultSurah").textContent =
      "لم يتم التعرف على الآية";
    document.getElementById("tarteelResultText").textContent =
      result?.transcript || "";
    document.getElementById("tarteelConfidence").textContent = "";
    document.getElementById("tarteelResultCard").classList.add("visible");
  }
  document.getElementById("tarteelRetryRow").style.display = "flex";
}

function _tarteelShowError(msg) {
  _tarteelProcessing = false;
  _tarteelRecording = false;
  document.getElementById("tarteelDot").className = "tarteel-status-dot";
  document.getElementById("tarteelStatusText").textContent =
    "خطأ: " + (msg || "غير معروف");
  document
    .getElementById("tarteelRecordCircle")
    .classList.remove("processing", "recording");
  document.getElementById("tarteelRecordCircle").disabled = false;
  document.getElementById("tarteelMicIcon").style.display = "";
  document.getElementById("tarteelStopIcon").style.display = "none";
  document.getElementById("tarteelRecordLabel").textContent = "اضغط للتسجيل";
  if (_tarteelStream) {
    _tarteelStream.getTracks().forEach((t) => t.stop());
    _tarteelStream = null;
  }
  if (_tarteelRecorder && _tarteelRecorder.state !== "inactive") {
    _tarteelRecorder.stop();
  }
  _tarteelRecorder = null;
  if (!_tarteelReady) {
    document.getElementById("tarteelDownloadBtn").disabled = false;
  }
}

async function tarteelToggleRecord() {
  if (!_tarteelReady || _tarteelProcessing) return;
  if (_tarteelRecording) {
    _tarteelStopCapture();
  } else {
    await _tarteelStartCapture();
  }
}

async function _tarteelStartCapture() {
  try {
    _tarteelStream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: false,
    });
    const chunks = [];
    const preferredTypes = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/ogg;codecs=opus",
      "audio/mp4",
    ];
    const mimeType =
      preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || "";
    _tarteelRecorder = mimeType
      ? new MediaRecorder(_tarteelStream, { mimeType })
      : new MediaRecorder(_tarteelStream);
    const recorderRef = _tarteelRecorder;
    _tarteelRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    _tarteelRecorder.onstop = async () => {
      _tarteelStream.getTracks().forEach((t) => t.stop());
      _tarteelStream = null;
      if (chunks.length === 0) return;
      try {
        const blobType = recorderRef.mimeType || mimeType || "audio/webm";
        const blob = new Blob(chunks, { type: blobType });
        const arrayBuf = await blob.arrayBuffer();
        const decoded = await new AudioContext().decodeAudioData(arrayBuf);
        // Resample to 16 kHz using OfflineAudioContext
        const offline = new OfflineAudioContext(
          1,
          Math.ceil(decoded.duration * 16000),
          16000,
        );
        const src = offline.createBufferSource();
        src.buffer = decoded;
        src.connect(offline.destination);
        src.start(0);
        const resampled = await offline.startRendering();
        const audio = new Float32Array(resampled.getChannelData(0));
        _tarteelWorker.postMessage({ type: "recognize", audio }, [
          audio.buffer,
        ]);
      } catch (err) {
        _tarteelShowError("خطأ في معالجة الصوت: " + err.message);
      }
    };
    _tarteelRecorder.start();

    _tarteelRecording = true;
    document.getElementById("tarteelRecordCircle").classList.add("recording");
    document.getElementById("tarteelMicIcon").style.display = "none";
    document.getElementById("tarteelStopIcon").style.display = "";
    document.getElementById("tarteelRecordLabel").textContent =
      "جاري التسجيل... اضغط للإيقاف";
    document.getElementById("tarteelDot").className =
      "tarteel-status-dot recording";
    document.getElementById("tarteelStatusText").textContent =
      "جاري التسجيل...";
    document.getElementById("tarteelResultCard").classList.remove("visible");
    document.getElementById("tarteelRetryRow").style.display = "none";
  } catch (err) {
    _tarteelShowError(_tarteelMicErrorText(err));
  }
}

function _tarteelStopCapture() {
  _tarteelRecording = false;
  document.getElementById("tarteelRecordCircle").classList.remove("recording");
  document.getElementById("tarteelMicIcon").style.display = "";
  document.getElementById("tarteelStopIcon").style.display = "none";
  document.getElementById("tarteelRecordLabel").textContent = "اضغط للتسجيل";
  if (_tarteelRecorder && _tarteelRecorder.state !== "inactive") {
    _tarteelRecorder.stop(); // triggers onstop → decodes → sends to worker
  }
  _tarteelRecorder = null;
}

function tarteelReset() {
  document.getElementById("tarteelResultCard").classList.remove("visible");
  document.getElementById("tarteelRetryRow").style.display = "none";
  _tarteelResult = null;
}

function tarteelNavigate() {
  if (!_tarteelResult || !_tarteelResult.surah) return;
  const surahNum = _tarteelResult.surah;
  const surahEntry =
    typeof SURAH_MAP !== "undefined"
      ? SURAH_MAP.find((s) => s.number === surahNum)
      : null;
  if (surahEntry && typeof goToPage === "function") {
    closeTarteelSheet();
    setTimeout(() => goToPage(surahEntry.page), 400);
  }
}

// ── Settings row: is a speech model saved on this device? ───────────────
// (The old check looked up "./models/…" relative to pages/, a key the worker
// never used, so the row never saw a saved model.)
async function tarteelUpdateSettingsRow() {
  const statusEl = document.getElementById("tarteelEngineStatus");
  const chevronEl = document.getElementById("tarteelEngineChevron");
  if (!statusEl) return;
  try {
    const reg = await _tarteelRegistry();
    const saved = await reg.savedModels(_TARTEEL_ROOT);
    if (saved.length) {
      statusEl.textContent =
        "جاهز — يعمل بدون إنترنت · " + reg.MODELS[saved[0]].name;
      statusEl.style.color = "var(--accent)";
      chevronEl.innerHTML =
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>';
    } else {
      statusEl.textContent = "غير محمّل — اضغط للتحميل مرة واحدة";
      statusEl.style.color = "";
      chevronEl.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="15 18 9 12 15 6"/></svg>';
    }
  } catch (e) {
    statusEl.textContent = "اضغط للإعداد";
  }
}

function tarteelSettingsAction() {
  closeModal("settingsModal");
  setTimeout(() => openTarteelSheet(), 250);
}

// Update status label on page load
tarteelUpdateSettingsRow();

// ════════════════════════════════════════════════════════════════════
//  Tasmee' Pro — full-screen immersive memorisation mode
// ════════════════════════════════════════════════════════════════════
let _tarteelTasmeeMode = false;

// ── shared audio capture helper ───────────────────────────────────────
async function _doCapture(onAudio, onError) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const types = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4",
  ];
  const mime = types.find((t) => MediaRecorder.isTypeSupported(t)) || "";
  const rec = mime
    ? new MediaRecorder(stream, { mimeType: mime })
    : new MediaRecorder(stream);
  const chunks = [];
  rec.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  rec.onstop = async () => {
    stream.getTracks().forEach((t) => t.stop());
    if (!chunks.length) return;
    try {
      const buf = await new Blob(chunks, {
        type: rec.mimeType || mime,
      }).arrayBuffer();
      const decoded = await new AudioContext().decodeAudioData(buf);
      const off = new OfflineAudioContext(
        1,
        Math.ceil(decoded.duration * 16000),
        16000,
      );
      const src = off.createBufferSource();
      src.buffer = decoded;
      src.connect(off.destination);
      src.start(0);
      const rendered = await off.startRendering();
      onAudio(new Float32Array(rendered.getChannelData(0)));
    } catch (err) {
      onError && onError(err.message);
    }
  };
  rec.start();
  return { stream, rec };
}

// ── Tasmee' Pro state ─────────────────────────────────────────────────
let _tp = {
  ayahs: [], // [{surah, ayah, text, surahName}, ...]
  revealed: new Set(), // indices of revealed ayahs
  errors: 0,
  expectedIdx: null, // null = free (first recitation), number = expected next
  showText: false,
  recording: false,
  stream: null,
  recorder: null,
  timerInterval: null,
  timerStart: 0,
  timerAcc: 0,
  masksByAyah: {}, // {surah_ayah: [maskDiv, ...]} — word-level masks
  revealedMasks: new Set(), // mask divs that have been revealed
  peekMode: false,
  maskContainer: null,
};

function _tpArabicNum(n) {
  return String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
}

async function startAITasmee() {
  if (!_tarteelReady) return;
  closeTarteelSheet();

  showCustomToast("جاري تحميل آيات الصفحة...");
  let ayahs;
  try {
    const r = await fetch(
      `https://api.alquran.cloud/v1/page/${currentPage}/ar.uthmani`,
    );
    const d = await r.json();
    ayahs = d.data.ayahs.map((a) => ({
      surah: a.surah.number,
      ayah: a.numberInSurah,
      text: a.text,
      surahName: a.surah.name,
    }));
  } catch (_) {
    showCustomToast("تعذر تحميل آيات الصفحة");
    return;
  }

  _tp.ayahs = ayahs;
  _tp.revealed = new Set();
  _tp.errors = 0;
  _tp.expectedIdx = null;
  _tp.showText = false;
  _tp.recording = false;
  _tp.masksByAyah = {};
  _tp.revealedMasks = new Set();
  _tp.peekMode = false;

  document.getElementById("tpPageLabel").textContent =
    `صفحة ${_tpArabicNum(currentPage)}`;
  const badge = document.getElementById("tpErrorBadge");
  if (badge) badge.textContent = "٠ أخطاء";
  document.getElementById("tpErrorPill").textContent = "أخطاء ٠";

  const mb = document.getElementById("tpMicBtn");
  mb.className = "tp-mic-btn";
  document.getElementById("tpMicIcon").style.display = "";
  document.getElementById("tpStopIcon").style.display = "none";
  document.getElementById("tpEyeBtn").classList.remove("active");

  document.getElementById("tasmeeProPanel").style.display = "flex";
  document.body.style.overflow = "hidden";

  // Render word-level masks AFTER the panel is visible so the cloned image
  // has real layout dimensions to position the masks against.
  requestAnimationFrame(() => _tpRenderImageMasks(currentPage));
}

// ── Word-level coordinate extraction ──────────────────────────────────
function getWordLevelLegacyCoords(pageNumber) {
  if (!db || !dbReady) return [];
  const query = `SELECT soraid, ayaid, minx, maxx, miny, maxy FROM ayarects WHERE page = ${pageNumber}`;
  const words = [];
  try {
    const stmt = db.prepare(query);
    while (stmt.step()) {
      const row = stmt.getAsObject();
      words.push({
        surah: row.soraid,
        ayah: row.ayaid,
        x: row.minx,
        y: row.miny,
        w: row.maxx - row.minx,
        h: row.maxy - row.miny,
      });
    }
    stmt.free();
  } catch (e) {
    return [];
  }
  if (words.length === 0) return [];
  const cal = getVariantHighlightCal();
  const LEGACY_REF_W = 1024,
    LEGACY_REF_H = 1636;
  const sx = cal.refW / LEGACY_REF_W;
  const sy = cal.refH / LEGACY_REF_H;
  words.forEach((r) => {
    r.x *= sx;
    r.y *= sy;
    r.w *= sx;
    r.h *= sy;
  });
  // Detect markers: last word of each ayah that is roughly square and small
  const ayahGroups = {};
  words.forEach((w) => {
    const key = `${w.surah}_${w.ayah}`;
    if (!ayahGroups[key]) ayahGroups[key] = [];
    ayahGroups[key].push(w);
  });
  for (const key in ayahGroups) {
    const group = ayahGroups[key];
    if (group.length === 0) continue;
    const last = group[group.length - 1];
    const area = last.w * last.h;
    const ratio = last.w / last.h;
    last.isMarker = ratio > 0.6 && ratio < 1.6 && area < 3000;
    last.wordIndex = group.length - 1;
    group.forEach((w, i) => {
      if (w !== last) {
        w.wordIndex = i;
        w.isMarker = false;
      }
    });
  }
  return words;
}

function getWordLevelMedinaCoords(pageNumber) {
  if (!db || !dbReady || !medinaCoordsByAyah) return [];
  const query = `SELECT DISTINCT soraid, ayaid FROM ayarects WHERE page = ${pageNumber} ORDER BY soraid, ayaid`;
  const ayahs = [];
  try {
    const stmt = db.prepare(query);
    while (stmt.step()) {
      const row = stmt.getAsObject();
      ayahs.push({ surah: row.soraid, ayah: row.ayaid });
    }
    stmt.free();
  } catch (e) {
    return [];
  }
  const words = [];
  ayahs.forEach(({ surah, ayah }) => {
    const key = `${surah}_${ayah}`;
    const segments = medinaCoordsByAyah[key];
    if (!segments || segments.length === 0) return;
    segments.sort((a, b) => a.top - b.top);
    segments.forEach((s, i) => {
      words.push({
        surah,
        ayah,
        x: s.left,
        y: s.top,
        w: s.width,
        h: s.height,
        wordIndex: i,
      });
    });
    if (words.length > 0) {
      const last = words[words.length - 1];
      const area = last.w * last.h;
      const ratio = last.w / last.h;
      last.isMarker = ratio > 0.6 && ratio < 1.6 && area < 2000;
      words.slice(0, -1).forEach((w) => {
        w.isMarker = false;
      });
    }
  });
  return words;
}

function _tpGetWordCoords(pageNumber) {
  const variant = currentMushafVariant || "mushaf-colored";
  if (
    variant === "mushaf-borderd" ||
    variant === "mushaf-madina1441" ||
    variant === "mushaf-tajweed" ||
    variant === "mushaf-green"
  ) {
    return getWordLevelMedinaCoords(pageNumber);
  }
  return getWordLevelLegacyCoords(pageNumber);
}

function _tpRenderImageMasks(pageNumber) {
  const container = document.getElementById("tpImageContainer");
  container.innerHTML = "";
  const img = document.getElementById("pageImg");
  const cal = getVariantHighlightCal();
  // Clone the page image
  const maskImg = document.createElement("img");
  maskImg.src = img.src;
  maskImg.style.maxWidth = "100%";
  maskImg.style.maxHeight = "100%";
  maskImg.style.objectFit = "contain";
  maskImg.draggable = false;
  container.appendChild(maskImg);
  _tp.maskContainer = container;
  // Get word-level coords
  const words = _tpGetWordCoords(pageNumber);
  if (!words || words.length === 0) return;
  // Wait for image to load then render masks
  let _maskTries = 0;
  const renderMasks = () => {
    const imgW = maskImg.offsetWidth;
    const imgH = maskImg.offsetHeight;
    if (!imgW || !imgH) {
      // Layout not ready yet — retry on the next frame (capped) instead of bailing.
      if (_maskTries++ < 30) requestAnimationFrame(renderMasks);
      return;
    }
    const yRange = cal.pageBotY - cal.pageTopY;
    words.forEach((w) => {
      if (w.isMarker) return;
      const mask = document.createElement("div");
      mask.className = "tasmee-mask";
      const rightPct = (1 - (w.x + w.w) / cal.refW) * cal.scaleX * 100 + 3;
      const widthPct = (w.w / cal.refW) * cal.scaleX * 100;
      const topPct =
        (cal.pageTopY + (w.y / cal.refH) * yRange) * cal.scaleY * 100 +
        (cal.padTop + cal.shiftY) * 100;
      const heightPct = (w.h / cal.refH) * yRange * cal.scaleY * 100;
      mask.style.right = rightPct + "%";
      mask.style.width = widthPct + "%";
      mask.style.top = topPct + "%";
      mask.style.height = heightPct + "%";
      mask.dataset.surah = w.surah;
      mask.dataset.ayah = w.ayah;
      mask.dataset.wordIndex = w.wordIndex;
      container.appendChild(mask);
      const ayahKey = `${w.surah}_${w.ayah}`;
      if (!_tp.masksByAyah[ayahKey]) _tp.masksByAyah[ayahKey] = [];
      _tp.masksByAyah[ayahKey].push(mask);
    });
  };
  maskImg.onload = renderMasks;
  if (maskImg.complete) renderMasks();
}

function _tpRevealAyahMasks(surah, ayah) {
  const key = `${surah}_${ayah}`;
  const masks = _tp.masksByAyah[key];
  if (!masks) return;
  masks.forEach((m, i) => {
    if (m.classList.contains("revealed")) return;
    setTimeout(() => {
      m.classList.add("revealed");
      _tp.revealedMasks.add(m);
    }, i * 80);
  });
}

function _tpFlashErrorMask(surah, ayah) {
  const key = `${surah}_${ayah}`;
  const masks = _tp.masksByAyah[key];
  if (!masks || masks.length === 0) return;
  const firstUnrevealed = masks.find((m) => !m.classList.contains("revealed"));
  if (firstUnrevealed) {
    firstUnrevealed.classList.add("flash-error");
    setTimeout(() => firstUnrevealed.classList.remove("flash-error"), 600);
  }
}

function _tpUpdateErrorPill() {
  const count = document.getElementById("tpErrCount");
  if (count) count.textContent = _tpArabicNum(_tp.errors);
  else
    document.getElementById("tpErrorPill").textContent =
      "أخطاء " + _tpArabicNum(_tp.errors);
  const badge = document.getElementById("tpErrorBadge");
  if (badge) badge.textContent = _tpArabicNum(_tp.errors) + " أخطاء";
}

function _tpSelectAyah(idx) {
  document
    .querySelectorAll(".tp-ayah.selected-target")
    .forEach((el) => el.classList.remove("selected-target"));
  _tp.expectedIdx = idx;
  const el = document.getElementById("tp-a-" + idx);
  if (el) {
    el.classList.add("selected-target", "current-expected");
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  showCustomToast(
    "اختيرت: " + _tp.ayahs[idx].surahName + " — الآية " + _tp.ayahs[idx].ayah,
  );
}

function _tpSetExpected(idx) {
  document
    .querySelectorAll(".tp-ayah.current-expected, .tp-ayah.selected-target")
    .forEach((el) =>
      el.classList.remove("current-expected", "selected-target"),
    );
  _tp.expectedIdx = idx;
  if (idx !== null && idx < _tp.ayahs.length) {
    const el = document.getElementById("tp-a-" + idx);
    if (el) {
      el.classList.add("current-expected");
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }
}

let _tpAudioCtx = null;
let _tpScriptProc = null;
let _tpAllSamples = [];
let _tpStreamTimer = null;

async function tpToggleRecord() {
  if (!_tarteelReady) return;
  if (_tp.recording) {
    _tp.recording = false;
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
    if (_tpAllSamples.length > 0) {
      const total = _tpAllSamples.reduce((s, c) => s + c.length, 0);
      const merged = new Float32Array(total);
      let pos = 0;
      _tpAllSamples.forEach((c) => {
        merged.set(c, pos);
        pos += c.length;
      });
      _tpAllSamples = [];
      _tarteelTasmeeMode = true;
      document.getElementById("tpMicBtn").className = "tp-mic-btn processing";
      document.getElementById("tpMicIcon").style.display = "";
      document.getElementById("tpStopIcon").style.display = "none";
      document.getElementById("tpRecDot").className = "tp-rec-dot";
      _tarteelWorker.postMessage({ type: "recognize", audio: merged }, [
        merged.buffer,
      ]);
    } else {
      document.getElementById("tpMicBtn").className = "tp-mic-btn";
      document.getElementById("tpMicIcon").style.display = "";
      document.getElementById("tpStopIcon").style.display = "none";
      document.getElementById("tpRecDot").className = "tp-rec-dot";
      document.getElementById("tpRecTimer").textContent = "00:00";
    }
  } else {
    try {
      _tp.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      _tpAudioCtx = new AudioContext({ sampleRate: 16000 });
      const src = _tpAudioCtx.createMediaStreamSource(_tp.stream);
      _tpScriptProc = _tpAudioCtx.createScriptProcessor(4096, 1, 1);
      _tpAllSamples = [];
      _tpScriptProc.onaudioprocess = (ev) => {
        if (!_tp.recording) return;
        _tpAllSamples.push(new Float32Array(ev.inputBuffer.getChannelData(0)));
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
        if (!_tp.recording || _tpAllSamples.length === 0) return;
        const total = _tpAllSamples.reduce((s, c) => s + c.length, 0);
        if (total < 16000 * 1.2) return;
        const merged = new Float32Array(total);
        let pos = 0;
        _tpAllSamples.forEach((c) => {
          merged.set(c, pos);
          pos += c.length;
        });
        _tarteelWorker.postMessage({ type: "stream", audio: merged.slice() });
      }, 1800);
      document.getElementById("tpLiveStrip").classList.add("active");
      document.getElementById("tpLiveStrip").innerHTML =
        '<span class="tp-live-word" style="opacity:0.6;animation:none">جاري الاستماع...</span>';
      document.getElementById("tpMicBtn").className = "tp-mic-btn recording";
      document.getElementById("tpMicIcon").style.display = "none";
      document.getElementById("tpStopIcon").style.display = "";
      document.getElementById("tpRecDot").className = "tp-rec-dot recording";
    } catch (err) {
      _tpShowError(_tarteelMicErrorText(err));
    }
  }
}

function _tpHandleStreamResult(data) {
  if (!data.transcript) return;
  const strip = document.getElementById("tpLiveStrip");
  strip.innerHTML = "";
  data.transcript.split(" ").forEach((w, i) => {
    const sp = document.createElement("span");
    sp.className = "tp-live-word";
    sp.textContent = w;
    sp.style.animationDelay = i * 0.04 + "s";
    strip.appendChild(sp);
  });
  if (data.match && data.match.score > 0.55) {
    const idx = _tp.ayahs.findIndex(
      (a) => a.surah === data.match.surah && a.ayah === data.match.ayah,
    );
    if (idx >= 0 && !_tp.revealed.has(idx)) {
      document
        .querySelectorAll(".tp-ayah.current-expected")
        .forEach((el) => el.classList.remove("current-expected"));
      const el = document.getElementById("tp-a-" + idx);
      if (el) el.classList.add("current-expected");
    }
  }
}

function _aiHandleResult(result) {
  _tarteelProcessing = false;
  document.getElementById("tpMicBtn").className = "tp-mic-btn";
  document.getElementById("tpRecTimer").textContent = "00:00";
  document.getElementById("tpLiveStrip").classList.remove("active");
  if (!result || !result.surah) {
    showCustomToast("لم يُتعرَّف على الآية — حاول مجدداً");
    _tp.errors++;
    _tpUpdateErrorPill();
    return;
  }
  const matchIdx = _tp.ayahs.findIndex(
    (a) => a.surah === result.surah && a.ayah === result.ayah,
  );
  if (matchIdx < 0) {
    showCustomToast(
      (result.surahName || "سورة") +
        " — الآية " +
        result.ayah +
        " (ليست في هذه الصفحة)",
    );
    _tp.errors++;
    _tpUpdateErrorPill();
    return;
  }
  const isCorrect = _tp.expectedIdx === null || matchIdx === _tp.expectedIdx;
  _tp.revealed.add(matchIdx);
  if (!isCorrect) {
    _tp.errors++;
    _tpUpdateErrorPill();
    _tpFlashErrorMask(result.surah, result.ayah);
  } else {
    _tpRevealAyahMasks(result.surah, result.ayah);
  }
  const a = _tp.ayahs[matchIdx];
  showCustomToast(
    (isCorrect ? "✓ " : "✗ ") + a.surahName + " — الآية " + a.ayah,
  );
  _tpSetExpected(matchIdx + 1 < _tp.ayahs.length ? matchIdx + 1 : null);
}

function _aiSetProcessing() {
  _tarteelProcessing = true;
  if (typeof _v2SetMic === "function") return _v2SetMic("processing");
  document.getElementById("tpMicBtn").className = "tp-mic-btn processing";
}

function _tpShowError(msg) {
  _tarteelProcessing = false;
  _tp.recording = false;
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
  if (typeof _v2SetMic === "function") {
    _v2SetMic("ready");
  } else {
    document.getElementById("tpMicBtn").className = "tp-mic-btn";
    document.getElementById("tpMicIcon").style.display = "";
    document.getElementById("tpStopIcon").style.display = "none";
  }
  document.getElementById("tpRecDot").className = "tp-rec-dot";
  document.getElementById("tpRecTimer").textContent = "00:00";
  document.getElementById("tpLiveStrip").classList.remove("active");
  showCustomToast(msg || "خطأ في التسجيل");
}

function _tpUpdateErrors() {
  _tpUpdateErrorPill();
}
function tpPrev() {
  const c = _tp.expectedIdx !== null ? _tp.expectedIdx : _tp.ayahs.length;
  _tpSetExpected(Math.max(0, c - 1));
}
function tpSkipBack() {
  const c = _tp.expectedIdx !== null ? _tp.expectedIdx : _tp.ayahs.length;
  _tpSetExpected(Math.max(0, c - 3));
}
function tpToggleText() {
  _tp.peekMode = !_tp.peekMode;
  document.getElementById("tpEyeBtn").classList.toggle("active", _tp.peekMode);
  document
    .querySelectorAll(".tasmee-mask:not(.revealed)")
    .forEach((m) => m.classList.toggle("peek-mode", _tp.peekMode));
}

function closeTasmeePro() {
  _tarteelTasmeeMode = false;
  _tp.recording = false;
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
  _tp.masksByAyah = {};
  _tp.revealedMasks = new Set();
  const container = document.getElementById("tpImageContainer");
  if (container) container.innerHTML = "";
  document.getElementById("tpLiveStrip").classList.remove("active");
  document.getElementById("tasmeeProPanel").style.display = "none";
  document.body.style.overflow = "";
}
