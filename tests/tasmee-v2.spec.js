// Tasmee' Pro v2 (pages/quran.html) — text-rendered masking panel
const { test, expect } = require("@playwright/test");

const BASE_URL = "http://localhost:8080";
const VIEWPORTS = [
  { name: "small phone", width: 360, height: 640 },
  { name: "iPhone 12", width: 390, height: 844 },
  { name: "large phone", width: 412, height: 915 },
  { name: "tablet", width: 768, height: 1024 },
];

// open the page, dismiss first-run modals, wait for the DB, open the panel
async function openPanel(page, quranPage) {
  await page.goto(`${BASE_URL}/pages/quran.html?page=${quranPage}`, {
    waitUntil: "domcontentloaded",
    timeout: 20000,
  });
  await page.evaluate(() => {
    try {
      dlSkip();
    } catch (e) {}
    const dl = document.getElementById("dlModal");
    if (dl) dl.style.display = "none";
  });
  await page.waitForFunction(
    () => typeof dbReady !== "undefined" && dbReady,
    null,
    { timeout: 20000 },
  );
  await page.evaluate(async (p) => {
    await _v2LoadQuranText();
    await _v2Open(p);
  }, quranPage);
  await page.waitForFunction(
    () => window._tpv2 && _tpv2.words.length > 0,
    null,
    { timeout: 15000 },
  );
  await page.waitForTimeout(300);
}

test("panel renders 15 text lines with masked words and visible medallions (p287)", async ({
  page,
}) => {
  await openPanel(page, 287);
  expect(await page.locator("#tpv2PageHost > *").count()).toBe(15);
  const masked = await page.locator("#tpv2PageHost .tpv2-word.masked").count();
  expect(masked).toBeGreaterThan(50);
  // medallions never masked: digits-only (the font ligates them into the sign)
  const markers = await page.locator("#tpv2PageHost .tpv2-marker").count();
  expect(markers).toBeGreaterThanOrEqual(8);
  expect(
    await page.locator("#tpv2PageHost .tpv2-marker").first().textContent(),
  ).toMatch(/^[٠-٩]+$/);
});

test("tapping a medallion starts the session from that ayah", async ({
  page,
}) => {
  await openPanel(page, 287);
  const r = await page.evaluate(() => {
    _v2StartFromAyah(17, 53);
    const range = _tpv2.ayahRanges["17_53"];
    return {
      ptr: _tpv2.ptr,
      rangeStart: range.start,
      revealedBefore: document.querySelectorAll(
        "#tpv2PageHost .tpv2-word:not(.masked)",
      ).length,
    };
  });
  expect(r.ptr).toBe(r.rangeStart);
  expect(r.ptr).toBeGreaterThan(0);
  expect(r.revealedBefore).toBe(r.rangeStart); // everything before is context
});

test("masked words keep layout: transparent color, non-zero width", async ({
  page,
}) => {
  await openPanel(page, 287);
  const word = page.locator("#tpv2PageHost .tpv2-word.masked").first();
  const { color, width } = await word.evaluate((el) => ({
    color: getComputedStyle(el).color,
    width: el.getBoundingClientRect().width,
  }));
  expect(color).toBe("rgba(0, 0, 0, 0)");
  expect(width).toBeGreaterThan(0);
});

test("stream transcript reveals words in order; skipped word flagged missed (p2)", async ({
  page,
}) => {
  await openPanel(page, 2);
  const r = await page.evaluate(() => {
    _tpHandleStreamResult({ transcript: "الم ذلك الكتاب لا فيه هدى للمتقين" });
    return {
      ptr: _tpv2.ptr,
      missed: document.querySelectorAll(".tpv2-word.missed").length,
      revealed: document.querySelectorAll(
        "#tpv2PageHost .tpv2-word:not(.masked)",
      ).length,
    };
  });
  // «ريب» looks skipped: the pointer waits on it until a second window agrees
  // (the recogniser drops words now and then)
  expect(r.ptr).toBe(4);
  expect(r.missed).toBe(0);
  expect(r.revealed).toBe(4);

  // sliding-window transcript (the worker hears only the last few seconds):
  // the words already heard slid out, «ريب» is still missing, so it is a
  // mistake and the pointer moves on with the new words
  const r2 = await page.evaluate(() => {
    _tpHandleStreamResult({ transcript: "هدى للمتقين الذين يؤمنون بالغيب" });
    return {
      ptr: _tpv2.ptr,
      missed: document.querySelectorAll(".tpv2-word.missed").length,
    };
  });
  expect(r2.ptr).toBe(11);
  expect(r2.missed).toBe(1);
});

