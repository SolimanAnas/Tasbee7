const { test, expect } = require('@playwright/test');

test.use({ serviceWorkers: 'block', viewport: { width: 360, height: 760 } });

for (const [voice, seconds] of [['mishary', 17], ['shaarawi', 68]]) {
  test('Preview and play Dua only after a completed Adhan, ' + voice, async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('zad_lang', 'en');
      window.Notification = { permission: 'granted' };
    });
    await page.goto('/pages/notifications.html');
    const choice = page.locator('#duaVoice');
    const preview = page.locator('#duaPreview');
    await expect(choice).toHaveValue('off');
    await expect(preview).toBeHidden();
    await choice.selectOption(voice);
    await expect(preview).toBeVisible();
    await expect.poll(() => preview.evaluate(a => Math.floor(a.duration))).toBe(seconds);
    await page.reload();
    await expect(choice).toHaveValue(voice);
    await page.evaluate(() => NotificationSystem.playAdhan('asr'));
    await expect(page.locator('#adhanBar')).toBeVisible();
    await page.evaluate(() => {
      const a = NotificationSystem._adhanAudio;
      a.currentTime = a.duration - 0.3;
    });
    await expect(page.locator('#adhanBar')).toContainText('Dua Al-Wasilah');
    await expect.poll(() => page.evaluate(() => {
      const a = NotificationSystem._adhanAudio;
      return a && !a.paused && Math.floor(a.duration);
    })).toBe(seconds);
    await page.locator('#adhanBar .ab-main').click();
    await expect(page.locator('#adhanBar')).toHaveCount(0);
    await page.evaluate(async () => {
      await NotificationSystem.playAdhan('asr');
      const cancelled = NotificationSystem._adhanAudio;
      NotificationSystem.stopAdhan();
      cancelled.dispatchEvent(new Event('ended'));
    });
    await expect(page.locator('#adhanBar')).toHaveCount(0);
    await choice.selectOption('off');
    await expect(preview).toBeHidden();
    await page.evaluate(async () => {
      await NotificationSystem.playAdhan('asr');
      NotificationSystem._adhanAudio.dispatchEvent(new Event('ended'));
    });
    await expect(page.locator('#adhanBar')).toHaveCount(0);
  });
}
