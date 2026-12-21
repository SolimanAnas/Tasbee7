const { test, expect } = require('@playwright/test');

test.use({ serviceWorkers: 'block', hasTouch: true });

async function openRadio(page, width, height) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(() => {
    localStorage.setItem('themeMode', 'light');
    localStorage.setItem('zad_lang', 'ar');
  });
  await page.route(url => url.origin !== 'http://localhost:8080', route => route.abort());
  await page.goto('http://localhost:8080/pages/radio.html');
  await expect(page.locator('#nowCategory')).toHaveText('القاهرة');
  await page.evaluate(() => document.fonts.ready);
}

for (const [width, height] of [[320, 568], [390, 844], [430, 932]]) {
  test(`radio fits ${width}×${height} with a separate city and one title`, async ({ page }) => {
    await openRadio(page, width, height);
    await expect(page.locator('#nowStation')).toHaveText('إذاعة القرآن الكريم');
    await expect(page.locator('.sel-card')).not.toContainText('القاهرة');
    await expect(page.locator('.sel-card')).toBeInViewport({ ratio: 0.99 });
    await expect(page.locator('.waveform')).toHaveCount(2);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await page.locator('.sel-card').click();
    await expect(page.locator('#stationSheet')).toHaveClass(/active/);
  });
}

test('radio signal follows playback and respects the motion preference', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openRadio(page, 390, 844);
  const bar = page.locator('.waveform .bar').first();
  await expect(bar).toHaveCSS('animation-name', 'none');
  // Isolate the UI from network streams and browser autoplay policy.
  await page.evaluate(() => document.querySelector('audio').dispatchEvent(new Event('playing')));
  await expect(bar).toHaveCSS('animation-name', 'radioWave');
  await page.locator('#mandalaWrap').click();
  await expect(bar).toHaveCSS('animation-play-state', 'paused');
  await page.locator('#favBtn').click();
  await expect(page.locator('#favBtn')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#sleepBtn').click();
  await expect(page.locator('#sleepSheet')).toHaveClass(/active/);
});