test("final result follows transcript evidence; an evidenced wrong ayah counts an error", async ({
  page,
}) => {
  await openPanel(page, 287);
  const r = await page.evaluate(() => {
    _aiHandleResult({
      surah: 17,
      ayah: 50,
      surahName: "الإسراء",
      score: 0.9,
      transcript: "قل كونوا حجارة أو حديدا",
    });
    const afterOk = { ptr: _tpv2.ptr, errors: _tpv2.errors };
    _aiHandleResult({
      surah: 18,
      ayah: 1,
      surahName: "الكهف",
      score: 0.95,
      transcript: _tpv2.quranIndex["18_1"].words.join(" "),
    }); // not on page
    return { afterOk, errorsAfterWrong: _tpv2.errors };
  });
  expect(r.afterOk.ptr).toBeGreaterThan(0);
  expect(r.afterOk.errors).toBe(0);
  expect(r.errorsAfterWrong).toBe(1);
});

test("final result reveals only the words recited; a failed recognition is not an error", async ({
  page,
}) => {
  await openPanel(page, 287);
  const r = await page.evaluate(() => {
    // half of 17:50 recited: the verse match names the ayah, but only the
    // recited words are revealed
    _aiHandleResult({
      surah: 17,
      ayah: 50,
      surahName: "الإسراء",
      score: 0.6,
      transcript: "قل كونوا حجارة",
    });
    const partial = { ptr: _tpv2.ptr, errors: _tpv2.errors };
    // nothing recognised at all
    _aiHandleResult({ transcript: "" });
    // a low-confidence verse guess with no matching words reveals nothing
    _aiHandleResult({ surah: 17, ayah: 51, score: 0.5, transcript: "" });
    return { partial, after: { ptr: _tpv2.ptr, errors: _tpv2.errors } };
  });
  expect(r.partial.ptr).toBe(3);
  expect(r.partial.errors).toBe(0);
  expect(r.after.ptr).toBe(3);
  expect(r.after.errors).toBe(0);
});

test("Al-Fatiha heard on Al-Imran does not reveal words or create errors", async ({
  page,
}) => {
  await openPanel(page, 50);
  const r = await page.evaluate(() => {
    for (const transcript of [
      "بسم الله الرحمن الرحيم الحمد",
      "الحمد لله رب العالمين الرحمن الرحيم مالك يوم الدين",
      "إياك نعبد وإياك نستعين اهدنا الصراط المستقيم",
      "صراط الذين أنعمت عليهم غير المغضوب عليهم ولا الضالين",
    ]) {
      _tpHandleStreamResult({ transcript });
    }
    // Even a very confident local verse candidate cannot override its audio.
    _aiHandleResult({
      surah: 3,
      ayah: 2,
      score: 0.99,
      transcript: "صراط الذين أنعمت عليهم غير المغضوب عليهم",
    });
    const wrong = { page: _tpv2.page, ptr: _tpv2.ptr, errors: _tpv2.errors };
    _tpHandleStreamResult({ transcript: "الم الله لا إله إلا هو الحي القيوم" });
    return {
      wrong,
      right: {
        ptr: _tpv2.ptr,
        errors: _tpv2.errors,
        end: _tpv2.ayahRanges["3_2"].end,
      },
    };
  });
  expect(r.wrong).toEqual({ page: 50, ptr: 0, errors: 0 });
  expect(r.right.ptr).toBe(r.right.end + 1);
  expect(r.right.errors).toBe(0);
});

test("only sustained unmatched recitation shows a non-scoring notice", async ({
  page,
}) => {
  await openPanel(page, 50);
  const mismatch = "لم تتطابق التلاوة مع هذه الصفحة. تأكّد من الصفحة ثم تابع.";
  const preview = await page.evaluate((message) => {
    const toast = document.getElementById("customToast");
    const observed = [];
    const observe = () => observed.push(toast.textContent.includes(message));
    const heard = (transcript) => _tpHandleStreamResult({ transcript });
    _tp.recording = true;
    for (const transcript of [
      "",
      "الم",
      "بسم الله الرحمن الرحيم",
      "ضج خخخ زز",
    ]) {
      heard(transcript);
    }
    observe();
    const wrong = "الحمد لله رب العالمين الرحمن الرحيم مالك يوم الدين";
    heard(wrong);
    heard(wrong);
    heard(wrong);
    observe();
    heard("مالك يوم الدين إياك نعبد وإياك نستعين اهدنا الصراط المستقيم");
    observe();
    heard("صراط الذين أنعمت عليهم غير المغضوب عليهم ولا الضالين");
    observe();
    const wrongState = { ptr: _tpv2.ptr, errors: _tpv2.errors };
    heard("الم الله لا إله إلا هو الحي القيوم");
    _tp.recording = false;
    return {
      observed,
      wrongState,
      ptr: _tpv2.ptr,
      errors: _tpv2.errors,
      pending: _tpv2.mismatch,
    };
  }, mismatch);
  expect(preview.observed).toEqual([false, false, false, true]);
  expect(preview.wrongState).toEqual({ ptr: 0, errors: 0 });
  expect(preview.ptr).toBeGreaterThan(0);
  expect(preview.errors).toBe(0);
  expect(preview.pending).toBeNull();
});

