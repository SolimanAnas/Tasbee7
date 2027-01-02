const { test, expect } = require("@playwright/test");

for (const [lang, theme, width, height] of [
  ["ar", "dark", 412, 915],
  ["en", "light", 320, 568],
  ["ml", "plain-dark", 360, 740],
  ["fa", "sepia", 844, 390],
  ["bn", "dark", 390, 844],
]) {
  test(`Compact settings drill-in ${lang}/${theme}/${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route("**/*", (route) =>
      ["localhost", "127.0.0.1"].includes(
        new URL(route.request().url()).hostname,
      )
        ? route.continue()
        : route.abort(),
    );
    await page.addInitScript(
      ({ lang, theme }) => {
        Object.assign(localStorage, {
          zad_lang: lang,
          themeMode: theme,
          locationAsked: "1",
          prayer_lat: "25.2",
          prayer_lng: "55.27",
          current_location_name: "Dubai",
        });
      },
      { lang, theme },
    );
    await page.goto("/index.html", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => openSettingsSheet());
    const sheet = page.locator("#settingsSheet");
    const row = page.locator("#settingsPrayerRow");
    const panel = page.locator("#settingsPrayerPanel");
    await expect(page.locator("#settingsLanguageLabel")).toContainText(
      "Language",
    );
    await expect(page.locator("#settingsLanguageLabel")).toContainText("اللغة");
    await expect(
      page.locator("#settingsLanguage .active-lang img"),
    ).toBeVisible();
    await expect(panel).toBeHidden();
    await expect(page.locator('[data-glass-for="calcMethod"]')).toBeHidden();
    await expect(row).toHaveAttribute("aria-expanded", "false");
    await row.click();
    await expect(panel).toBeVisible();
    await expect(page.locator("#settingsMainPanel")).toBeHidden();
    await expect(page.locator("#settingsPrayerBack")).toBeFocused();
    await expect(row).toHaveAttribute("aria-expanded", "true");
    await page.locator("#prayerOffsets summary").click();
    await expect(page.locator("[data-glass-for^='offset-']")).toHaveCount(6);
    await expect(page.locator("#resetOffsets")).toBeDisabled();
    const overflow = await sheet.evaluate((el) => {
      const content = el.querySelector(".sheet-content");
      return content.scrollWidth - content.clientWidth;
    });
    expect(overflow).toBeLessThanOrEqual(1);
    await page.locator('[data-glass-for="offset-dhuhr"]').click();
    await page.locator(".zad-glass-picker input").fill("+7");
    await page.locator(".zad-glass-picker .zad-glass-option").click();
    await expect(page.locator("#offset-dhuhr")).toHaveValue("7");
    await expect(page.locator("#settingsOffsetCount")).toHaveText("1");
    await expect(page.locator("#resetOffsets")).toBeEnabled();
    await page.locator("#resetOffsets").click();
    await expect(page.locator("#settingsOffsetCount")).toBeHidden();
    await expect(page.locator("#resetOffsets")).toBeDisabled();
    await expect
      .poll(() => page.evaluate(() => !!history.state?.zadGlassPicker))
      .toBe(false);
    await page.goBack();
    await expect(panel).toBeHidden();
    await expect(sheet).toHaveClass(/active/);
    await expect(row).toBeFocused();
    await row.click();
    await page.locator("#settingsPrayerBack").click();
    await expect(panel).toBeHidden();
    await expect(row).toBeFocused();
    await row.click();
    await sheet.locator(".settings-close").click();
    await expect(sheet).not.toHaveClass(/active/);
    await page.evaluate(() => openSettingsSheet());
    await expect(panel).toBeHidden();
    await expect(page.locator("#settingsMainPanel")).toBeVisible();
  });
}
