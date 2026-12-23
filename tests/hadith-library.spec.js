const { test, expect } = require('@playwright/test');

test.use({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });

test('Hadith library fits six books and opens the Bukhari reader', async ({ page }) => {
  await page.goto('/pages/hadith-viewer.html');
  const books = page.locator('.primary-books a');
  await expect(books).toHaveCount(6);
  await expect(books.last()).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#search-input')).toBeHidden();
  await books.first().click();
  await expect(page.locator('#book-title')).toContainText('صحيح البخاري');
  await expect(page.locator('.hadith-card').first()).toBeVisible();
  await page.locator('#readingModeBtn').click();
  await expect(page.locator('body')).toHaveClass(/reading-mode/);
});

test('Hadith search hides the daily card until the query is cleared', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('/pages/hadith-viewer.html');
  await page.locator('.advanced-search-btn').click();
  const input = page.locator('#searchInput');
  await expect(input).toBeEnabled({ timeout: 40000 });
  await input.fill('إنما الأعمال');
  await expect(page.locator('#resultsSummary')).toBeVisible();
  await expect(page.locator('#dailyCard')).toBeHidden();
  await page.locator('#clearInputBtn').click();
  await expect(page.locator('#dailyCard')).toBeVisible();
});

test('Hadith library keeps the compact skyline proportional in every theme', async ({ page }) => {
  await page.goto('/pages/hadith-viewer.html');
  await expect(page.locator('.primary-books a')).toHaveCount(6);
  for (const theme of ['light', 'sepia', 'dark']) {
    await page.locator(`.theme-dock [data-set="${theme}"]`).click();
    await expect(page.locator('body')).toHaveAttribute('data-theme', theme);
    await expect(page.locator('#book-title')).toHaveText('المكتبة الحديثية');
    await expect(page.locator('#main-title')).toBeHidden();
    await expect(page.locator('.advanced-search-btn')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const dimensions = await page.evaluate(() => ({
      height: document.querySelector('.hadith-hero').getBoundingClientRect().height,
      backgroundSize: getComputedStyle(document.body).backgroundSize,
      titleFont: getComputedStyle(document.querySelector('#book-title')).fontFamily,
    }));
    expect(dimensions.height).toBeLessThan(125);
    // Chromium may serialize the implicit auto height as just '100%'.
    expect(dimensions.backgroundSize.split(',')[1].trim()).toMatch(/^100%(?: auto)?$/);
    expect(dimensions.titleFont).toContain('HadithTitleBold');
  }
});
