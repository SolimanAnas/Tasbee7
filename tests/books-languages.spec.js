// pages/books.html in the app's other languages: the publisher's translated editions
// (data/books/risala/<lang>.json), the Arabic book where there is none, the switch to the
// Arabic originals, and saved books of any language.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");

const BASE_URL = "http://localhost:8080";
const ROOT = path.join(__dirname, "..");
const readJson = (file) =>
  JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8"));
const LIB = readJson("data/books/risala.json");
const LANGS = [
  "en",
  "tr",
  "ckb",
  "ur",
  "hi",
  "bn",
  "id",
  "fr",
  "es",
  "ml",
  "fa",
];
const EDITIONS = Object.fromEntries(
  LANGS.map((l) => [l, readJson(`data/books/risala/${l}.json`).books]),
);
const PDF = "%PDF-1.4\n% edition\n%%EOF\n";

test.use({ serviceWorkers: "block", acceptDownloads: true });

async function open(page, lang) {
  await page.addInitScript((l) => {
    if (!localStorage.getItem("zad_lang")) localStorage.setItem("zad_lang", l);
  }, lang);
  await page.route(
    (url) => !url.href.startsWith(BASE_URL),
    (route) => route.abort(),
  );
  await page.route(
    /risala\.prh\.gov\.sa\/storage\/contents\/.+\.pdf$/,
    (route) =>
      route.fulfill({
        headers: {
          "Content-Type": "application/pdf",
          "Access-Control-Allow-Origin": "*",
        },
        body: PDF,
      }),
  );
  await page.goto(`${BASE_URL}/pages/books.html`, { waitUntil: "load" });
  await expect(page.locator(".bk-list > .tile")).toHaveCount(LIB.books.length);
}
const savedKeys = (page) =>
  page.evaluate(async () =>
    (await (await caches.open("quran-offline-books-v1")).keys()).map(
      (r) => r.url,
    ),
  );

