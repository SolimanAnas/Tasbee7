// Home: the «تسميع» card opens the image mushaf straight into tasmee
// (pages/quran.html?tasmee=1): the speech model sheet opens, and the tasmee
// panel follows once the model is ready.
const { test, expect } = require("@playwright/test");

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

test("the تسميع card closes «القرآن والتلاوة» and links to tasmee", async ({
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
  const card = page.locator(".feature-card", {
    has: page.locator('[data-i18n="card_tasmee_live"]'),
  });
  await expect(card.locator(".fc-text")).toHaveText("تسميع القرآن");
  await expect(card.locator(".fw-sub")).toHaveText("اختبر حفظك وراجع تلاوتك");
  await expect(card).toHaveClass(/feature-wide/);
  const fit = await card.evaluate((el) => {
    // compare with the grid's inner width: the grid has side padding
    const c = el.getBoundingClientRect();
    const grid = el.parentElement;
    const cs = getComputedStyle(grid);
    const inner =
      grid.clientWidth -
      parseFloat(cs.paddingLeft) -
      parseFloat(cs.paddingRight);
    return { width: c.width / inner, height: c.height };
  });
  expect(fit.width).toBeGreaterThan(0.98);
  expect(fit.height).toBeLessThan(56);
  await expect(card).toHaveAttribute(
    "onclick",
    "go('pages/quran.html?tasmee=1')",
  );
  const loaded = await card
    .locator("img.home-ic")
    .evaluate((img) => img.complete && img.naturalWidth > 0);
  expect(loaded).toBe(true);
  await expect(card.locator(".new-dot")).toBeVisible();
  await expect(page.locator(".new-badge")).toHaveCount(0);
});

test("the gold dot on تسميع stays hidden once it has been opened", async ({
  page,
}) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("seen_new_tasmee_live", "1");
    } catch {
      /* storage blocked */
    }
  });
  await page.goto(`${BASE_URL}/index.html`, { waitUntil: "load" });
  await expect(page.locator('.new-dot[data-new="tasmee_live"]')).toBeHidden();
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
