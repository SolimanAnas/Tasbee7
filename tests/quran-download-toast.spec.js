const { test, expect } = require('@playwright/test');

test.use({ isMobile: true, hasTouch: true, serviceWorkers: 'block' });

for (const [width, height] of [[320, 568], [412, 891]]) {
  test(`download confirmation stays clear of the Mushaf at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => {
      localStorage.setItem('lastPage', '462');
      localStorage.setItem('quranV3Variant', 'mushaf-madina1441');
      localStorage.setItem('quranV3DlDone', '1');
      localStorage.setItem('zoom_hint_dismissed', '1');
    });
    await page.goto('/pages/quran.html');
    await expect.poll(() => page.locator('#pageImg').evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await page.evaluate(() => {
      document.getElementById('appHeader').classList.add('hidden-ui');
      showDlCompleteToast(['مصحف المدينة 1441']);
    });
    const toast = page.locator('#dlCompleteToast');
    await expect(toast).toHaveAttribute('role', 'status');
    await expect(toast).toHaveClass(/\bshow\b/);
    await expect(toast).toContainText('مصحف المدينة 1441');
    await expect(toast.locator('svg')).toHaveCount(1);
    await expect(toast.locator('button')).toHaveCount(0);
    const [notice, frame, pageNumber] = await Promise.all([
      toast.boundingBox(), page.locator('.page-frame .mushaf-container').first().boundingBox(),
      page.locator('#pageLabel').boundingBox(),
    ]);
    expect(notice.x).toBeGreaterThanOrEqual(0);
    expect(notice.x + notice.width).toBeLessThanOrEqual(width);
    expect(notice.y + notice.height).toBeLessThanOrEqual(frame.y);
    expect(notice.y + notice.height).toBeLessThan(pageNumber.y);
    await expect(toast).not.toHaveClass(/\bshow\b/, { timeout: 5500 });
    await expect(toast).toHaveText('');
  });
}