test("every edition is complete, belongs to a listed book and comes from the publisher", () => {
  const seen = new Set(LIB.books.map((b) => b.pdf));
  for (const lang of LANGS) {
    for (const [id, e] of Object.entries(EDITIONS[lang])) {
      expect(
        LIB.books.some((b) => b.id === id),
        `${lang} ${id}`,
      ).toBe(true);
      expect(
        e.id > 0 && e.title && e.author && e.pages > 0 && e.size > 0,
        `${lang} ${id}`,
      ).toBeTruthy();
      expect(e).not.toHaveProperty("mirror");
      if (e.source) {
        expect(["risala-1", "risala-70"]).toContain(id);
        expect(e.source).toBe(`https://islamhouse.com/ar/books/${e.id}/`);
        expect(e.pdf).toMatch(
          /^https:\/\/d1\.islamhouse\.com\/data\/.+\.pdf$/i,
        );
        expect(e.cover).toBe(`images/books/islamhouse/${e.id}.webp`);
        expect(fs.existsSync(path.join(ROOT, e.cover))).toBe(true);
        expect(e.sha256).toMatch(/^[a-f0-9]{64}$/);
      } else {
        expect(e.pdf).toMatch(
          /^https:\/\/risala\.prh\.gov\.sa\/storage\/contents\/.+\.pdf$/i,
        );
        expect(e.cover).toMatch(
          /^https:\/\/risala\.prh\.gov\.sa\/storage\/contents\/[^?#]+\.(?:png|jpe?g|webp)$/i,
        );
      }
      expect(seen.has(e.pdf), `${e.pdf} is listed twice`).toBe(false);
      seen.add(e.pdf);
    }
  }
  for (const c of LIB.cats)
    expect(Object.keys(c.names).sort()).toEqual([...LANGS].sort());
});

for (const lang of LANGS.filter((l) =>
  fs.existsSync(path.join(ROOT, "js", "i18n", `${l}.js`)),
)) {
  test(`${lang}: its own editions, and the Arabic book where there is none`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, lang);
    const own = EDITIONS[lang];
    await expect(page.locator(".tile .bk-lang")).toHaveCount(
      LIB.books.length - Object.keys(own).length,
    );
    await expect(page.locator(".bk-cat").first()).toContainText(
      LIB.cats[0].names[lang],
    );
    for (const b of LIB.books) {
      const e = own[b.id];
      const title = page.locator(`#risala-${e ? e.id : b.id.slice(7)} .title`);
      await expect(title).toHaveText((e || b).title);
      await expect(title).toHaveAttribute("lang", e ? lang : "ar");
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);

    // the Arabic originals are one tap away, and the choice is kept
    await page.locator('[data-books-lang="ar"]').click();
    await expect(page.locator(".tile .bk-lang")).toHaveCount(0);
    await expect(page.locator("#risala-251 .title")).toHaveText(
      "ما لا يسع المسلم جهله",
    );
    await page.reload({ waitUntil: "load" });
    await expect(page.locator('[data-books-lang="ar"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.locator("#risala-251 .title")).toBeAttached();
  });
}

test("an edition: details, search by its own or the Arabic title, and reading it", async ({
  page,
}) => {
  await open(page, "en");
  const e = EDITIONS.en["risala-251"];
  await page.locator(`#risala-${e.id} [data-act="info"]`).click();
  const detail = page.getByRole("dialog");
  await expect(detail.locator("#bookTitle")).toHaveText(e.title);
  await expect(detail.locator(".bk-original")).toHaveText(
    "ما لا يسع المسلم جهله",
  );
  await expect(detail.locator(".bk-author")).toHaveText(e.author);
  await expect(detail.locator(".bk-desc")).toHaveText(e.desc);
  await expect(detail.locator(".bk-desc")).toHaveAttribute("dir", "ltr");
  await detail.locator("form button").click();
  for (const q of [e.title.toUpperCase(), "لا يسع المسلم"]) {
    await page.fill("#bkSearch", q);
    await expect(page.locator(".bk-list > .tile")).toHaveCount(1);
    await expect(page.locator(`#risala-${e.id}`)).toBeVisible();
  }
  await page.evaluate(() => {
    window.__opened = [];
    window.open = (u) => window.__opened.push(String(u));
  });
  await page.locator(`#risala-${e.id} [data-act="read"]`).click();
  expect(await page.evaluate(() => window.__opened)).toEqual([e.pdf]);
});

test("a saved edition stays in Saved after the language changes, and can be deleted there", async ({
  page,
}) => {
  await open(page, "fr");
  const e = EDITIONS.fr["risala-106"];
  await page.locator(`#risala-${e.id} [data-act="save"]`).click();
  await expect.poll(() => savedKeys(page)).toEqual([e.pdf]);
  await page.evaluate(() => localStorage.setItem("zad_lang", "ar"));
  await page.reload({ waitUntil: "load" });
  await expect(page.locator('#bkChips [data-cat="saved"] .n')).toHaveText("1");
  await expect(page.locator(`#risala-${e.id}`)).toHaveCount(0);
  await expect(page.locator("#risala-106")).toBeVisible();
  await page.click('#bkChips [data-cat="saved"]');
  const tile = page.locator(`#risala-${e.id}`);
  await expect(tile.locator(".title")).toHaveText(e.title);
  await expect(tile.locator(".bk-lang")).toHaveText("Français");
  await tile.locator('[data-act="info"]').click();
  await page.getByRole("dialog").locator('[data-act="del"]').click();
  await page.locator(".app-dlg-ok").click();
  await expect.poll(() => savedKeys(page)).toEqual([]);
  await expect(page.locator(".bk-list > .tile")).toHaveCount(0);
});

test("without the language file the Arabic library still opens", async ({
  page,
}) => {
  await page.route("**/data/books/risala/tr.json", (route) => route.abort());
  await open(page, "tr");
  await expect(page.locator("#risala-251 .title")).toHaveText(
    "ما لا يسع المسلم جهله",
  );
  await expect(page.locator("#bkLangs")).toBeHidden();
});

test("a cover that cannot load is replaced by the Arabic book's", async ({
  page,
}) => {
  await page.route(
    /risala\.prh\.gov\.sa\/storage\/contents\/.+\.(?:png|jpe?g|webp)$/i,
    (route) => route.abort(),
  );
  await open(page, "es");
  const img = page.locator(`#risala-${EDITIONS.es["risala-251"].id} img`);
  await img.scrollIntoViewIfNeeded();
  await expect(img).toHaveAttribute("src", "../images/books/risala-251.webp");
});

test("online cover links to the publisher and preserves the artwork", async ({
  page,
}) => {
  const e = EDITIONS.en["risala-251"];
  await open(page, "en");
  await page.route(e.cover, (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="14"><rect width="10" height="14" fill="green"/></svg>',
    }),
  );
  await page.reload({ waitUntil: "load" });
  const img = page.locator(`#risala-${e.id} img`);
  await img.scrollIntoViewIfNeeded();
  await expect(img).toHaveAttribute("src", e.cover);
  await expect
    .poll(() => img.evaluate((el) => el.complete && el.naturalWidth > 0))
    .toBe(true);
});

test("IslamHouse editions show their real cover and source while Arabic is retained", async ({
  page,
}) => {
  await open(page, "en");
  const e = EDITIONS.en["risala-1"];
  const tile = page.locator(`#risala-${e.id}`);
  await tile.scrollIntoViewIfNeeded();
  await expect(tile.locator("img")).toHaveAttribute("src", "../" + e.cover);
  await expect
    .poll(() =>
      tile
        .locator("img")
        .evaluate((img) => img.complete && img.naturalWidth > 0),
    )
    .toBe(true);
  await tile.locator('[data-act="info"]').click();
  const detail = page.getByRole("dialog");
  await expect(detail.locator('a[href="' + e.source + '"]')).toHaveText(
    "IslamHouse",
  );
  await detail.locator("form button").click();
  await expect(page.locator("#bkSrc a")).toHaveCount(2);
  await expect(page.locator("#bkSrc")).toHaveText(
    "Source: رسالة الحرمين · IslamHouse",
  );
  await page.route(e.pdf, (route) =>
    route.fulfill({
      contentType: "application/pdf",
      body: PDF,
      headers: { "Access-Control-Allow-Origin": "*" },
    }),
  );
  await tile.locator('[data-act="save"]').click();
  await expect.poll(() => savedKeys(page)).toContain(e.pdf);
  await page.locator('[data-books-lang="ar"]').click();
  await expect(page.locator("#risala-1 .title")).toBeAttached();
  expect(await savedKeys(page)).toContain(e.pdf);
});
