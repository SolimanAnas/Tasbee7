const { test, expect } = require('@playwright/test');

// Edge-to-edge screens (the Android app on Android 15+) draw the page under the status bar
// and the notch. Pages with no header of their own must start below that area.
// Chromium can fake the inset, so this checks the layout without a phone.
const PAGES = ['salah', 'sleeping'];

async function topOfPage(page, inset) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: inset, left: 0, bottom: 0, right: 0 } });
  await page.goto(`/pages/${page.__name}.html`, { waitUntil: 'domcontentloaded' });
  // the page fades and rises in; read it once it has settled
  await page.waitForTimeout(1300);
  return page.evaluate(() => document.querySelector('.page').getBoundingClientRect().top);
}

for (const name of PAGES) {
  test.describe(`${name}.html safe area`, () => {
    test.use({ viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true });

    test('starts below a 48px notch', async ({ page }) => {
      page.__name = name;
      const top = await topOfPage(page, 48);
      expect(top).toBeGreaterThanOrEqual(48);
    });

    test('keeps its normal spacing when there is no notch', async ({ page }) => {
      page.__name = name;
      const top = await topOfPage(page, 0);
      expect(top).toBeLessThan(48);
    });
  });
}
