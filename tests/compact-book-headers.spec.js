const { test, expect } = require('@playwright/test');

test.use({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });

const pages = ['hisn', 'duaa', 'nawawi', 'qudsi', 'nahw', 'tajweed'];
for (const name of pages) {
  test(`${name}: compact book header keeps reading controls clear of the fade`, async ({ page }) => {
    await page.route(url => url.origin !== 'http://localhost:8080', route => route.abort());
    await page.goto(`/pages/${name}.html`, { waitUntil: 'domcontentloaded' });
    const hero = page.locator('.compact-book-hero');
    await expect(hero).toBeVisible();
    await expect(hero.locator('.hero-author')).not.toBeEmpty();
    await page.evaluate(() => document.fonts.ready);
    const result = await hero.evaluate(async el => {
      const box = el.getBoundingClientRect();
      const title = el.querySelector('h1').getBoundingClientRect();
      const author = el.querySelector('.hero-author').getBoundingClientRect();
      const buttons = [...el.querySelectorAll('button')].filter(node => node.offsetHeight);
      const art = new Image();
      art.src = '../images/book-hero-compact.webp';
      await art.decode();
      return {
        width: box.width, height: box.height, viewportWidth: innerWidth,
        gap: author.top - title.bottom,
        mask: getComputedStyle(el).maskImage,
        spacing: box.bottom - Math.max(author.bottom, ...buttons.map(node => node.getBoundingClientRect().bottom)),
        shortControls: buttons.some(node => node.offsetHeight < 44),
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        artRatio: art.naturalWidth / art.naturalHeight,
      };
    });
    expect(result.width).toBeCloseTo(result.viewportWidth, 0);
    expect(result.height).toBeLessThan(350);
    expect(result.gap).toBeGreaterThanOrEqual(6);
    expect(result.mask).toContain('linear-gradient');
    expect(result.spacing).toBeGreaterThanOrEqual(31);
    expect(result.shortControls).toBe(false);
    expect(result.overflow).toBe(false);
    expect(result.artRatio).toBe(1.5);
  });
}
