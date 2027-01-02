const { test, expect } = require("@playwright/test");

const trigger = (page, id) => page.locator(`[data-glass-for="${id}"]`);
const dialog = (page) => page.locator(".zad-glass-picker");
async function choose(page, id, value) {
  await trigger(page, id).click();
  await expect(dialog(page)).toBeVisible();
  const index = await page
    .locator("#" + id)
    .evaluate(
      (select, value) =>
        [...select.options].findIndex((option) => option.value === value),
      value,
    );
  expect(index).toBeGreaterThanOrEqual(0);
  await dialog(page).locator(`[data-index="${index}"]`).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page.locator("#" + id)).toHaveValue(value);
  await expect
    .poll(() => page.evaluate(() => !!history.state?.zadGlassPicker))
    .toBe(false);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/*", (route) =>
    ["localhost", "127.0.0.1"].includes(new URL(route.request().url()).hostname)
      ? route.continue()
      : route.abort(),
  );
  await page.addInitScript(() => {
    Object.assign(localStorage, {
      zad_lang: "en",
      locationAsked: "1",
      prayer_lat: "25.2",
      prayer_lng: "55.27",
      current_location_name: "Dubai",
      themeMode: "dark",
    });
    if (!localStorage.getItem("notificationSettings"))
      localStorage.setItem(
        "notificationSettings",
        JSON.stringify({
          _version: 2,
          enabled: true,
          adhan: true,
          preReminders: true,
        }),
      );
    window.Notification = { permission: "granted" };
  });
});

test("Home: all eight controls, search, Back and Forward, persisted offset", async ({
  page,
}) => {
  await page.goto("/index.html", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => openSettingsSheet());
  await page.locator("#settingsPrayerRow").click();
  await page.locator("#prayerOffsets summary").click();
  await expect(page.locator("[data-glass-for^='offset-']")).toHaveCount(6);
  for (const id of [
    "calcMethod",
    "asrMadhab",
    "offset-fajr",
    "offset-sunrise",
    "offset-dhuhr",
    "offset-asr",
    "offset-maghrib",
    "offset-isha",
  ]) {
    await expect(trigger(page, id)).toBeVisible();
    await trigger(page, id).click();
    await expect(dialog(page)).toBeVisible();
    await expect(dialog(page).locator("[aria-pressed=true]")).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect
      .poll(() => page.evaluate(() => !!history.state?.zadGlassPicker))
      .toBe(false);
  }
  await trigger(page, "offset-dhuhr").click();
  await dialog(page).locator("input").fill("+7");
  await expect(dialog(page).locator(".zad-glass-option")).toHaveCount(1);
  await dialog(page).locator(".zad-glass-option").click();
  await expect(page.locator("#offset-dhuhr")).toHaveValue("7");
  await expect(trigger(page, "offset-dhuhr")).toBeFocused();
  await expect
    .poll(() => page.evaluate(() => !!history.state?.zadGlassPicker))
    .toBe(false);
  await trigger(page, "offset-dhuhr").click();
  await page.goBack();
  await expect(dialog(page)).toBeHidden();
  await expect(trigger(page, "offset-dhuhr")).toBeVisible();
  await page.goForward();
  await expect
    .poll(() => page.evaluate(() => !!history.state?.zadGlassPicker))
    .toBe(false);
  await expect(trigger(page, "offset-dhuhr")).toBeVisible();
});

for (const [lang, theme, width, height] of [
  ["ar", "dark", 390, 844],
  ["en", "light", 320, 568],
  ["fr", "sepia", 844, 390],
  ["ml", "plain-dark", 360, 740],
]) {
  test(`Notifications: seven controls and theme ${lang}/${theme}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(
      ({ lang, theme }) => {
        localStorage.zad_lang = lang;
        localStorage.themeMode = theme;
      },
      { lang, theme },
    );
    await page.goto("/pages/notifications.html", {
      waitUntil: "domcontentloaded",
    });
    await page.locator(".post-panel summary").click();
    await expect(page.locator("[data-glass-for^='post-']")).toHaveCount(5);
    for (const id of [
      "post-fajr",
      "post-dhuhr",
      "post-asr",
      "post-maghrib",
      "post-isha",
      "preReminderMinutes",
      "duaVoice",
    ]) {
      await expect(trigger(page, id)).toBeVisible();
      await trigger(page, id).click();
      await expect(dialog(page)).toBeVisible();
      await expect(dialog(page).locator("[aria-pressed=true]")).toHaveCount(1);
      expect(
        await dialog(page).evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth &&
            el.getBoundingClientRect().bottom <= innerHeight,
        ),
      ).toBe(true);
      await dialog(page).locator(".zad-glass-close").click();
      await expect
        .poll(() => page.evaluate(() => !!history.state?.zadGlassPicker))
        .toBe(false);
    }
    await choose(page, "post-dhuhr", "13");
    await choose(page, "preReminderMinutes", "17");
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("#post-dhuhr")).toHaveValue("13");
    await expect(page.locator("#preReminderMinutes")).toHaveValue("17");
    await expect(page.locator("#adhan-all-picker")).toBeVisible();
  });
}
test("Text Quran: all eight native selects upgraded, settings and play controls", async ({
  page,
}) => {
  await page.goto("/pages/quran-text.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("[data-glass-for]")).toHaveCount(8);
  await page.evaluate(() => toggleAudioBar());
  await choose(page, "speedSelect", "1.25");
  await choose(page, "repeatSelect", "ayah:2");
  await page.evaluate(() => openSettingsModal());
  await trigger(page, "fontFamilySelect").click();
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeHidden();
});
test("Qibla: preserves settings sheet on Back", async ({ page }) => {
  await page.goto("/pages/qibla.html", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => openSettingsSheet());
  await trigger(page, "unit-select").click();
  await expect(dialog(page)).toBeVisible();
  await page.goBack();
  await expect(dialog(page)).toBeHidden();
  await expect(trigger(page, "unit-select")).toBeVisible();
  await choose(page, "unit-select", "mi");
});
test("Thabat: actual Surah choices searchable", async ({ page }) => {
  await page.goto("/pages/thabat.html", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => openForm(null, "quran"));
  await trigger(page, "fSurah").click();
  await expect(dialog(page).locator(".zad-glass-option")).toHaveCount(114);
  await dialog(page).locator("input").fill("zzzzzz");
  await expect(dialog(page).locator(".zad-glass-empty")).toBeVisible();
  await dialog(page).locator("input").fill("");
  await dialog(page).locator("[data-index='1']").click();
  await expect(page.locator("#fSurah")).toHaveValue("2");
});
test("Image Mushaf: custom reciter remains untouched and speed uses glass", async ({
  page,
}) => {
  await page.goto("/pages/quran.html", { waitUntil: "domcontentloaded" });
  await expect(trigger(page, "playbackSpeed")).toHaveCount(1);
  await expect(trigger(page, "expandedReciterSelect")).toHaveCount(0);
});
test("Video Maker: only sticker timing upgraded", async ({ page }) => {
  await page.goto("/pages/video-maker.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("[data-glass-for]")).toHaveCount(2);
  await expect(trigger(page, "vmStWith")).toHaveCount(1);
  await expect(trigger(page, "vmStUntil")).toHaveCount(1);
  // Unopened shared sheets must already contain named controls.
  await expect(dialog(page).locator(".zad-glass-close")).toHaveAttribute(
    "aria-label",
    /\S/,
  );
  await expect(dialog(page).locator(".zad-glass-search")).toHaveAttribute(
    "aria-label",
    /\S/,
  );
});
