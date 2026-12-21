// Home: «تسميع» is a thin banner at the end of «القرآن والتلاوة» that opens
// the mushaf straight into tasmee (pages/quran.html?tasmee=1): the speech
// model sheet first, then the tasmee panel once the model is ready.
const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");

const BASE_URL = "http://localhost:8080";
test.use({ serviceWorkers: "block" });

test.beforeEach(async ({ page }) => {
  await page.route(
    (url) => !url.href.startsWith(BASE_URL),
    (route) => route.abort(),
  );
  await page.addInitScript(() => {
    try {
      localStorage.setItem("zad_lang", "ar");
      localStorage.setItem("zad_lang_chosen", "1");
    } catch {
      /* storage blocked */
    }
  });
});

async function openTasmeeLink(page) {
  // the home card opens the reader on the last page read
  await page.addInitScript(() => {
    try {
      localStorage.setItem("lastPage", "287");
    } catch {
      /* storage blocked */
    }
  });
  await page.goto(`${BASE_URL}/pages/quran.html?page=287&tasmee=1`, {
    waitUntil: "domcontentloaded",
    timeout: 20000,
  });
  await page.evaluate(() => {
    try {
      dlSkip();
    } catch (e) {
      /* no download prompt */
    }
    const dl = document.getElementById("dlModal");
    if (dl) dl.style.display = "none";
  });
}

test("«القرآن والتلاوة» ends with the تسميع banner after تعلم التجويد", async ({
  page,
}) => {
  await page.goto(`${BASE_URL}/index.html`, { waitUntil: "load" });
  const keys = await page.evaluate(() => {
    const t = [...document.querySelectorAll(".section-title")].find(
      (x) => x.dataset.i18n === "section_quran",
    );
    return [
      ...t.parentElement.nextElementSibling.querySelectorAll(".fc-text"),
    ].map((x) => x.dataset.i18n);
  });
  expect(keys).toEqual([
    "card_quran_audio",
    "card_radio",
    "card_memorization",
    "card_ruqyah",
    "card_khatma",
    "card_tajweed",
    "card_tasmee_live",
  ]);
  const banner = page.getByRole("link", { name: "تسميع القرآن", exact: true });
  await expect(banner).toHaveCount(1);
  await expect(banner).toBeVisible();
  await expect(page.locator(".new-badge")).toHaveCount(0);
});

test("the phone تسميع banner keeps its colours and compact height", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto(`${BASE_URL}/index.html`, { waitUntil: "load" });
  const looks = await page.evaluate(() => {
    const el = document.querySelector(".feature-wide");
    const out = {};
    for (const t of ["dark", "light", "sepia", "plain-dark"]) {
      document.documentElement.setAttribute("data-theme", t);
      const cs = getComputedStyle(el);
      out[t] = {
        bg: cs.backgroundImage,
        edge: cs.borderTopColor,
        height: el.getBoundingClientRect().height,
        width: el.getBoundingClientRect().width,
        // the grid's content box: its width without its own padding
        grid:
          el.parentElement.clientWidth -
          parseFloat(getComputedStyle(el.parentElement).paddingLeft) -
          parseFloat(getComputedStyle(el.parentElement).paddingRight),
      };
    }
    return out;
  });
  const bgs = new Set(Object.values(looks).map((l) => l.bg));
  const edges = new Set(Object.values(looks).map((l) => l.edge));
  expect(bgs.size).toBe(4);
  expect(edges.size).toBe(4);
  for (const l of Object.values(looks)) {
    expect(l.height).toBeCloseTo(45, 1); // thin, with a full-size touch target
    expect(Math.abs(l.width - l.grid)).toBeLessThan(2); // full width
  }
});

