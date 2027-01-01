// Recitation openings are presentation metadata, not replacement Quran text.
const { test, expect } = require('@playwright/test');
const morning = require('../assets/azkar.json').morning;
const night = require('../assets/azkar.json').night;
const ruqia = require('../assets/azkar.json').ruqia;
const salah = require('../assets/salah.json');
const sleeping = require('../assets/sleeping-zikr.json');

test.use({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

for (const [type, set, indices] of [
  ['morning', morning, [0, 1, 2, 3, 10]],
  ['night', night, [0, 2, 3, 4, 11]],
  ['salah', salah, [8, 9, 10, 11]],
  ['sleeping', sleeping, [0, 1]],
  ['ruqia', ruqia, [0, 9]]
]) {
  test(type + ': render exact text and only explicit recitation openings', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('zad_lang', 'ar');
      localStorage.setItem('zikrFontSize', '36');
      localStorage.setItem('zikrAutoFit', '0');
    });
    await page.route(url => !url.href.startsWith('http://localhost:8080'), route => route.abort());
    await page.goto('/pages/azkar.html?type=' + type);
    await expect(page.locator('#arabicText')).not.toBeEmpty();
    for (const index of indices) {
      // The first entry is already rendered. Scheduling it again can detach the
      // measured opening while the test reads its computed font size.
      if (index !== 0) await page.evaluate(i => { currentIndex = i; loadZikr(); }, index);
      const entry = set[index];
      await expect.poll(() => page.locator('#arabicText').textContent()).toBe(entry.arabic);
      const openings = page.locator('#arabicText .recitation-opening');
      await expect(openings).toHaveCount(entry.recitationOpenings?.length || 0);
      for (let n = 0; n < (entry.recitationOpenings?.length || 0); n++) {
        await expect(openings.nth(n)).toHaveText(entry.recitationOpenings[n]);
      }
      if (entry.recitationOpenings?.length) {
        const sizes = await openings.first().evaluate(el => ({
          opening: parseFloat(getComputedStyle(el).fontSize),
          body: parseFloat(getComputedStyle(el.parentElement).fontSize)
        }));
        expect(sizes.opening).toBeLessThan(sizes.body);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
}
