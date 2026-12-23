const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

// Keep this coverage in sync with the actual app routes, including old direct
// links. Transfer is a browser-only page but still uses the shared CSS.
const routes = ['index.html', ...fs.readdirSync(path.join(__dirname, '../pages'))
  .filter(name => name.endsWith('.html')).map(name => 'pages/' + name)];
const strip = page => page.evaluate(() => getComputedStyle(document.documentElement, '::after').height);
const native = (page, value) => page.evaluate(v => {
  if (v === null) document.documentElement.style.removeProperty('--safe-area-inset-top');
  else document.documentElement.style.setProperty('--safe-area-inset-top', v + 'px');
}, value);
const setEnv = (cdp, top) => cdp.send('Emulation.setSafeAreaInsetsOverride', {
  insets: { top, left: 0, right: 0, bottom: 0 },
});

test.describe('all app routes share the safe area', () => {
  test.use({ viewport: { width: 412, height: 860 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  for (const route of routes) {
    test(route, async ({ page }) => {
      await page.route(url => url.origin !== 'http://localhost:8080', r => r.abort());
      const cdp = await page.context().newCDPSession(page);
      await setEnv(cdp, 0);
      await page.goto('/' + route, { waitUntil: 'domcontentloaded' });
      expect(await page.locator('meta[name=viewport]').last().getAttribute('content')).toContain('viewport-fit=cover');
      await expect.poll(() => strip(page)).toBe('0px');
      // Delayed native injection after the document already painted.
      await native(page, 48);
      await expect.poll(() => strip(page)).toBe('48px');
      // A stale native zero must not suppress a valid WebView inset.
      await setEnv(cdp, 32);
      await native(page, 0);
      await expect.poll(() => strip(page)).toBe('32px');
      // When Android has already padded the WebView, both values are zero:
      // never leave a fabricated blank bar in a regular browser/native page.
      await setEnv(cdp, 0);
      await expect.poll(() => strip(page)).toBe('0px');
    });
  }
});

test('native refresh and continuous-player iframe survive navigation and resume', async ({ page }) => {
  await page.route(url => url.origin !== 'http://localhost:8080', r => r.abort());
  await page.addInitScript(() => {
    window.insetRequests = 0;
    window.CapacitorSystemBarsAndroidInterface = { onDOMReady() { window.insetRequests++; } };
  });
  const cdp = await page.context().newCDPSession(page);
  await setEnv(cdp, 0);
  await page.goto('/pages/radio.html', { waitUntil: 'domcontentloaded' });
  await expect.poll(() => page.evaluate(() => window.insetRequests)).toBeGreaterThan(0);
  await native(page, 32);
  await expect.poll(() => page.locator('.header').evaluate(e => e.getBoundingClientRect().top)).toBeGreaterThanOrEqual(32);
  await page.evaluate(() => {
    const f = document.createElement('iframe');
    f.id = 'zadFrame'; f.src = 'quran-text.html';
    f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0';
    document.body.append(f);
  });
  let frame = page.frameLocator('#zadFrame');
  await expect.poll(() => frame.locator('html').evaluate(e => getComputedStyle(e, '::after').height)).toBe('32px');
  await expect.poll(() => frame.locator('#appHeader button').first().evaluate(e => e.getBoundingClientRect().top)).toBeGreaterThanOrEqual(32);
  await native(page, 48);
  await expect.poll(() => frame.locator('html').evaluate(e => getComputedStyle(e, '::after').height)).toBe('48px');
  await page.locator('#zadFrame').evaluate(f => { f.src = 'audio-new.html'; });
  await expect(frame.locator('#homeBtn')).toBeAttached();
  await expect.poll(() => frame.locator('html').evaluate(e => getComputedStyle(e, '::after').height)).toBe('48px');
  await native(page, 0);
  await expect.poll(() => frame.locator('html').evaluate(e => getComputedStyle(e, '::after').height)).toBe('0px');
  await page.evaluate(() => { window.insetRequests = 0; document.dispatchEvent(new Event('resume')); });
  await expect.poll(() => page.evaluate(() => window.insetRequests)).toBeGreaterThan(0);
  await page.goto('/pages/quran.html', { waitUntil: 'domcontentloaded' });
  await native(page, 48);
  await expect.poll(() => page.locator('#appHeader button').first().evaluate(e => e.getBoundingClientRect().top)).toBeGreaterThanOrEqual(48);
});

test('short landscape first-run language picker stays inside the safe area', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.route(url => url.origin !== 'http://localhost:8080', r => r.abort());
  await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
  await native(page, 48);
  const sheet = page.locator('.i18n-ls-sheet');
  await expect(sheet).toBeVisible();
  await expect.poll(() => sheet.evaluate(e => e.getBoundingClientRect().top)).toBeGreaterThanOrEqual(47.9);
  await expect.poll(() => sheet.evaluate(e => e.scrollHeight > e.clientHeight)).toBe(true);
});
