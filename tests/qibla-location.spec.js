const { test, expect } = require('@playwright/test');

// The page's own geolocation, under the test's control: '' never answers (Location switched
// off in Android's settings), a number is an error code, an object is a position.
async function open(page, answer, saved) {
  await page.addInitScript(({ answer, saved }) => {
    localStorage.setItem('zad_lang', 'en');
    if (saved) { localStorage.setItem('last_lat', '30.04'); localStorage.setItem('last_lng', '31.24'); }
    window.__answer = answer;
    window.__asked = 0;
    const reply = (ok, no, opts) => {
      window.__asked++;
      const a = window.__gpsOnly && !opts.enableHighAccuracy ? 3 : window.__answer;
      if (a && typeof a === 'object') setTimeout(() => ok({ coords: a }), 0);
      else if (a) setTimeout(() => no({ code: a }), 0);
    };
    navigator.geolocation.getCurrentPosition = reply;
    navigator.geolocation.watchPosition = () => 1;
    navigator.geolocation.clearWatch = () => {};
    Document.prototype.hasFocus = () => true;
  }, { answer, saved });
  await page.goto('/pages/qibla.html');
  // the texts load after the page does
  await page.waitForFunction(() => typeof t === 'function' && t('qibla_start_btn') === 'Start Finding');
  await page.locator('#start-btn').click();
}
const setup = page => page.locator('#setup-modal');

test.describe('Qibla without a live position', () => {
  test.use({ serviceWorkers: 'block', viewport: { width: 390, height: 800 } });

  test('says Location is off instead of waiting, then starts by itself once it is on', async ({ page }) => {
    await open(page, '', false);
    await expect(page.locator('#start-btn')).toHaveText('Locating...');
    await expect(page.locator('#loc-help')).toBeVisible({ timeout: 8000 });
    await expect(page.locator('#loc-help-text')).toContainText('Location is off');
    await expect(page.locator('#start-btn')).toHaveText('Start Finding');
    await page.evaluate(() => { window.__answer = { latitude: 24.47, longitude: 39.61 }; document.dispatchEvent(new Event('visibilitychange')); });
    await expect(setup(page)).not.toHaveClass(/active/);
    await expect(page.locator('#val-qibla')).toHaveText('176°');
  });

  test('keeps asking after a time-out, without another tap', async ({ page }) => {
    await open(page, 3, false);
    await expect(page.locator('#loc-help')).toBeVisible();
    await page.evaluate(() => { window.__answer = { latitude: 24.47, longitude: 39.61 }; });
    await expect(setup(page)).not.toHaveClass(/active/, { timeout: 6000 });
  });

  test('a refused permission says so and is not asked again', async ({ page }) => {
    await open(page, 1, false);
    await expect(page.locator('#loc-help-text')).toContainText('not allowed');
    await page.waitForTimeout(2500);
    expect(await page.evaluate(() => window.__asked)).toBe(2); // one round: network and GPS
  });

  test('a phone with GPS but no network location still starts', async ({ page }) => {
    await page.addInitScript(() => { window.__gpsOnly = true; });
    await open(page, { latitude: 24.47, longitude: 39.61 }, false);
    await expect(setup(page)).not.toHaveClass(/active/);
    await expect(page.locator('#val-qibla')).toHaveText('176°');
  });

  test('a city from the list gives the direction', async ({ page }) => {
    await open(page, 1, false);
    await expect(page.locator('#loc-cities option').first()).toBeAttached();
    await page.locator('#loc-city').fill('nowhere at all');
    await page.locator('#loc-city-form button').click();
    await expect(page.locator('.app-dlg')).toContainText('City not found');
    await page.locator('.app-dlg-ok').click();
    await page.locator('#loc-city').fill('cairo');
    await page.locator('#loc-city-form button').click();
    await expect(setup(page)).not.toHaveClass(/active/);
    await expect(page.locator('#val-qibla')).toHaveText('136°');
  });

  test('close to the Kaaba an approximate position comes with a warning', async ({ page }) => {
    await open(page, { latitude: 21.39, longitude: 39.86, accuracy: 2000 }, false);
    await expect(page.locator('.app-dlg')).toContainText('close to the Kaaba');
  });

  test('no warning there with a precise position', async ({ page }) => {
    await open(page, { latitude: 21.39, longitude: 39.86, accuracy: 15 }, false);
    await expect(setup(page)).not.toHaveClass(/active/);
    await page.waitForTimeout(500);
    await expect(page.locator('.app-dlg')).toHaveCount(0);
  });

  test('a saved place opens the compass after a few seconds', async ({ page }) => {
    await open(page, '', true);
    await expect(setup(page)).not.toHaveClass(/active/, { timeout: 8000 });
    await expect(page.locator('.app-dlg')).toContainText('last saved location');
    await expect(page.locator('#val-qibla')).toHaveText('136°');
  });

  test('the help fits a small screen in every language', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, 1, false);
    await expect(page.locator('#loc-help')).toBeVisible();
    for (const lang of ['ar', 'ckb', 'tr', 'ur', 'hi', 'bn', 'id', 'fr', 'es', 'ml', 'fa', 'en']) {
      await page.evaluate(l => I18n.setLang(l), lang);
      const box = await page.locator('#setup-modal .modal-box').evaluate(el => {
        const r = el.getBoundingClientRect(), b = document.querySelector('#loc-city-form button');
        b.scrollIntoView({ block: 'nearest' });
        const br = b.getBoundingClientRect();
        return { left: r.left, right: r.right, over: el.scrollWidth - el.clientWidth, btnBottom: br.bottom, btnTop: br.top };
      });
      expect(box.left, lang).toBeGreaterThanOrEqual(0);
      expect(box.right, lang).toBeLessThanOrEqual(320);
      expect(box.over, lang).toBeLessThanOrEqual(1);
      expect(box.btnTop, lang).toBeGreaterThanOrEqual(0);
      expect(box.btnBottom, lang).toBeLessThanOrEqual(568);
    }
  });
});
