const { test, expect } = require("@playwright/test");
for (const [lang, theme, width, height] of [
  ["ar", "dark", 412, 915],
  ["en", "light", 320, 568],
  ["ml", "plain-dark", 360, 740],
  ["fa", "sepia", 844, 390],
]) {
  test(`Compact prayer timetable ${lang}/${theme}`, async ({ page }) => {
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
    await page.locator("#prayerWidget").click();
    const modal = page.locator("#prayerModal");
    const list = modal.locator("#prayerModalList");
    await expect(modal).toHaveClass(/active/);
    await expect(list.locator(".prayer-row")).toHaveCount(6);
    await expect(modal.locator(".pt-day.selected")).toHaveAttribute(
      "data-off",
      "0",
    );
    await expect(modal.locator("#ptTodayBtn")).toBeHidden();
    await expect(modal.locator("#ptCloseBtn")).toBeFocused();
    const sizes = await modal.locator("#prayerModalContent").evaluate((el) => ({
      width: el.scrollWidth - el.clientWidth,
      top: el.getBoundingClientRect().top,
      bottom: el.getBoundingClientRect().bottom,
      viewport: window.innerHeight,
    }));
    expect(sizes.width).toBeLessThanOrEqual(1);
    expect(sizes.top).toBeGreaterThanOrEqual(0);
    expect(sizes.bottom).toBeLessThanOrEqual(sizes.viewport + 1);
    await modal.locator('.pt-day[data-off="1"]').click();
    await expect(modal.locator("#ptTodayBtn")).toBeVisible();
    await expect(modal.locator(".pt-day.selected")).toHaveAttribute(
      "data-off",
      "1",
    );
    const before = await modal.locator(".pt-greg-line").textContent();
    await modal.locator("#ptSettingsBtn").click();
    await expect(modal).not.toHaveClass(/active/);
    await expect(page.locator("#settingsPrayerPanel")).toBeVisible();
    await expect(page.locator("#prayerOffsets")).toHaveAttribute("open", "");
    await expect(page.locator("[data-glass-for^='offset-']")).toHaveCount(6);
    await page.locator('[data-glass-for="offset-dhuhr"]').click();
    await page.locator(".zad-glass-picker input").fill("+7");
    await page.locator(".zad-glass-picker .zad-glass-option").click();
    await expect(page.locator("#offset-dhuhr")).toHaveValue("7");
    await expect
      .poll(() => page.evaluate(() => !!history.state?.zadGlassPicker))
      .toBe(false);
    await page.locator("#settingsPrayerBack").click();
    await expect(modal).toHaveClass(/active/);
    await expect(modal.locator(".pt-greg-line")).toHaveText(before);
    await expect(modal.locator("#ptSettingsBtn")).toBeFocused();
    await expect(modal.locator(".pt-day.selected")).toHaveAttribute(
      "data-off",
      "1",
    );
    await modal.locator("#ptTodayBtn").click();
    await expect(modal.locator(".pt-day.selected")).toHaveAttribute(
      "data-off",
      "0",
    );
    await modal.locator(".pt-loc-btn").click();
    await expect(page.locator("#locationModal")).toHaveClass(/active/);
    await expect(modal).not.toHaveClass(/active/);
  });
}

test.describe("Umm al-Qura Ramadan", () => {
  test.use({ timezoneId: "Asia/Riyadh" });
  test("applies the calendar interval in the timetable and explains old offsets", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 412, height: 915 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route("**/*", (route) =>
      ["localhost", "127.0.0.1"].includes(
        new URL(route.request().url()).hostname,
      )
        ? route.continue()
        : route.abort(),
    );
    await page.clock.setFixedTime(new Date("2027-02-08T12:00:00+03:00"));
    await page.addInitScript(() => {
      Object.assign(localStorage, {
        zad_lang: "en",
        themeMode: "dark",
        locationAsked: "1",
        prayer_lat: "21.4225",
        prayer_lng: "39.8262",
        current_location_name: "Makkah",
        calcMethod: "UAE",
      });
    });
    await page.goto("/index.html", { waitUntil: "domcontentloaded" });
    await page.locator("#prayerWidget").click();
    await page.locator("#ptSettingsBtn").click();
    await expect(page.locator("#ramadanIshaNote")).toBeHidden();
    await page.locator('[data-glass-for="calcMethod"]').click();
    await page
      .locator(".zad-glass-picker .zad-glass-option")
      .filter({ hasText: "Umm Al-Qura" })
      .click();
    await expect(page.locator("#calcMethod")).toHaveValue("UmmAlQura");
    await expect(page.locator("#ramadanIshaNote")).toContainText("120 min");
    await expect(page.locator("#ramadanIshaNote")).toBeVisible();
    await page.locator("#settingsPrayerBack").click();
    const prayers = page.locator("#prayerModalList .pr-time");
    await expect(prayers.nth(4)).toHaveText("6:15 PM");
    await expect(prayers.nth(5)).toHaveText("8:15 PM");
  });
});
