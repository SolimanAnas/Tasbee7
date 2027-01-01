// The meaning of each dhikr in the reader's language (js/azkar-translations.js, assets/azkar-tr).
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");

const read = (file) =>
  JSON.parse(
    fs.readFileSync(path.resolve(__dirname, "..", "assets", file), "utf8"),
  );
const LANGS = ["tr", "ckb", "ur", "hi", "bn", "id", "fr", "es", "ml", "fa"];
const azkar = read("azkar.json");

async function open(page, lang, type = "morning") {
  await page.addInitScript((l) => {
    if (!localStorage.getItem("zad_lang")) localStorage.setItem("zad_lang", l);
  }, lang);
  await page.goto(`/pages/azkar.html?type=${type}`, { waitUntil: "load" });
}
const meaning = (page) => page.locator("#englishText");
// Line breaks are <br> on the page, which textContent leaves out: compare without white space.
const squash = (text) => text.replace(/\s+/g, "");
const expectMeaning = (page, text) =>
  expect
    .poll(async () => squash(await meaning(page).textContent()))
    .toBe(squash(text));
// Jumps to an entry by its id and waits for the card to be redrawn.
async function show(page, id) {
  await page.evaluate((wanted) => {
    currentIndex = azkarData.findIndex((z) => z.id === wanted);
    loadZikr();
  }, id);
}

test.describe("adhkar meanings", () => {
  test.use({ serviceWorkers: "block" });

  for (const lang of LANGS) {
    test(`${lang}: the meaning is in the reader's language, in its own direction`, async ({
      page,
    }) => {
      const file = read(`azkar-tr/${lang}.json`);
      await open(page, lang);
      await expect(meaning(page)).toHaveAttribute("lang", lang);
      await expect(meaning(page)).toHaveAttribute("dir", file.dir);
      await show(page, 6);
      await expectMeaning(page, file.entries["morning:6"].text);
      await expect(page.locator("#zikrSrc .zs-more")).toHaveText(
        file.narrated["رواه البخاري"],
      );
      await expect(page.locator("#translationSource")).toHaveText(
        file.sources[file.entries["morning:6"].from],
      );
    });
  }

  test("an entry without a published translation says so, with the English on request", async ({
    page,
  }) => {
    await open(page, "ur");
    await expect(meaning(page)).toHaveAttribute("lang", "ur");
    await show(page, 28);
    await page.locator("#translationBtn").click();
    await expect(page.locator("#translationEmpty")).toContainText("اردو ترجمہ");
    await expect(meaning(page)).toBeHidden();
    await expect(page.locator("#translationLanguage")).toBeHidden();
    await page.locator("#translationEnglish").click();
    await expect(meaning(page)).toBeVisible();
    await expect(meaning(page)).toHaveAttribute("lang", "en");
    await expect(meaning(page)).toHaveAttribute("dir", "ltr");
    await expectMeaning(page, azkar.morning.find((z) => z.id === 28).english);
    await expect(page.locator("#translationLanguage")).toHaveText("English");
    await expect(page.locator("#translationEnglish")).toBeHidden();
    // the next dhikr has its translation again
    await show(page, 1);
    await expect(meaning(page)).toHaveAttribute("lang", "ur");
    await expect(page.locator("#translationEmpty")).toBeHidden();
    await expect(page.locator("#translationEnglish")).toBeHidden();
  });

  test("an unverified Turkish translation is left out, with the English on request", async ({
    page,
  }) => {
    await open(page, "tr");
    await expect(meaning(page)).toHaveAttribute("lang", "tr");
    await show(page, 26);
    await page.locator("#translationBtn").click();
    await expect(page.locator("#translationEmpty")).toBeVisible();
    await expect(meaning(page)).toBeHidden();
    await expect(page.locator("#translationSource")).toBeHidden();
    await page.locator("#translationEnglish").click();
    await expect(meaning(page)).toHaveAttribute("lang", "en");
    await expectMeaning(page, azkar.morning.find((z) => z.id === 26).english);
  });

  test("a text that renders a close wording says so", async ({ page }) => {
    const file = read("azkar-tr/tr.json");
    await open(page, "tr");
    await expect(meaning(page)).toHaveAttribute("lang", "tr");
    await show(page, 23);
    await expect(meaning(page)).toContainText(file.near);
  });

  test("the Arabic interface keeps the English meaning and the Arabic source", async ({
    page,
  }) => {
    await open(page, "ar");
    await expect(meaning(page)).toHaveAttribute("lang", "en");
    await expect(meaning(page)).toContainText("There is no deity except Him");
    await expect(page.locator("#zikrSrc .zs-more")).toHaveText(
      "رواه الحاكم والنسائي",
    );
  });

  test("changing the language changes the meaning in place", async ({
    page,
  }) => {
    await open(page, "tr");
    await expect(meaning(page)).toHaveAttribute("lang", "tr");
    await page.evaluate(() => I18n.setLang("fr"));
    await expect(meaning(page)).toHaveAttribute("lang", "fr");
    await page.evaluate(() => I18n.setLang("en"));
    await expect(meaning(page)).toHaveAttribute("lang", "en");
    await expect(meaning(page)).toContainText("There is no deity except Him");
  });

  test("when the file cannot be loaded, the page says so and offers the English", async ({
    page,
  }) => {
    await page.route("**/azkar-tr/*.json", (route) => route.abort());
    await open(page, "hi");
    await expect(page.locator("#arabicText")).toContainText("آية الكرسي");
    await page.locator("#translationBtn").click();
    await expect(page.locator("#translationEmpty")).toContainText("लोड नहीं");
    await page.locator("#translationEnglish").click();
    await expect(meaning(page)).toHaveAttribute("lang", "en");
    await expect(meaning(page)).toContainText("There is no deity except Him");
  });

  for (const type of ["night", "ruqia", "salah", "sleeping"]) {
    test(`the ${type} list is translated too`, async ({ page }) => {
      const file = read("azkar-tr/id.json");
      await open(page, "id", type);
      await expect(meaning(page)).toHaveAttribute("lang", "id");
      const first = await page.evaluate(() => azkarData[0].id);
      await expectMeaning(page, file.entries[`${type}:${first}`].text);
    });
  }

  test("the image card gets the reader's language", async ({ page }) => {
    const file = read("azkar-tr/ur.json");
    await open(page, "ur");
    await expect(meaning(page)).toHaveAttribute("lang", "ur");
    const card = await page.evaluate(() => {
      let sent = null;
      ShareCard.open = (entry) => (sent = entry);
      shareZikrCard();
      return sent;
    });
    expect(card.translation).toBe(file.entries["morning:1"].text);
    expect(card.source).toBe(file.narrated["رواه الحاكم والنسائي"]);
  });
});

test("the reader's language works offline without opening the page first", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  await page.addInitScript(() => localStorage.setItem("zad_lang", "bn"));
  await page.goto("/index.html", { waitUntil: "load" });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(
      () =>
        page.evaluate(
          async () => !!(await caches.match("./assets/azkar-tr/bn.json")),
        ),
      { timeout: 60000 },
    )
    .toBe(true);
  await context.setOffline(true);
  await page.goto("/pages/azkar.html?type=morning", { waitUntil: "load" });
  await expect(meaning(page)).toHaveAttribute("lang", "bn");
});