test("skipped words count as errors and the completion toast shows once", async ({
  page,
}) => {
  await openPanel(page, 2);
  const r = await page.evaluate(() => {
    const toasts = [];
    const orig = window.showCustomToast;
    window.showCustomToast = (m) => toasts.push(m);
    _tpHandleStreamResult({ transcript: "الم ذلك الكتاب لا فيه هدى للمتقين" });
    _tpHandleStreamResult({ transcript: "هدى للمتقين الذين يؤمنون بالغيب" });
    const errors = _tpv2.errors;
    _v2SetPtr(_tpv2.words.length);
    _v2MarkExpected();
    _v2MarkExpected();
    window.showCustomToast = orig;
    return {
      errors,
      done: toasts.filter((m) => m.includes("أتممت")).length,
      live: document.getElementById("tpErrorPill").getAttribute("aria-live"),
    };
  });
  expect(r.errors).toBe(1); // «ريب» skipped
  expect(r.done).toBe(1);
  expect(r.live).toBe("polite");
});

test("surah headers and basmalas render on multi-surah page (p604)", async ({
  page,
}) => {
  await openPanel(page, 604);
  expect(await page.locator(".tpv2-surah-header").count()).toBe(3);
  expect(await page.locator(".tpv2-basmala").count()).toBe(3);
});

test("peek mode ghosts hidden words; undo controls re-mask", async ({
  page,
}) => {
  await openPanel(page, 287);
  const r = await page.evaluate(() => {
    _tpHandleStreamResult({ transcript: "قل كونوا حجارة أو حديدا" });
    const revealed = _tpv2.ptr;
    tpPrev();
    const afterPrev = _tpv2.ptr;
    tpSkipBack();
    const afterSkip = _tpv2.ptr;
    tpToggleText();
    return {
      revealed,
      afterPrev,
      afterSkip,
      peek: document.getElementById("tpv2PageHost").classList.contains("peek"),
    };
  });
  expect(r.revealed).toBe(5);
  expect(r.afterPrev).toBe(4);
  expect(r.afterSkip).toBe(0); // back to start of ayah 50
  expect(r.peek).toBe(true);
});

test("words are drawn from the QPC text: no Tanzil rounded zero (p18)", async ({
  page,
}) => {
  await openPanel(page, 18);
  const r = await page.evaluate(() => {
    const spans = [...document.querySelectorAll("#tpv2PageHost .tpv2-word")];
    return {
      words: spans.length,
      roundedZero: spans.filter((s) => s.textContent.includes("\u06DF")).length,
      qpcSukun: spans.filter((s) => s.textContent.includes("كَانُواْ")).length,
      matched: _tpv2.words.length,
    };
  });
  expect(r.words).toBeGreaterThan(100);
  expect(r.roundedZero).toBe(0);
  expect(r.qpcSukun).toBeGreaterThan(0); // فِيمَا كَانُواْ, ayah 113
  expect(r.matched).toBeGreaterThan(100);
});

test("the mistakes count opens a list; a word in it points to the page (p2)", async ({
  page,
}) => {
  await openPanel(page, 2);
  await page.evaluate(() => {
    _tpHandleStreamResult({ transcript: "الم ذلك الكتاب لا فيه هدى للمتقين" });
    _tpHandleStreamResult({ transcript: "هدى للمتقين الذين يؤمنون بالغيب" });
    _aiHandleResult({
      surah: 18,
      ayah: 1,
      surahName: "الكهف",
      score: 0.95,
      transcript: _tpv2.quranIndex["18_1"].words.join(" "),
    }); // not on page
  });
  expect(await page.evaluate(() => _tpv2.errors)).toBe(2);
  await expect(page.locator("#tpErrCount")).toHaveText("٢");
  // the count lives in the dock only; the header has no second one
  await expect(page.locator("#tpErrorBadge")).toHaveCount(0);

  await page.locator("#tpErrorPill").click();
  const sheet = page.locator("#tpErrSheet");
  await expect(sheet).toBeVisible();
  await expect(sheet.locator(".tpv2-err-row")).toHaveCount(2);
  await expect(sheet.locator(".tpv2-err-row.other")).toHaveCount(1);
  const word = sheet.locator(".tpv2-err-word");
  await expect(word).toHaveCount(1);
  await word.click();
  await expect(sheet).toBeHidden();
  await expect(page.locator("#tpv2PageHost .tpv2-word.found")).toHaveCount(1);
  const found = await page.evaluate(() => {
    const el = document.querySelector("#tpv2PageHost .tpv2-word.found");
    return el.classList.contains("missed");
  });
  expect(found).toBe(true);

  // it opens again after closing
  await page.locator("#tpErrorPill").click();
  await expect(sheet).toBeVisible();
  await page.locator(".tpv2-errsheet-close").click();
  await expect(sheet).toBeHidden();
});

test("a missed word hidden again to be recited again leaves the list (p2)", async ({
  page,
}) => {
  await openPanel(page, 2);
  const r = await page.evaluate(() => {
    _tpHandleStreamResult({ transcript: "الم ذلك الكتاب لا فيه هدى للمتقين" });
    _tpHandleStreamResult({ transcript: "هدى للمتقين الذين يؤمنون بالغيب" });
    const before = _tpv2.errors;
    _v2SetPtr(3); // back before «ريب»
    return {
      before,
      after: _tpv2.errors,
      list: _tpv2.mistakes.length,
      pill: document.getElementById("tpErrCount").textContent,
    };
  });
  expect(r.before).toBe(1);
  expect(r.after).toBe(0);
  expect(r.list).toBe(0);
  expect(r.pill).toBe("٠");
});

