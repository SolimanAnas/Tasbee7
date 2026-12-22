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

// The page can start below the notch yet still scroll beneath it. Verify the
// shared opaque strip itself and keep sticky headings / legacy player toasts usable.
const STATUS_BAR_PAGES = [
  'index.html',
  ...[
    'about', 'audio', 'books', 'howto', 'privacy', 'salah', 'sleeping',
    'audio-download', 'audio2', 'audio3', 'audio2 - Copy', 'quran-v2',
    'video-maker', 'video', 'thabat', 'hadith', 'hadith-viewer', 'nawawi', 'qudsi',
  ].map(name => `pages/${name}.html`),
];

test.describe('status-bar scrim', () => {
  test.use({ viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true });

  for (const path of STATUS_BAR_PAGES) {
    test(`${path} masks the reported inset without covering normal browser tabs`, async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      const setInset = top => cdp.send('Emulation.setSafeAreaInsetsOverride', {
        insets: { top, left: 0, bottom: 0, right: 0 },
      });
      await setInset(0);
      await page.goto('/' + path, { waitUntil: 'domcontentloaded' });
      await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement, '::after').height)).toBe('0px');
      for (const inset of [32, 48]) {
        await setInset(inset);
        await expect.poll(() => page.evaluate(() => {
          const strip = getComputedStyle(document.documentElement, '::after');
          return [strip.height, strip.position, strip.pointerEvents, strip.zIndex];
        })).toEqual([`${inset}px`, 'fixed', 'none', '900']);
        for (const theme of ['light', 'dark', 'sepia']) {
          await page.evaluate(value => document.documentElement.setAttribute('data-theme', value), theme);
          const color = await page.evaluate(() => getComputedStyle(document.documentElement, '::after').backgroundColor);
          expect(color).toMatch(/^rgb\(/); // opaque, not rgba/transparent
        }
        if (path === 'pages/hadith-viewer.html') {
          await expect.poll(() => page.locator('#scroll-progress').evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(inset);
        }
        if (path === 'pages/quran-v2.html') {
          await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
          await expect.poll(() => page.locator('.q-top-bar').evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(inset);
        }
        await page.evaluate(() => window.scrollTo({ top: 180, behavior: 'instant' }));
        if (['pages/about.html', 'pages/howto.html', 'pages/privacy.html'].includes(path)) {
          await expect.poll(() => page.locator('.top-bar').evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(inset);
        }
        if (['pages/audio-download.html', 'pages/audio2.html', 'pages/audio3.html', 'pages/audio2 - Copy.html'].includes(path)) {
          const toast = page.locator('.toast').first();
          await toast.evaluate(el => {
            el.classList.add('show');
            el.style.transition = 'none';
          });
          await expect.poll(() => toast.evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(inset);
        }
      }
    });
  }
});
