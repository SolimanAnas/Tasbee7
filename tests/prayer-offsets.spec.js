const { test, expect } = require("@playwright/test");

test.use({
  serviceWorkers: "block",
  viewport: { width: 360, height: 760 },
  timezoneId: "Asia/Dubai",
});

for (const lang of ["ar", "en"]) {
  test(
    "Prayer preview, reminders and schedule persist in " + lang,
    async ({ page }) => {
      await page.addInitScript((lang) => {
        Object.assign(localStorage, {
          zad_lang: lang,
          locationAsked: "1",
          prayer_lat: "25.2",
          prayer_lng: "55.27",
          current_location_name: "Dubai",
        });
        window.Notification = { permission: "granted" };
      }, lang);
      await page.route("**/*", (route) =>
        ["localhost", "127.0.0.1"].includes(
          new URL(route.request().url()).hostname,
        )
          ? route.continue()
          : route.abort(),
      );
      async function openOffsets() {
        await page.goto("/index.html");
        await page.evaluate(() => openSettingsSheet());
        await page.locator("#settingsPrayerRow").click();
        await page.locator("#prayerOffsets summary").click();
        await expect(page.locator("#offsetRows select")).toHaveCount(6);
      }
      await openOffsets();
      const preview = page.locator('label[for="offset-dhuhr"] output');
      const original = await preview.textContent();
      await page.selectOption("#offset-dhuhr", "7");
      await expect(preview).not.toHaveText(original);
      await page.selectOption("#offset-sunrise", "-5");
      await page.goto("/pages/notifications.html");
      const minutes = page.locator("#preReminderMinutes");
      await expect(minutes).toHaveValue("10");
      await minutes.selectOption("23");
      await page.reload();
      await expect(minutes).toHaveValue("23");
      const result = await page.evaluate(() => {
        const ctx = NotificationSystem.scheduleContext();
        ctx.settings = { enabled: true, prayerTimes: true, preReminders: true };
        const schedule = buildNotificationSchedule(ctx, 3);
        const before = buildNotificationSchedule(
          { ...ctx, prayerAdjustments: {} },
          3,
        );
        const prayer = schedule.filter((e) => e.tag === "prayer-dhuhr").pop();
        const base = before.filter((e) => e.tag === "prayer-dhuhr").pop();
        const reminder = schedule.filter((e) => e.tag === "pre-dhuhr").pop();
        return [
          prayer.ts - base.ts,
          prayer.ts - reminder.ts,
          ctx.prayerAdjustments.sunrise,
        ];
      });
      expect(result).toEqual([7 * 60000, 23 * 60000, -5]);
      await openOffsets();
      await expect(page.locator("#offset-dhuhr")).toHaveValue("7");
      await page.locator("#resetOffsets").click();
      await expect(preview).toHaveText(original);
      await expect(page.locator("#offset-sunrise")).toHaveValue("0");
    },
  );
}

test("A foreground post-Adhan reminder fires once, without replaying the Adhan", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.assign(localStorage, {
      zad_lang: "en",
      locationAsked: "1",
      prayer_lat: "25.2",
      prayer_lng: "55.27",
      current_location_name: "Dubai",
    });
    window.Notification = { permission: "granted" };
  });
  await page.clock.setFixedTime(new Date("2026-04-02T10:00:00+04:00"));
  await page.goto("/pages/notifications.html");
  await page.locator(".post-panel summary").click();
  await expect(page.locator("#postDelays select")).toHaveCount(5);
  await page.selectOption("#post-dhuhr", "15");
  const due = await page.evaluate(() => {
    const n = NotificationSystem;
    n.settings.adhan = false;
    n.settings.preReminders = false;
    n.state.triggers = {};
    n.state.subscribed = false;
    return n.buildSchedule(1).find((e) => e.tag === "post-dhuhr").ts;
  });
  await page.clock.setFixedTime(new Date(due));
  const tags = await page.evaluate(async () => {
    const tags = [];
    NotificationSystem.showNotification = (_, options) =>
      tags.push(options.tag);
    await NotificationSystem.checkAndNotify();
    await NotificationSystem.checkAndNotify();
    return tags;
  });
  expect(tags).toEqual(["post-dhuhr"]);
});