for (const vp of VIEWPORTS) {
  test(`no overlap or clipping at ${vp.name} (${vp.width}x${vp.height})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await openPanel(page, 287);
    const r = await page.evaluate(() => {
      const dock = document.querySelector(".tpv2-dock").getBoundingClientRect();
      const host = document.getElementById("tpv2PageHost");
      const kids = [...document.querySelectorAll(".tpv2-dock > *")].map((c) =>
        c.getBoundingClientRect(),
      );
      let overlap = false;
      for (let i = 0; i < kids.length - 1; i++) {
        for (let j = i + 1; j < kids.length; j++) {
          if (
            Math.min(kids[i].right, kids[j].right) -
              Math.max(kids[i].left, kids[j].left) >
            1
          )
            overlap = true;
        }
      }
      let lineOverflow = 1;
      if (typeof _v2LineRatio === "function") lineOverflow = _v2LineRatio(host);
      return {
        overlap,
        dockInside:
          dock.left >= 0 &&
          dock.right <= innerWidth &&
          dock.bottom <= innerHeight,
        contentClear: host.getBoundingClientRect().bottom <= dock.top,
        lineOverflow,
      };
    });
    expect(r.overlap, "dock buttons overlap").toBe(false);
    expect(r.dockInside, "dock clipped by viewport").toBe(true);
    expect(r.contentClear, "page content hidden behind dock").toBe(true);
    expect(r.lineOverflow, "text line overflows page").toBeLessThanOrEqual(
      1.01,
    );
  });
}

test("normal reading mode unaffected: mushaf image still renders", async ({
  page,
}) => {
  await page.goto(`${BASE_URL}/pages/quran.html?page=3`, {
    waitUntil: "domcontentloaded",
    timeout: 20000,
  });
  await page.evaluate(() => {
    try {
      dlSkip();
    } catch (e) {}
    const dl = document.getElementById("dlModal");
    if (dl) dl.style.display = "none";
  });
  await expect(page.locator("#pageImg")).toBeVisible();
  expect(await page.locator("#tasmeeProPanel").isVisible()).toBe(false);
});

test("the header timer shows once recitation starts and freezes on pause (p2)", async ({
  page,
}) => {
  await openPanel(page, 2);
  const timer = page.locator("#tpRecPill");
  await expect(timer).not.toHaveClass(/\bon\b/);
  await expect(timer).toBeHidden();
  const r = await page.evaluate(() => {
    _tpv2.started = true;
    _tp.timerAcc = 65000; // as if 1:05 were already recited
    _v2TimerStart();
    _v2TimerPause();
    return document.getElementById("tpRecTimer").textContent;
  });
  expect(r).toBe("01:05");
  await expect(timer).toHaveClass(/\bon\b/);
  await expect(timer).toBeVisible();
  // a new page session starts from zero, hidden again
  await page.evaluate(() => {
    _tpv2.started = false;
    _v2TimerReset();
  });
  await expect(page.locator("#tpRecTimer")).toHaveText("00:00");
  await expect(timer).toBeHidden();
});

for (const size of [
  { width: 412, height: 915 },
  { width: 360, height: 640 },
]) {
  test(`Al Imran separator and basmala fit their own rows at ${size.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await openPanel(page, 50);
    const layout = await page.evaluate(() => {
      const host = document.getElementById("tpv2PageHost");
      const title = host.querySelector(".tpv2-surah-header");
      const name = title.querySelector("span").getBoundingClientRect();
      const row = title.getBoundingClientRect();
      const basmala = host.querySelector(".tpv2-basmala");
      const art = getComputedStyle(basmala, "::before");
      const last = host.lastElementChild.getBoundingClientRect();
      return {
        centered:
          Math.abs(name.left + name.right - row.left - row.right) < 2 &&
          Math.abs(name.top + name.bottom - row.top - row.bottom) < 2,
        bounded:
          parseFloat(art.width) <= row.width * 0.53 &&
          basmala.offsetHeight <= host.clientHeight / 15 + 1,
        visible:
          row.top >= 0 &&
          last.bottom <=
            document.querySelector(".tpv2-dock").getBoundingClientRect().top,
        masked: host.querySelectorAll(".tpv2-word.masked").length,
      };
    });
    expect(layout).toEqual({
      centered: true,
      bounded: true,
      visible: true,
      masked: 135,
    });
  });
}

// The app's dialogs queue and the old one lingers while it closes, so wait for a new one.
async function nextDialog(page, prevId) {
  const id = await (
    await page.waitForFunction((prev) => {
      const d = [...document.querySelectorAll(".app-dlg")].pop();
      const i = d && d.getAttribute("aria-describedby");
      return i && i !== prev ? i : false;
    }, prevId)
  ).jsonValue();
  return { id, dlg: page.locator(`.app-dlg[aria-describedby="${id}"]`) };
}

