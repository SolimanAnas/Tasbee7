// Hisn al-Muslim, the Forty Nawawi and the Forty Qudsi in the reader's language
// (js/hadith-book.js, assets/book-tr).
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");

const read = (file) =>
  JSON.parse(
    fs.readFileSync(path.resolve(__dirname, "..", "assets", file), "utf8"),
  );
const LANGS = ["tr", "ckb", "ur", "hi", "bn", "id", "fr", "es", "ml", "fa"];
const BOOKS = { hisn: 1, nawawi: 1, qudsi: 2 }; // book -> a text every language has
const squash = (text) => text.replace(/\s+/g, "");

async function open(page, book, n, lang) {
  await page.addInitScript((l) => {
    if (!localStorage.getItem("zad_lang")) localStorage.setItem("zad_lang", l);
  }, lang);
  await page.goto(`/pages/${book}.html#${n}`, { waitUntil: "load" });
  await page.locator("#tTrans").click();
}
const trans = (page) => page.locator("#rInner .trans");

test.describe("book translations", () => {
  test.use({ serviceWorkers: "block" });

  for (const lang of LANGS) {
    test(`${lang}: the three books are in the reader's language, and only its files are fetched`, async ({
      page,
    }) => {
      const fetched = [];
      page.on("request", (r) => {
        if (r.url().includes("/book-tr/")) fetched.push(r.url());
      });
      for (const [book, n] of Object.entries(BOOKS)) {
        const file = read(`book-tr/${book}/${lang}.json`);
        await open(page, book, n, lang);
        const first = trans(page).first();
        await expect(first).toBeVisible();
        await expect(first).toHaveAttribute("lang", lang);
        await expect(first).toHaveAttribute("dir", file.dir);
        expect(squash(await first.textContent())).toContain(
          squash(file.entries[n].text),
        );
        await expect(page.locator(".tr-credit")).toContainText(
          file.sources[file.entries[n].from[0]],
        );
        await page.locator("#tTrans").click(); // the choice is remembered: off again for the next book
      }
      expect(fetched.length).toBe(3);
      expect(fetched.every((url) => url.endsWith(`/${lang}.json`))).toBe(true);
    });
  }

  test("every supplication of a chapter has its own translation or note", async ({
    page,
  }) => {
    const file = read("book-tr/hisn/hi.json");
    const chapters = read("hisn-matn.json").hadiths;
    for (const wanted of [33, 245]) {
      const at = chapters.findIndex((h) =>
        h.blocks.some((b) => b.head && b.head.n === wanted),
      );
      const numbers = chapters[at].blocks
        .filter((b) => b.head)
        .map((b) => b.head.n);
      await page.goto("about:blank");
      await open(page, "hisn", at + 1, "hi");
      await expect(trans(page)).toHaveCount(numbers.length);
      const texts = await trans(page).allTextContents();
      numbers.forEach((n, i) => {
        if (file.entries[n])
          expect(squash(texts[i])).toContain(squash(file.entries[n].text));
        else expect(texts[i]).toContain("प्रकाशित हिन्दी अनुवाद नहीं है");
      });
      await page.locator("#tTrans").click();
    }
  });

  test("a text without a published translation says so, with the English on request", async ({
    page,
  }) => {
    await open(page, "qudsi", 7, "ur");
    await expect(trans(page)).toContainText("اردو ترجمہ نہیں ہے");
    await expect(trans(page)).toHaveAttribute("dir", "rtl");
    await expect(page.locator(".tr-en")).toBeHidden();
    await page.locator(".tr-show").click();
    await expect(page.locator(".tr-en")).toBeVisible();
    await expect(page.locator(".tr-en")).toHaveAttribute("lang", "en");
    await expect(page.locator(".tr-en")).toHaveAttribute("dir", "ltr");
    await expect(page.locator(".tr-show")).toHaveCount(0);
    await expect(page.locator(".tr-credit")).toHaveCount(0);
  });

  test("the transliteration stays, without the English words some of them hold", async ({
    page,
  }) => {
    await open(page, "hisn", 1, "fr");
    const first = trans(page).first();
    await expect(first.locator(".nar")).toContainText("Alhamdu lillah");
    // the last text of the chapter: «From Verse 3:190 till the end of the chapter»
    await expect(trans(page).last().locator(".nar")).toHaveCount(0);
  });

  test("a text that renders a close wording says so", async ({ page }) => {
    const file = read("book-tr/nawawi/es.json");
    await open(page, "nawawi", 35, "es");
    await expect(page.locator(".trans .near")).toHaveText(file.near);
  });

  for (const lang of ["ar", "en"]) {
    test(`${lang}: the English stays as it was and no file is fetched`, async ({
      page,
    }) => {
      let fetched = 0;
      page.on("request", (r) => {
        if (r.url().includes("/book-tr/")) fetched++;
      });
      const en = read("hadith/nawawi40-matn.json").hadiths[0].en;
      await open(page, "nawawi", 1, lang);
      await expect(trans(page)).toHaveAttribute("lang", "en");
      expect(squash(await trans(page).textContent())).toBe(
        squash(en.nar + en.text),
      );
      await expect(page.locator(".tr-credit, .tr-show")).toHaveCount(0);
      expect(fetched).toBe(0);
    });
  }

  test("changing the language changes the translation in place", async ({
    page,
  }) => {
    await open(page, "hisn", 1, "tr");
    await expect(trans(page).first()).toHaveAttribute("lang", "tr");
    await page.evaluate(() => I18n.setLang("bn"));
    await expect(trans(page).first()).toHaveAttribute("lang", "bn");
    await expect(trans(page).first()).toBeVisible();
    await page.evaluate(() => I18n.setLang("en"));
    await expect(trans(page).first()).toHaveAttribute("lang", "en");
  });

  test("when the file cannot be loaded, the page says so and offers the English", async ({
    page,
  }) => {
    await page.route("**/book-tr/**", (route) => route.abort());
    await open(page, "nawawi", 1, "fr");
    await expect(trans(page)).toContainText("n’a pas pu être chargée");
    await page.locator(".tr-show").click();
    await expect(page.locator(".tr-en")).toBeVisible();
  });

  test("the image card gets the reader's language, never English in its place", async ({
    page,
  }) => {
    const card = () =>
      page.evaluate(() => {
        let sent = null;
        const real = ShareCard.open;
        ShareCard.open = (entry) => (sent = entry);
        const one = document.querySelector("#rInner .dua-share");
        if (one) one.click();
        else shareImageOf(+location.hash.slice(1) - 1);
        ShareCard.open = real;
        return sent.translation;
      });
    await open(page, "hisn", 1, "ur");
    await expect(trans(page).first()).toHaveAttribute("lang", "ur");
    expect(await card()).toBe(read("book-tr/hisn/ur.json").entries[1].text);
    await page.goto("about:blank");
    await open(page, "qudsi", 7, "ur");
    await expect(trans(page)).toHaveAttribute("lang", "ur");
    expect(await card()).toBe("");
  });
});