test("the wide homepage uses a side rail and a larger tasmee banner", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE_URL}/index.html`, { waitUntil: "load" });
  const banner = page.getByRole("link", { name: "تسميع القرآن", exact: true });
  await expect(banner).toHaveAttribute("href", "pages/quran.html?tasmee=1");
  await expect(banner).toBeVisible();
  const boxes = await page.evaluate(() => {
    const bounds = (selector) => {
      const { left, right, width, height } = document.querySelector(selector).getBoundingClientRect();
      return { left, right, width, height };
    };
    return {
      banner: bounds(".feature-wide"),
      section: bounds(".wide-quran"),
      prayer: bounds(".pw-wrap"),
      hero: bounds(".quran-hero"),
      navigation: bounds(".bottom-nav"),
      viewport: innerWidth,
      content: document.documentElement.scrollWidth,
    };
  });
  expect(boxes.banner.height).toBeGreaterThan(60);
  expect(boxes.banner.height).toBeLessThan(77);
  expect(boxes.banner.width).toBeCloseTo(boxes.section.width, 1);
  expect(boxes.hero.height).toBeLessThan(boxes.prayer.height);
  expect(boxes.navigation.left).toBeGreaterThan(boxes.section.right);
  expect(boxes.navigation.height).toBeGreaterThan(boxes.navigation.width);
  expect(boxes.content).toBe(boxes.viewport);
});

test("the narrow home banner opens the saved Mushaf with Enter", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.addInitScript(() => {
    localStorage.setItem("locationAsked", "1");
    localStorage.setItem("lastPage", "287");
  });
  await page.goto(`${BASE_URL}/index.html`);
  const banner = page.getByRole("link", { name: "تسميع القرآن", exact: true });
  await expect(banner).toHaveAttribute("href", "pages/quran.html?tasmee=1");
  for (const theme of ["dark", "light", "sepia", "plain-dark"]) {
    await page.evaluate((value) => document.documentElement.setAttribute("data-theme", value), theme);
    const box = await banner.boundingBox();
    expect(box.height).toBeCloseTo(45, 1);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
  }
  await banner.focus();
  await expect(banner).toBeFocused();
  await banner.press("Enter");
  await expect(page).toHaveURL(/pages\/quran\.html/);
  await page.evaluate(() => {
    if (typeof dlSkip === "function") dlSkip();
    const dl = document.getElementById("dlModal");
    if (dl) dl.style.display = "none";
  });
  await expect(page.locator("#tarteelSheet")).toHaveClass(/visible/, { timeout: 25000 });
  expect(await page.evaluate(() => window.currentPage)).toBe(287);
  await expect(page.locator("#tasmeeProPanel")).toBeHidden();
});

test("?tasmee=1 opens the speech model sheet and drops the parameter", async ({
  page,
}) => {
  await openTasmeeLink(page);
  await expect(page.locator("#tarteelSheet")).toHaveClass(/visible/, {
    timeout: 25000,
  });
  expect(new URL(page.url()).searchParams.get("tasmee")).toBeNull();
  expect(new URL(page.url()).searchParams.get("page")).toBe("287");
  await expect(page.locator("#tasmeeProPanel")).toBeHidden();
});

test("entering tasmee names the download for tasmee, with its size and a later button", async ({
  page,
}) => {
  await openTasmeeLink(page);
  const sheet = page.locator("#tarteelSheet");
  await expect(sheet).toHaveClass(/visible/, { timeout: 25000 });
  await expect(page.locator("#tarteelTitle")).toHaveText("تجهيز التسميع الذكي");
  await expect(page.locator("#tarteelSubtitle")).toContainText(
    "حمّل نموذج التعرّف على التلاوة مرة واحدة",
  );
  await expect(page.locator("#tarteelSizeNote")).toContainText("حجم التحميل حوالي");
  await expect(page.locator("#tarteelSizeNote")).toContainText("م.ب");
  await expect(page.locator("#tarteelDownloadBtn")).toContainText("تحميل وبدء التسميع");
  const later = page.locator("#tarteelLaterBtn");
  await expect(later).toBeVisible();
  await later.click();
  await expect(sheet).not.toHaveClass(/visible/);
  // the microphone button keeps the verse-recognition wording
  await page.evaluate(() => openTarteelSheet());
  await expect(page.locator("#tarteelTitle")).toHaveText("التعرف على الآية");
  await expect(page.locator("#tarteelLaterBtn")).toBeHidden();
  await expect(page.locator("#tarteelSizeNote")).toBeHidden();
  await expect(page.locator("#tarteelDownloadBtn")).toContainText("تحميل النموذج");
});

test("a model download can be cancelled, and a failed one offers a retry", async ({
  page,
}) => {
  await openTasmeeLink(page);
  await expect(page.locator("#tarteelSheet")).toHaveClass(/visible/, {
    timeout: 25000,
  });
  const cancel = page.locator("#tarteelCancelBtn");
  const download = page.locator("#tarteelDownloadBtn");
  await expect(cancel).toBeHidden();
  // a worker that is mid-download
  await page.evaluate(() => {
    window.__terminated = 0;
    _tarteelWorker = { postMessage() {}, terminate() { window.__terminated++; } };
    // the replacement worker is not needed here (it would also try the network)
    window._tarteelInitWorker = () => { _tarteelWorker = { postMessage() {}, terminate() {} }; };
    tarteelDownload();
  });
  await expect(cancel).toBeVisible();
  await expect(download).toBeDisabled();
  await cancel.click();
  expect(await page.evaluate(() => window.__terminated)).toBe(1);
  await expect(cancel).toBeHidden();
  await expect(download).toBeEnabled();
  await expect(download).toContainText("تحميل وبدء التسميع");
  await expect(page.locator("#tarteelStatusText")).toContainText("أُلغي التحميل");
  await expect(page.locator("#tarteelProgressBar")).toBeHidden();
  // a failed download: the button says «إعادة المحاولة», nothing is left to cancel
  await page.evaluate(() => {
    _tarteelWorker = { postMessage() {}, terminate() {} };
    tarteelDownload();
    _tarteelOnMsg({ data: { type: "error", during: "init", message: "fetch failed" } });
  });
  await expect(cancel).toBeHidden();
  await expect(download).toBeEnabled();
  await expect(download).toContainText("إعادة المحاولة");
  await expect(page.locator("#tarteelStatusText")).toContainText("تعذر التحميل");
});

test("retry creates a fresh worker after its script fails to load", async ({ page }) => {
  await openTasmeeLink(page);
  await expect(page.locator("#tarteelSheet")).toHaveClass(/visible/, { timeout: 25000 });
  await page.evaluate(() => {
    if (_tarteelWorker) _tarteelWorker.terminate();
    window.__workers = [];
    window.Worker = class {
      constructor() { window.__workers.push(this); }
      postMessage(message) { this.lastMessage = message; }
      terminate() { this.terminated = true; }
    };
    _tarteelWorker = null;
    tarteelDownload();
    window.__workers[0].onerror({ preventDefault() {} });
  });
  const download = page.locator("#tarteelDownloadBtn");
  await expect(download).toBeEnabled();
  await expect(download).toContainText("إعادة المحاولة");
  await download.click();
  expect(await page.evaluate(() => ({
    previousStopped: window.__workers[0].terminated,
    workers: window.__workers.length,
    retry: window.__workers[1].lastMessage.type,
  }))).toEqual({ previousStopped: true, workers: 2, retry: "init" });
});

test("the tasmee panel opens once the speech model is ready", async ({
  page,
}) => {
  await openTasmeeLink(page);
  await expect(page.locator("#tarteelSheet")).toHaveClass(/visible/, {
    timeout: 25000,
  });
  // the worker reports a loaded model
  await page.evaluate(() => _tarteelOnMsg({ data: { type: "ready" } }));
  await expect(page.locator("#tasmeeProPanel")).toBeVisible();
  await expect(page.locator("#tarteelSheet")).not.toHaveClass(/visible/);
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const host = document.getElementById("tpv2PageHost");
          return {
            hasWords: !!window._tpv2 && _tpv2.words.length > 0,
            page: window._tpv2 ? _tpv2.page : null,
            currentPage: window.currentPage,
            panel: document.getElementById("tasmeeProPanel").style.display,
            lines: host ? host.children.length : -1,
            note: host ? host.textContent.slice(0, 40) : "",
          };
        }),
      { timeout: 15000 },
    )
    .toMatchObject({
      hasWords: true,
      page: 287,
      currentPage: 287,
      panel: "flex",
    });
});

test("closing the sheet before the model is ready keeps the plain mushaf", async ({
  page,
}) => {
  await openTasmeeLink(page);
  await expect(page.locator("#tarteelSheet")).toHaveClass(/visible/, {
    timeout: 25000,
  });
  await page.evaluate(() => closeTarteelSheet());
  await page.evaluate(() => _tarteelOnMsg({ data: { type: "ready" } }));
  await expect(page.locator("#tasmeeProPanel")).toBeHidden();
});

test("the plain mushaf address does not open the sheet", async ({ page }) => {
  await page.goto(`${BASE_URL}/pages/quran.html?page=287`, {
    waitUntil: "load",
  });
  await page.waitForFunction(
    () => typeof dbReady !== "undefined" && dbReady,
    null,
    { timeout: 20000 },
  );
  await page.waitForTimeout(500);
  await expect(page.locator("#tarteelSheet")).not.toHaveClass(/visible/);
});

test("home opens on 3 per row, and the list hides الأربعون القدسية", async ({
  page,
}) => {
  await page.addInitScript(() => {
    try {
      // a list view saved by the earlier layout no longer carries over
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem("homeGridCompact", "0");
        sessionStorage.setItem("seeded", "1");
      }
    } catch {
      /* storage blocked */
    }
  });
  await page.goto(`${BASE_URL}/index.html`, { waitUntil: "load" });
  await expect(page.locator("body")).toHaveClass(/home-compact/);
  const qudsi = page.locator(".feature-card", {
    has: page.locator('[data-i18n="card_qudsi"]'),
  });
  await expect(qudsi).toBeVisible();
  await page.evaluate(() => toggleHomeView());
  await expect(page.locator("body")).not.toHaveClass(/home-compact/);
  await expect(qudsi).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem("homeGridView"))).toBe(
    "list",
  );
  await page.reload({ waitUntil: "load" });
  await expect(page.locator("body")).not.toHaveClass(/home-compact/);
});

test("settings changes or clears the saved mushaf without opening it", async ({
  page,
}) => {
  await page.goto(`${BASE_URL}/index.html`, { waitUntil: "load" });
  const desc = page.locator("#quranPrefDesc");
  const modal = page.locator("#quranChoiceModal");
  await page.evaluate(() => openQuranChoiceFromSettings());
  await expect(modal).toHaveClass(/active/);
  await page.locator("#rememberQuranChoice").check();
  await page.locator('#quranChoiceModal .qc-option[data-qc="text"]').click();
  await expect(modal).not.toHaveClass(/active/);
  await expect(page).toHaveURL(/index\.html/);
  expect(
    await page.evaluate(() => localStorage.getItem("preferredQuranVersion")),
  ).toBe("text");
  await expect(desc).toHaveText("المصحف النصي");
  await page.evaluate(() => openQuranChoiceFromSettings());
  await expect(page.locator("#rememberQuranChoice")).toBeChecked();
  await page.locator("#rememberQuranChoice").uncheck();
  expect(
    await page.evaluate(() => localStorage.getItem("preferredQuranVersion")),
  ).toBeNull();
  await expect(desc).toHaveText("يسألك عند كل فتح");
});


test("the homepage picker art and both build labels use the current shell version", async ({ page }) => {
  const worker = fs.readFileSync(path.join(__dirname, "../sw.js"), "utf8");
  const version = worker.match(/const CACHE_NAME = "zad-muslim-(v\d+)";/)?.[1];
  expect(version).toBeTruthy();
  await page.goto(`${BASE_URL}/index.html`, { waitUntil: "load" });
  await expect(page.locator("#settingsSheet #langSwitcher + .settings-build-version [data-app-build]")).toHaveText(version);
  const art = await page.locator("#quranChoiceModal .qc-option img").evaluateAll((images) =>
    images.map((img) => img.getAttribute("src")),
  );
  expect(art).toEqual([
    "mushaf-picker-madina.png",
    "img/reader/versions-text.webp",
  ]);
  await page.evaluate(() => openQuranChoiceFromSettings());
  for (const icon of await page.locator("#quranChoiceModal .qc-option img").all()) {
    await expect(icon).toBeVisible();
    await expect.poll(() => icon.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  }
  await page.goto(`${BASE_URL}/pages/about.html`, { waitUntil: "load" });
  await expect(page.locator(".app-version [data-app-build]")).toHaveText(version);
});
