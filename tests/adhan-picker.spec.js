const { test, expect } = require("@playwright/test");

for (const [lang, theme, width, height] of [
  ["ar", "dark", 390, 844],
  ["en", "light", 320, 568],
  ["fr", "sepia", 844, 390],
  ["ml", "oled", 360, 740],
]) {
  test(`Adhan picker: ${lang}, ${theme}, ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(
      ({ lang, theme }) => {
        localStorage.setItem("zad_lang", lang);
        localStorage.setItem("themeMode", theme);
        if (!localStorage.getItem("notificationSettings"))
          localStorage.setItem(
            "notificationSettings",
            JSON.stringify({
              _version: 2,
              enabled: true,
              adhan: true,
              adhanVoices: { all: "a149" },
            }),
          );
        window.Notification = { permission: "granted" };
      },
      { lang, theme },
    );
    await page.goto("/pages/notifications.html");
    const trigger = page.locator("#adhan-all-picker");
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".adhan-picker-choice")).toHaveCount(11);
    await expect(dialog.locator('[data-value="a149"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(dialog.locator('[data-value="a121"] small')).not.toBeEmpty();
    await expect(dialog.locator('[data-value="a129"] small')).not.toBeEmpty();
    await expect(
      dialog.locator('[data-value="a123"] .adhan-picker-duration'),
    ).toHaveText("3:22");
    expect(
      await dialog.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          el.getBoundingClientRect().right <= innerWidth &&
          el.getBoundingClientRect().bottom <= innerHeight,
      ),
    ).toBe(true);
    // Preview alone never writes a voice setting, even if playback fails.
    await dialog
      .locator('[data-value="a121"]')
      .locator("..")
      .locator("button.adhan-picker-listen")
      .click();
    await expect(page.locator("#adhan-all")).toHaveValue("a149");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect
      .poll(() => page.evaluate(() => !!history.state?.zadAdhanPicker))
      .toBe(false);
    await trigger.click();
    await expect(dialog).toBeVisible();
    await page.goBack();
    await expect(dialog).toBeHidden();
    await page.goForward();
    await expect
      .poll(() => page.evaluate(() => !!history.state?.zadAdhanPicker))
      .toBe(false);
    await expect(dialog).toBeHidden();
    await trigger.click();
    await dialog.locator('[data-value="a129"]').click();
    await expect(dialog).toBeHidden();
    await expect(page.locator("#adhan-all")).toHaveValue("a129");
    await page.reload();
    await expect(page.locator("#adhan-all")).toHaveValue("a129");
    await page.locator("#prayerVoices summary").click();
    await page.locator("#adhan-fajr-picker").click();
    await expect(dialog.locator('[data-value=""]')).toBeVisible();
    await expect(dialog.locator('[data-value="a133"]')).toBeVisible();
    await dialog.locator(".adhan-picker-close").click();
    await page.locator("#adhan-asr-picker").click();
    await expect(dialog.locator('[data-value="a133"]')).toHaveCount(0);
    await dialog.locator(".adhan-picker-close").click();
  });
}