test("Hisn al-Muslim is translated offline without opening it first", async ({
  page,
  context,
}) => {
  test.setTimeout(120000);
  await page.addInitScript(() => localStorage.setItem("zad_lang", "ml"));
  await page.goto("/index.html", { waitUntil: "load" });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(
      () =>
        page.evaluate(
          async () =>
            !!(await caches.match("./assets/book-tr/hisn/ml.json")) &&
            !!(await caches.match("./assets/hisn-matn.json")),
        ),
      { timeout: 60000 },
    )
    .toBe(true);
  expect(
    await page.evaluate(
      async () => !!(await caches.match("./assets/book-tr/hisn/tr.json")),
    ),
  ).toBe(false);
  await context.setOffline(true);
  await open(page, "hisn", 1, "ml");
  await expect(trans(page).first()).toHaveAttribute("lang", "ml");
});

test.describe("translation edge cases", () => {
  test.use({ serviceWorkers: "block" });
  test("Hisn chapter without English still shows an unavailable-translation note", async ({
    page,
  }) => {
    await page.route("**/book-tr/**", (route) => route.abort());
    await open(page, "hisn", 126, "fr");
    await expect(trans(page)).toContainText("n’a pas pu être chargée");
    await expect(page.locator(".tr-show")).toHaveCount(0);
  });

  test("an arriving translation does not reset an active dhikr counter", async ({
    page,
  }) => {
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    await page.route("**/book-tr/hisn/tr.json", async (route) => {
      await gate;
      await route.continue();
    });
    await page.addInitScript(() => localStorage.setItem("zad_lang", "tr"));
    const chapters = read("hisn-matn.json").hadiths;
    const chapter = chapters.find((h) =>
      h.blocks.some((b) => b.head && +b.head.repeat > 1),
    );
    await page.goto(`/pages/hisn.html#${chapter.n}`, {
      waitUntil: "domcontentloaded",
    });
    const counter = page.locator("#rInner .dua-count").first();
    await expect(counter).toBeVisible();
    const total = +(await counter.getAttribute("data-left"));
    await counter.click();
    await expect(counter).toHaveAttribute("data-left", String(total - 1));
    release();
    await page.locator("#tTrans").click();
    await expect(trans(page).first()).toHaveAttribute("lang", "tr");
    await expect(counter).toHaveAttribute("data-left", String(total - 1));
  });
});