test("the first recording explains the microphone before the system asks; later ones do not", async ({
  page,
}) => {
  await openPanel(page, 17);
  await page.evaluate(() => {
    localStorage.removeItem("tasmee_mic_explained");
    window.__mic = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      window.__mic++;
      throw Object.assign(new Error("stop"), { name: "NotFoundError" });
    };
    _tarteelReady = true;
    window.__run = tpToggleRecord();
  });
  let d = await nextDialog(page, "");
  await expect(d.dlg).toContainText("يحتاج التسميع إلى الميكروفون");
  await expect(d.dlg).toContainText("لا يُحفظ لها تسجيل");
  expect(await page.evaluate(() => window.__mic)).toBe(0);
  // «ليس الآن»: nothing is asked of the device, and it will be explained again
  await d.dlg.locator(".app-dlg-cancel").click();
  await page.evaluate(() => window.__run);
  expect(await page.evaluate(() => window.__mic)).toBe(0);
  expect(await page.evaluate(() => localStorage.getItem("tasmee_mic_explained"))).toBeNull();
  // «متابعة»: remembered, and the device is asked (the stub then fails, which shows its own dialog)
  await page.evaluate(() => { window.__run = tpToggleRecord(); });
  d = await nextDialog(page, d.id);
  await d.dlg.locator(".app-dlg-ok").click();
  await expect.poll(() => page.evaluate(() => window.__mic)).toBe(1);
  expect(await page.evaluate(() => localStorage.getItem("tasmee_mic_explained"))).toBe("1");
  d = await nextDialog(page, d.id);
  await expect(d.dlg).toContainText("تعذّر استخدام الميكروفون");
  await d.dlg.locator(".app-dlg-cancel").click();
  // once explained, it goes straight to the device
  await page.evaluate(() => { window.__run = tpToggleRecord(); });
  await expect.poll(() => page.evaluate(() => window.__mic)).toBe(2);
  d = await nextDialog(page, d.id);
  await expect(d.dlg).toContainText("تعذّر استخدام الميكروفون");
});

test("a refused microphone offers to try again or to carry on reading", async ({
  page,
}) => {
  await openPanel(page, 17);
  await page.evaluate(() => {
    localStorage.setItem("tasmee_mic_explained", "1");
    window.__mic = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      window.__mic++;
      throw Object.assign(new Error("denied"), { name: "NotAllowedError" });
    };
    _tarteelReady = true;
    tpToggleRecord();
  });
  let d = await nextDialog(page, "");
  await expect(d.dlg).toContainText("تعذّر استخدام الميكروفون");
  await expect(d.dlg).toContainText("فعّل إذن الميكروفون");
  await expect(d.dlg.locator(".app-dlg-ok")).toHaveText("إعادة المحاولة");
  await expect(d.dlg.locator(".app-dlg-cancel")).toHaveText("متابعة القراءة");
  // try again asks the device again, and fails the same way here
  await d.dlg.locator(".app-dlg-ok").click();
  await expect.poll(() => page.evaluate(() => window.__mic)).toBe(2);
  d = await nextDialog(page, d.id);
  await expect(d.dlg).toContainText("تعذّر استخدام الميكروفون");
  // carry on reading: the window closes, nothing more is asked, the Mushaf is still there
  await d.dlg.locator(".app-dlg-cancel").click();
  await expect(page.locator(".app-dlg")).toHaveCount(0);
  expect(await page.evaluate(() => window.__mic)).toBe(2);
  await expect(page.locator("#tasmeeProPanel")).toBeVisible();
});

test("live audio starts promptly, bounds worker input and resets on resume", async ({
  page,
}) => {
  await openPanel(page, 17);
  const result = await page.evaluate(async () => {
    localStorage.setItem("tasmee_mic_explained", "1"); // the first-use explanation has its own test
    const messages = [];
    _tarteelReady = true;
    _tarteelWorker = {
      postMessage({ type, audio }) {
        messages.push([type, audio.length]);
      },
    };
    navigator.mediaDevices.getUserMedia = async () => new MediaStream();
    window.AudioContext = class {
      createMediaStreamSource() {
        return { connect() {} };
      }
      createScriptProcessor(size) {
        return { size, connect() {}, disconnect() {} };
      }
      async close() {}
    };
    await tpToggleRecord();
    const size = _tpScriptProc.size;
    function feed(count) {
      for (let i = 0; i < count; i++) {
        _tpScriptProc.onaudioprocess({
          inputBuffer: {
            length: size,
            getChannelData: () => new Float32Array(size),
          },
        });
      }
    }
    const tab = document.getElementById("tpLiveStrip");
    _tpHandleStreamResult({ transcript: "noise 123 ضوضاء" });
    const listening = tab.innerText.trim();
    feed(15);
    const early = messages.length;
    feed(1);
    feed(48); // One request remains in flight until the worker replies.
    _tpHandleStreamResult({ transcript: "" });
    _v2SetPtr(3);
    await tpToggleRecord();
    const hidden = !tab.offsetHeight;
    _aiHandleResult({ transcript: "" });
    const paused = document
      .getElementById("tpMicBtn")
      .classList.contains("is-paused");
    _v2StreamNext();
    await tpToggleRecord();
    feed(16);
    const ptr = _tpv2.ptr;
    closeTasmeePro();
    return { size, early, messages, paused, ptr, listening, hidden };
  });
  expect(result).toEqual({
    listening: "جاري الاستماع",
    hidden: true,
    size: 1024,
    early: 0,
    messages: [
      ["stream", 16384],
      ["stream", 56000],
      ["recognize", 65536],
      ["stream", 16384],
    ],
    paused: true,
    ptr: 3,
  });
});

