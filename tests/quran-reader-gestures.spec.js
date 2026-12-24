const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 412, height: 891 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });

async function openReader(page, edition) {
  await page.addInitScript((id) => {
    localStorage.setItem('lastPage', '462');
    localStorage.setItem('quranV3Variant', id);
    localStorage.setItem('quranV3DlDone', '1');
    localStorage.setItem('zoom_hint_dismissed', '1');
  }, edition);
  await page.goto('/pages/quran.html');
  await expect.poll(() => page.locator('#pageImg').evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
}

async function pinch(client, outward, y = 230) {
  const points = d => [{ x: 206 - d, y, id: 1 }, { x: 206 + d, y, id: 2 }];
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(outward ? 28 : 65) });
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(outward ? 65 : 28) });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('scanned page follows the finger and advances only on release; mute persists', async ({ page }) => {
  await openReader(page, 'mushaf-colored');
  const client = await page.context().newCDPSession(page);
  const point = x => [{ x, y: 380, id: 1 }];
  await pinch(client, true);
  expect(await page.evaluate(() => visualViewport.scale)).toBe(1);
  await expect(page.locator('body')).not.toHaveClass(/mushaf-border-zoom/);

  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(116) });
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(294) });
  await expect.poll(() => page.locator('#pageFrame').evaluate(el => el.style.getPropertyValue('--mushaf-drag-x'))).toBe('178px');
  await expect(page.locator('#pageLabel')).toHaveText('462');
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('#pageLabel')).toHaveText('463');
  await expect(page.locator('.mushaf-swipe-preview')).toHaveCount(0);

  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(150) });
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(181) });
  await client.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await expect(page.locator('.mushaf-swipe-preview')).toHaveCount(0);
  await expect(page.locator('#pageLabel')).toHaveText('463');

  await page.evaluate(() => window.openSettingsModal());
  const sound = page.getByRole('switch', { name: 'صوت تقليب الصفحات' });
  await expect(sound).toHaveAttribute('aria-checked', 'true');
  await sound.click();
  await expect(sound).toHaveAttribute('aria-checked', 'false');
  await page.reload();
  await page.evaluate(() => window.openSettingsModal());
  await expect(sound).toHaveAttribute('aria-checked', 'false');
});

// The incoming page shown while turning must sit exactly where the real page will be. These
// scans are taller than the frame, and the preview used to start at the top instead of being
// centred, so it showed lower and the page jumped up when the turn finished.
for (const edition of ['mushaf-colored', 'mushaf-madina1441', 'mushaf-tajweed']) {
  test(edition + ': the page being turned to sits where the real page does', async ({ page }) => {
    await openReader(page, edition);
    const client = await page.context().newCDPSession(page);
    const point = x => [{ x, y: 380, id: 1 }];
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(116) });
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(250) });
    const preview = page.locator('.mushaf-swipe-preview img');
    await expect(preview).toHaveCount(1);
    await expect.poll(() => preview.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    const tops = await page.evaluate(() => ({
      real: document.getElementById('pageImg').getBoundingClientRect().top,
      next: document.querySelector('.mushaf-swipe-preview img').getBoundingClientRect().top
    }));
    expect(Math.abs(tops.next - tops.real)).toBeLessThan(1);
    await client.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  });
}

for (const edition of ['mushaf-borderd', 'mushaf-green']) {
  test(edition + ' has one border-removal zoom level', async ({ page }) => {
    await openReader(page, edition);
    const client = await page.context().newCDPSession(page);
    const image = page.locator('#pageImg');
    const normal = await image.boundingBox();
    await pinch(client, true);
    await expect(page.locator('body')).toHaveClass(/mushaf-border-zoom/);
    const zoomed = await image.boundingBox();
    expect(zoomed.width).toBeGreaterThan(normal.width);
    await pinch(client, true, 20);
    expect(await page.evaluate(() => visualViewport.scale)).toBe(1);
    await expect(page.locator('body')).toHaveClass(/mushaf-border-zoom/);
    await pinch(client, true);
    expect((await image.boundingBox()).width).toBeCloseTo(zoomed.width, 0);
    const overlay = await page.locator('#highlightOverlay').boundingBox();
    expect(overlay.width).toBeCloseTo(zoomed.width, 0);
    expect(overlay.y).toBeCloseTo(zoomed.y, 0);
    await pinch(client, false);
    await expect(page.locator('body')).not.toHaveClass(/mushaf-border-zoom/);
    expect((await image.boundingBox()).width).toBeCloseTo(normal.width, 0);
  });
}


for (const edition of ['mushaf-colored', 'mushaf-madina1441', 'mushaf-tajweed']) {
  test(edition + ' locks the enlarged page and viewport for both pinch directions', async ({ page }) => {
    await openReader(page, edition);
    const client = await page.context().newCDPSession(page);
    const image = page.locator('#pageImg');
    const initial = await image.boundingBox();
    for (const outward of [true, false]) {
      await pinch(client, outward);
      await pinch(client, outward, 20); // outside the page gesture handler
      await expect(page.locator('body')).not.toHaveClass(/mushaf-border-zoom/);
      expect(await page.evaluate(() => visualViewport.scale)).toBe(1);
      expect((await image.boundingBox()).width).toBeCloseTo(initial.width, 0);
      expect((await image.boundingBox()).height).toBeCloseTo(initial.height, 0);
      await expect(page.locator('#pageLabel')).toHaveText('462');
    }
    // No browser-wide zoom can bypass the edition's calibrated fit.
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /maximum-scale=1(?:\.0)?/);
  });
}
