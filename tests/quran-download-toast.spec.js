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
    const { notice, visibleScanTop, pageNumberTop } = await page.evaluate(() => {
      const image = document.querySelector('#pageImg');
      const scan = image.getBoundingClientRect();
      const frame = document.querySelector('#pageFrame').getBoundingClientRect();
      const inset = Number(getComputedStyle(image).getPropertyValue('--mushaf-scan-inset'));
      return {
        notice: document.querySelector('#dlCompleteToast').getBoundingClientRect().toJSON(),
        // The scan's outer margins and anything outside the frame are clipped.
        visibleScanTop: Math.max(frame.top, scan.top + inset * scan.height),
        pageNumberTop: document.querySelector('#pageLabel').getBoundingClientRect().top,
      };
    });
    expect(notice.left).toBeGreaterThanOrEqual(0);
    expect(notice.right).toBeLessThanOrEqual(width);
    expect(notice.bottom).toBeLessThanOrEqual(visibleScanTop);
    expect(notice.bottom).toBeLessThan(pageNumberTop);
    await expect(toast).not.toHaveClass(/\bshow\b/, { timeout: 5500 });
    await expect(toast).toHaveText('');
  });
}