test("a pending live turn respects pause and only advances once", async ({
  page,
}) => {
  await openPanel(page, 17);
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:01:00Z"));
  await page.evaluate(() => {
    _tp.recording = true;
    _v2SetPtr(_tpv2.words.length);
    _tp.recording = false;
  });
  await page.clock.runFor(300);
  expect(await page.evaluate(() => _tpv2.page)).toBe(17);
  await page.evaluate(() => {
    _tp.recording = true;
    _v2MarkExpected();
    _v2MarkExpected();
  });
  await page.clock.runFor(249);
  expect(await page.evaluate(() => _tpv2.page)).toBe(17);
  await page.clock.runFor(51);
  expect(await page.evaluate(() => _tpv2.page)).toBe(18);
});

for (const width of [320, 360, 412]) {
  test(`all surah labels fit beside the page picker and timer (${width}px)`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openPanel(page, 294);
    const url = page.url();
    const surah = page.locator("#tpv2Surah");
    const current = page.locator("#tpPageLabel");
    const input = page.locator("#tpPickInput");
    await expect(surah.locator("span")).toHaveText("١٨ - الكهف");
    await expect(current).toContainText("٢٩٤");
    const overflow = await page.evaluate(async () => {
      await document.fonts.ready;
      _tpv2.started = true;
      _tp.timerAcc = 267000;
      _v2TimerStart();
      const header = document.querySelector(".tpv2-header");
      const controls = Array.from(
        header.querySelectorAll(".tpv2-hbtn, .tpv2-htitle button, #tpRecPill"),
      );
      const failed = [];
      for (const entry of SURAH_MAP) {
        _v2SetHeader(604, entry);
        const label = document.querySelector("#tpv2Surah span");
        const boxes = controls
          .map((element) => element.getBoundingClientRect())
          .sort((a, b) => a.left - b.left);
        if (
          label.scrollWidth > label.clientWidth + 1 ||
          boxes.some(
            (box, i) =>
              box.left < 0 ||
              box.right > innerWidth ||
              (i > 0 && box.left < boxes[i - 1].right - 0.1),
          )
        ) {
          failed.push(entry.name);
        }
      }
      _tpv2.started = false;
      _v2TimerReset();
      _v2SetHeader(294);
      return failed;
    });
    expect(overflow).toEqual([]);
    await current.click();
    await input.fill("٢٩٥");
    await input.press("Enter");
    await expect(current).toContainText("٢٩٥");
    await expect(surah.locator("span")).toHaveText("١٨ - الكهف");
    await surah.click();
    await expect(input).toBeFocused();
    await input.fill("١٨");
    await input.press("Enter");
    await expect(surah.locator("span")).toHaveText("١٨ - الكهف");
    await expect(current).toContainText("٢٩٣");
    expect(page.url()).toBe(url);
    const audio = page.locator("#tpFxBtn");
    const audioLabel = await audio.getAttribute("aria-label");
    await audio.click();
    await expect(audio).not.toHaveAttribute("aria-label", audioLabel);
    await page.getByRole("button", { name: "إغلاق التسميع", exact: true }).click();
    await expect(page.locator("#tasmeeProPanel")).toBeHidden();
  });
}

