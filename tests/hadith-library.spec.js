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
