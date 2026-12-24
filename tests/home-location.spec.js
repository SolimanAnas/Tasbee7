const { test, expect } = require('@playwright/test');

// '' never answers (Location switched off in Android's settings), a number is an error code.
async function open(page, answer) {
  await page.addInitScript((answer) => {
    localStorage.setItem('zad_lang', 'en');
    localStorage.setItem('locationAsked', '1');
    window.__answer = answer;
    window.__pending = [];
    navigator.geolocation.getCurrentPosition = (ok, no) => {
      const a = window.__answer;
      if (a && typeof a === 'object') setTimeout(() => ok({ coords: a }), 0);
      else if (a) setTimeout(() => no({ code: a }), 0);
      else window.__pending.push(ok);
    };
    Document.prototype.hasFocus = () => true;
  }, answer);
  await page.goto('/index.html');
  // the texts load after the page does
  await page.waitForFunction(() => typeof t === 'function' && t('location_gps') === 'Use my current location (GPS)');
  await page.evaluate(() => { openLocationModal(); startGPS(); });
}
const lat = page => page.evaluate(() => localStorage.getItem('prayer_lat'));
const MADINA = { latitude: 24.468, longitude: 39.611 };

test.describe('Home location window', () => {
  test.use({ serviceWorkers: 'block', viewport: { width: 390, height: 800 } });

  test('says Location is off, then finds the place once it is on', async ({ page }) => {
    await open(page, '');
    await expect(page.locator('#gpsBtn')).toHaveText('Locating...');
    await expect(page.locator('#gpsStatus')).toContainText('Location is off', { timeout: 8000 });
    await expect(page.locator('#gpsBtn')).toHaveText('Use my current location (GPS)');
    await expect(page.locator('.app-dlg')).toHaveCount(0);
    await page.evaluate((a) => { window.__answer = a; document.dispatchEvent(new Event('visibilitychange')); }, MADINA);
    await expect(page.locator('#locationModal')).not.toHaveClass(/active/);
    expect(await lat(page)).toBe('24.47');
  });

  test('keeps asking after a time-out', async ({ page }) => {
    await open(page, 3);
    await expect(page.locator('#gpsStatus')).toContainText('Location is off');
    await page.evaluate((a) => { window.__answer = a; }, MADINA);
    await expect(page.locator('#locationModal')).not.toHaveClass(/active/, { timeout: 6000 });
  });

  test('a refused permission says so', async ({ page }) => {
    await open(page, 1);
    await expect(page.locator('#gpsStatus')).toContainText('grant location permission');
    await expect(page.locator('#gpsBtn')).toHaveText('Use my current location (GPS)');
  });

  test('a late answer does not replace the city the user chose', async ({ page }) => {
    await open(page, '');
    await page.locator('#cityInput').fill('cairo');
    await page.evaluate(() => saveCity());
    const chosen = await lat(page);
    expect(chosen).toBeTruthy();
    await page.evaluate((a) => window.__pending.forEach(ok => ok({ coords: a })), MADINA);
    expect(await lat(page)).toBe(chosen);
    await expect(page.locator('#gpsBtn')).toHaveText('Use my current location (GPS)');
  });
});