test("header pickers keep progress on cancellation and switch within Tasmee", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await openPanel(page, 17);
  const url = page.url();
  const surah = page.locator("#tpv2Surah");
  const current = page.locator("#tpPageLabel");
  const input = page.locator("#tpPickInput");
  for (const button of [surah, current]) {
    const box = await button.boundingBox();
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
  }
  await page.evaluate(() => {
    _tpv2.started = true;
    _v2SetPtr(3);
  });
  await current.press("Enter");
  await expect(input).toBeFocused();
  for (const value of ["", "٠", "٦٠٥", "1.5", "٢a"]) {
    await input.fill(value);
    await input.press("Enter");
    await expect(input).toHaveAttribute("aria-invalid", "true");
  }
  await input.press("Escape");
  await expect(current).toBeFocused();
  await current.click();
  await input.press("Enter");
  await expect(current).toBeFocused();
  await surah.press("Space");
  await input.fill("ال عمران");
  await page.evaluate(() => {
    _tp.recording = true;
  });
  const nativeDialogs = [];
  page.on("dialog", (dialog) => {
    nativeDialogs.push(dialog.type());
    void dialog.dismiss();
  });
  const confirmation = page.getByRole("alertdialog", {
    name: "الانتقال في المصحف",
  });
  await input.press("Enter");
  await expect(confirmation).toBeVisible();
  const cancel = confirmation.getByRole("button", { name: "إلغاء" });
  await expect(cancel).toBeFocused();
  expect(await page.evaluate(() => _tp.recording)).toBe(true);
  await cancel.click();
  await expect(confirmation).toHaveCount(0);
  await expect(input).toHaveValue("ال عمران");
  await expect(input).toBeFocused();
  expect(await page.evaluate(() => [_tpv2.ptr, _tp.recording])).toEqual([
    3,
    true,
  ]);

  await input.press("Enter");
  await confirmation.getByRole("button", { name: "انتقل" }).click();
  await expect(confirmation).toHaveCount(0);
  expect(await page.evaluate(() => _tp.recording)).toBe(false);
  expect(nativeDialogs).toEqual([]);
  await expect(current).toContainText("٥٠");
  expect(
    await page.evaluate(() => [_tpv2.page, _tpv2.started, _tpv2.ptr]),
  ).toEqual([50, false, 0]);
  await current.click();
  await input.fill("٦٠٤");
  await input.press("Enter");
  await surah.click();
  await input.fill("١١٤");
  await input.press("Enter");
  expect(await page.evaluate(() => _tpv2.words[_tpv2.ptr].surah)).toBe(114);
  await expect(surah).toContainText("الناس");
  await page.evaluate(() => {
    _tpHandleStreamResult({ destination: 0, transcript: "قل أعوذ برب الناس" });
  });
  expect(
    await page.evaluate(() => _tpv2.ptr === _tpv2.ayahRanges["114_1"].start),
  ).toBe(true);
  await expect(page.locator("#tasmeeProPanel")).toBeVisible();
  expect(page.url()).toBe(url);
});

test("a stale Tasmee confirmation never changes a new page or closed session", async ({
  page,
}) => {
  await openPanel(page, 17);
  const label = page.locator("#tpPageLabel");
  const input = page.locator("#tpPickInput");
  const confirmation = page.getByRole("alertdialog", {
    name: "الانتقال في المصحف",
  });
  const confirmChoice = confirmation.getByRole("button", { name: "انتقل" });
  await page.evaluate(() => {
    _tpv2.started = true;
    _v2SetPtr(3);
  });

  await label.click();
  await input.fill("٥٠");
  await input.press("Enter");
  await expect(confirmation).toBeVisible();
  await page.evaluate(() => {
    void _v2Choose(53); // ignored while waiting for the first choice
    _v2TurnPage();
  });
  await confirmChoice.click();
  await expect(confirmation).toHaveCount(0);
  await expect(label).toContainText("١٨");
  await expect(page.locator("#tpPickError")).toContainText(
    "تغيّرت جلسة التسميع",
  );
  await expect(input).toHaveValue("٥٠");
  expect(await page.evaluate(() => _tpv2.started)).toBe(true);

  await input.press("Enter");
  await expect(confirmation).toBeVisible();
  await page.evaluate(() => closeTasmeePro());
  await confirmChoice.click();
  await expect(confirmation).toHaveCount(0);
  await expect(page.locator("#tasmeeProPanel")).toBeHidden();
  expect(await page.evaluate(() => _tpv2.page)).toBe(18);
});

