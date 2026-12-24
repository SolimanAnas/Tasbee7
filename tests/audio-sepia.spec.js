const { test, expect } = require('@playwright/test');

test.use({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });
for (const name of ['audio', 'audio-new']) {
  test(`${name}: sepia uses ivory glass, light keeps its artwork, dark uses Aurora Silk`, async ({ page }) => {
    await page.route(url => url.origin !== 'http://localhost:8080', route => route.abort());
    for (const theme of ['sepia', 'light', 'dark']) {
      await page.goto('/pages/about.html');
      await page.evaluate(theme => {
        localStorage.setItem('themeMode', theme);
        localStorage.setItem('audioUI', 'classic');
      }, theme);
      await page.goto(`/pages/${name}.html?classic=1`);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const palette = await page.evaluate(() => ({
        image: getComputedStyle(document.body).backgroundImage,
        accent: getComputedStyle(document.documentElement).getPropertyValue('--accent-main').trim().toLowerCase(),
        card: getComputedStyle(document.querySelector('.card')).backgroundColor,
        overflow: document.documentElement.scrollWidth - innerWidth,
      }));
      if (theme === 'sepia') {
        expect(palette.image).toContain('background-sepia.webp');
        expect(palette.image).toContain('linear-gradient');
        expect(palette.image).not.toContain('rgb(39, 82, 102)');
      } else if (theme === 'dark') {
        expect(palette.image).toContain('radial-gradient');
        expect(palette.image).toContain('rgb(39, 82, 102)');
        expect(palette.image).not.toContain('background-sepia.webp');
      } else {
        expect(palette.image).toContain('Background-light.webp');
        expect(palette.image).not.toContain('linear-gradient');
      }
      expect(palette.accent).toBe(theme === 'sepia' ? '#91691f' : '#10b981');
      if (theme === 'sepia') expect(palette.card).toMatch(/^rgba\(255, 250, 240, 0\.8[28]\)$/);
      expect(palette.overflow).toBeLessThanOrEqual(1);
    }
  });
}
