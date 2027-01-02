const { test, expect } = require("@playwright/test");
async function chooseAdhan(page, prayer, value) {
  await page.locator("#adhan-" + prayer + "-picker").click();
  await page.locator(`.adhan-picker-choice[data-value="${value}"]`).click();
}

const path = require("node:path");
const recording = path.resolve(__dirname, "../assets/adhan/qetami.mp3");
test.use({ serviceWorkers: "block", viewport: { width: 360, height: 740 } });

test("Phone Adhan imports stay local, survive reload, and reset on deletion", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("zad_lang", "en");
    window.Notification = { permission: "granted" };
  });
  await page.goto("/pages/notifications.html");
  const file = page.locator("#adhanFile");
  const all = page.locator("#adhan-all");
  await expect(page.locator("#pickAdhan")).toBeEnabled();
  await expect(all.locator("option[value=qetami]")).toContainText(
    "Nasser Al-Qatami",
  );
  await file.setInputFiles({
    name: "invalid.mp3",
    mimeType: "audio/mpeg",
    buffer: Buffer.from("invalid"),
  });
  await expect(page.locator("#importStatus")).toContainText("Could not save");
  await file.setInputFiles(recording);
  const name = page.locator("#importedList input");
  await expect(name).toHaveValue("qetami");
  await name.fill("My Adhan");
  await page.locator("#importedList .btn-primary").click();
  await expect(all.locator('option[value^="local_"]')).toContainText(
    "My Adhan",
  );
  const local = await all
    .locator('option[value^="local_"]')
    .getAttribute("value");
  await chooseAdhan(page, "all", local);
  await page.locator("#prayerVoices summary").click();
  await chooseAdhan(page, "asr", local);
  await page.reload();
  await expect(all).toHaveValue(local);
  await expect(name).toHaveValue("My Adhan");
  await page.locator("#defaultAdhan .btn-secondary").click();
  await expect
    .poll(() =>
      page
        .locator("#adhanPreview")
        .evaluate((a) => !a.paused && Math.floor(a.duration)),
    )
    .toBe(133);
  await page.evaluate(() => NotificationSystem.playAdhan("asr"));
  expect(await page.evaluate(() => NotificationSystem._adhanAudio.src)).toMatch(
    /^blob:/,
  );
  await page.evaluate(() => NotificationSystem.stopAdhan());
  await page.locator("#importedList .btn-secondary").click();
  await page.locator(".app-dlg").getByRole("button").last().click();
  await expect(name).toHaveCount(0);
  await expect(all).toHaveValue("original");
  await expect(page.locator("#adhan-asr")).toHaveValue("");
  await page.reload();
  await expect(all.locator('option[value^="local_"]')).toHaveCount(0);
  await file.setInputFiles(recording);
  await expect(name).toHaveValue("qetami");
  await page.goto("/index.html");
  await page.evaluate(() => {
    void resetData();
  });
  await Promise.all([
    page.waitForEvent("load"),
    page.locator(".app-dlg-ok").click(),
  ]);
  await page.goto("/pages/notifications.html");
  await expect(page.locator("#pickAdhan")).toBeEnabled();
  await expect(name).toHaveCount(0);
});