for (const [width, height, quranPage] of [
  [412, 915, 17],
  [320, 568, 50],
  [390, 844, 604],
  [667, 375, 529],
]) {
  test(`listening status does not move or cover the Mushaf at ${width}x${height} (p${quranPage})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await openPanel(page, quranPage);
    const result = await page.evaluate(async () => {
      await document.fonts.ready;
      _v2FitFont();
      const host = document.getElementById("tpv2PageHost");
      const tab = document.getElementById("tpLiveStrip");
      const dock = document.querySelector(".tpv2-dock");
      const measure = () => {
        const r = host.getBoundingClientRect();
        return [r.x, r.y, r.width, r.height, getComputedStyle(host).fontSize];
      };
      const before = measure();
      _v2Listening(true);
      const active = measure();
      const box = tab.getBoundingClientRect();
      const overlaps = (r) =>
        r.width > 0 &&
        r.height > 0 &&
        r.left < box.right &&
        r.right > box.left &&
        r.top < box.bottom &&
        r.bottom > box.top;
      const range = document.createRange();
      const coverText = [...host.querySelectorAll(".tpv2-line > *")].some(
        (word) => {
          range.selectNodeContents(word);
          return overlaps(range.getBoundingClientRect());
        },
      );
      const coverDock = overlaps(dock.getBoundingClientRect());
      const headerOverlap =
        overlaps(
          document.querySelector(".tpv2-htitle").getBoundingClientRect(),
        ) ||
        overlaps(document.getElementById("tpRecPill").getBoundingClientRect());
      _v2Listening(false);
      return {
        before,
        active,
        after: measure(),
        coverText,
        coverDock,
        headerOverlap,
        visible: box.width > 0 && box.height > 0,
      };
    });
    expect(result.active).toEqual(result.before);
    expect(result.after).toEqual(result.before);
    expect(result.visible).toBe(true);
    expect(result.coverText).toBe(false);
    expect(result.coverDock).toBe(false);
    expect(result.headerOverlap).toBe(false);
  });
}

test("sound and vibration switch cycles and is remembered (p2)", async ({
  page,
}) => {
  await openPanel(page, 2);
  const btn = page.locator("#tpFxBtn");
  await expect(btn).toBeVisible();
  const box = await btn.boundingBox();
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(32);
  await expect(btn).toHaveAttribute("aria-label", /الصوت والاهتزاز/);
  await btn.click();
  await expect(btn).toHaveAttribute("aria-label", /الاهتزاز فقط/);
  await btn.click();
  await expect(btn).toHaveAttribute("aria-label", /بلا صوت/);
  expect(
    await page.evaluate(() => localStorage.getItem("tasmeeFeedback")),
  ).toBe("off");
  await btn.click();
  await expect(btn).toHaveAttribute("aria-label", /الصوت والاهتزاز/);
});

test("a word said wrongly is named, can be marked fixed, and dismissed (p2)", async ({
  page,
}) => {
  await openPanel(page, 2);
  await page.evaluate(() => {
    _v2RevealWord(4);
    _v2NoteWrong(5, "كتب");
    _v2ShowErrorCount(true);
  });
  await expect(page.locator("#tpErrCount")).toHaveText("١");
  await page.locator("#tpErrorPill").click();
  const sheet = page.locator("#tpErrSheet");
  await expect(sheet.locator(".tpv2-err-chip.wrong")).toHaveCount(1);
  await expect(sheet).toContainText("بغير لفظها");
  await page.evaluate(() => {
    _v2NoteFixed(5);
    _v2ShowErrorCount(false);
    _v2FillErrors();
  });
  await expect(sheet.locator(".tpv2-err-chip.fixed")).toHaveCount(1);
  await expect(page.locator("#tpErrCount")).toHaveText("٠");
  await sheet.locator(".tpv2-err-dismiss").click();
  await expect(sheet.locator(".tpv2-err-chip")).toHaveCount(0);
  expect(await page.evaluate(() => _tpv2.mistakes.length)).toBe(0);
});

test.describe("Tasmee touch page turns", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  async function swipe(page, dx, dy) {
    const stage = await page.locator("#tpv2Stage").boundingBox();
    const client = await page.context().newCDPSession(page);
    try {
      const x = Math.round(stage.x + stage.width / 2 - dx / 2);
      const y = Math.round(stage.y + stage.height / 2 - dy / 2);
      const send = (type, touchPoints) =>
        client.send("Input.dispatchTouchEvent", { type, touchPoints });
      await send("touchStart", [{ x, y }]);
      for (const fraction of [0.25, 0.5, 0.75, 1]) {
        await send("touchMove", [{ x: Math.round(x + dx * fraction), y: Math.round(y + dy * fraction) }]);
      }
      await send("touchEnd", []);
    } finally {
      await client.detach();
    }
  }

  test("right advances and left goes back without exiting Tasmee", async ({ page }) => {
    await openPanel(page, 17);
    const label = page.locator("#tpPageLabel");
    await swipe(page, 160, 4);
    await expect(label).toHaveText("صفحة ١٨");
    await swipe(page, -160, 4);
    await expect(label).toHaveText("صفحة ١٧");
    await expect(page.locator("#tasmeeProPanel")).toBeVisible();
    expect(await page.evaluate(() => currentPage)).toBe(17);
  });

  test("vertical drags do not turn pages and the first page cannot go back", async ({ page }) => {
    await openPanel(page, 1);
    const label = page.locator("#tpPageLabel");
    await swipe(page, 8, 125);
    await expect(label).toHaveText("صفحة ١");
    await swipe(page, -160, 0);
    await expect(label).toHaveText("صفحة ١");
    await swipe(page, 160, 0);
    await expect(label).toHaveText("صفحة ٢");
  });

  test("swiping with recitation progress asks before changing pages", async ({ page }) => {
    await openPanel(page, 17);
    await page.evaluate(() => {
      _tpv2.started = true;
      _v2SetPtr(3);
    });
    const label = page.locator("#tpPageLabel");
    const dialog = page.getByRole("alertdialog", { name: "الانتقال في المصحف" });
    await swipe(page, 160, 0);
    await dialog.getByRole("button", { name: "إلغاء" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(label).toHaveText("صفحة ١٧");
    expect(await page.evaluate(() => _tpv2.ptr)).toBe(3);
    await swipe(page, 160, 0);
    await dialog.getByRole("button", { name: "انتقل" }).click();
    await expect(label).toHaveText("صفحة ١٨");
    await expect(page.locator("#tasmeeProPanel")).toBeVisible();
  });
});
