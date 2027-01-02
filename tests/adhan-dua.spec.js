const { test, expect } = require("@playwright/test");
async function chooseAdhan(page, prayer, value) {
  await page.locator("#adhan-" + prayer + "-picker").click();
  await page.locator(`.adhan-picker-choice[data-value="${value}"]`).click();
}

test.use({ serviceWorkers: "block", viewport: { width: 360, height: 760 } });

for (const [voice, seconds] of [
  ["mishary", 17],
  ["shaarawi", 68],
]) {
  test(
    "Preview and play Dua only after a completed Adhan, " + voice,
    async ({ page }) => {
      await page.addInitScript(() => {
        localStorage.setItem("zad_lang", "en");
        window.Notification = { permission: "granted" };
      });
      await page.goto("/pages/notifications.html");
      const choice = page.locator("#duaVoice");
      const preview = page.locator("#duaPreview");
      await expect(choice).toHaveValue("off");
      await expect(preview).toBeHidden();
      await choice.selectOption(voice);
      await expect(preview).toBeVisible();
      await expect
        .poll(() => preview.evaluate((a) => Math.floor(a.duration)))
        .toBe(seconds);
      await page.reload();
      await expect(choice).toHaveValue(voice);
      await page.evaluate(() => NotificationSystem.playAdhan("asr"));
      await expect(page.locator("#adhanBar")).toBeVisible();
      await page.evaluate(() => {
        const a = NotificationSystem._adhanAudio;
        a.currentTime = a.duration - 0.3;
      });
      await expect(page.locator("#adhanBar")).toContainText("Dua Al-Wasilah");
      await expect
        .poll(() =>
          page.evaluate(() => {
            const a = NotificationSystem._adhanAudio;
            return a && !a.paused && Math.floor(a.duration);
          }),
        )
        .toBe(seconds);
      await page.locator("#adhanBar .ab-main").click();
      await expect(page.locator("#adhanBar")).toHaveCount(0);
      await page.evaluate(async () => {
        await NotificationSystem.playAdhan("asr");
        const cancelled = NotificationSystem._adhanAudio;
        NotificationSystem.stopAdhan();
        cancelled.dispatchEvent(new Event("ended"));
      });
      await expect(page.locator("#adhanBar")).toHaveCount(0);
      await choice.selectOption("off");
      await expect(preview).toBeHidden();
      await page.evaluate(async () => {
        await NotificationSystem.playAdhan("asr");
        NotificationSystem._adhanAudio.dispatchEvent(new Event("ended"));
      });
      await expect(page.locator("#adhanBar")).toHaveCount(0);
    },
  );
}

test("Featured Adhans preview, persist and respect prayer-specific choices", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("zad_lang", "ar");
    window.Notification = { permission: "granted" };
  });
  await page.goto("/pages/notifications.html");
  const all = page.locator("#adhan-all");
  await expect(all).toHaveValue("original");
  await expect(all.locator("option")).toHaveCount(11);
  await expect(all.locator('option[value="a121"]')).toContainText(
    "علي بن أحمد ملا",
  );
  await expect(all.locator('option[value="a123"]')).toContainText("3:22");
  await chooseAdhan(page, "all", "a121");
  await page.locator("#defaultAdhan .btn-secondary").click();
  await expect
    .poll(() =>
      page
        .locator("#adhanPreview")
        .evaluate((a) => !a.paused && Math.floor(a.duration)),
    )
    .toBe(204);
  await page.locator("#prayerVoices summary").click();
  await expect(page.locator("#prayerChoices select")).toHaveCount(5);
  await expect(page.locator('#prayerChoices option[value="a133"]')).toHaveCount(
    1,
  );
  await chooseAdhan(page, "fajr", "a133");
  await chooseAdhan(page, "asr", "original");
  await page.selectOption("#duaVoice", "mishary");
  await page.reload();
  await expect(all).toHaveValue("a121");
  await expect(page.locator("#adhan-fajr")).toHaveValue("a133");
  expect(
    await page.evaluate(() =>
      ["asr", "fajr", "isha"].map((k) => NotificationSystem.adhanSource(k)),
    ),
  ).toEqual([
    "../assets/azan.mp3",
    "../assets/adhan/a133.mp3",
    "../assets/adhan/a121.mp3",
  ]);
  await page.evaluate(async () => {
    await NotificationSystem.playAdhan("fajr");
    const audio = NotificationSystem._adhanAudio;
    audio.currentTime = audio.duration - 0.3;
  });
  await expect
    .poll(() => page.evaluate(() => NotificationSystem._adhanAudio?.src))
    .toContain("dua_mishary.mp3");
});
