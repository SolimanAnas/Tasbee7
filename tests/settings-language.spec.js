const { test, expect } = require('@playwright/test');
const order = [
  'ar',
  'en',
  'ckb',
  'tr',
  'ur',
  'hi',
  'bn',
  'id',
  'fr',
  'es',
  'ml',
  'fa',
];
test.use({ serviceWorkers: 'block' });

async function open(page, lang, width = 390, height = 844) {
  await page.setViewportSize({ width, height });
  await page.addInitScript((l) => {
    if (!localStorage.getItem('zad_lang')) localStorage.setItem('zad_lang', l);
    localStorage.setItem('themeMode', 'dark');
    localStorage.setItem('locationAsked', '1');
    localStorage.setItem('prayer_lat', '25.2');
    localStorage.setItem('prayer_lng', '55.27');
    localStorage.setItem('current_location_name', 'Dubai');
    window.Notification = function Notification() {};
    window.Notification.permission = 'granted';
  }, lang);
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    return ['localhost', '127.0.0.1'].includes(url.hostname) &&
      route.request().resourceType() !== 'media'
      ? route.continue()
      : route.abort();
  });
  await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(
    () =>
      window.I18n &&
      document.querySelectorAll('#langSwitcher .lang-btn').length === 12,
  );
  await expect(page.locator('html')).toHaveAttribute('lang', lang);
  await page.locator('[data-nav=settings]').click();
  await expect(page.locator('#settingsLanguage')).toBeVisible();
}

for (const lang of ['ml', 'fa', 'bn']) {
  test(`${lang}: recognizable recovery; selection changes nothing until confirmed`, async ({
    page,
  }) => {
    await open(page, lang, lang === 'ml' ? 320 : 390);
    const entry = page.locator('#settingsLanguage');
    const picker = page.locator('#settingsLanguageDialog');
    await expect(entry).toContainText('Language');
    await expect(entry).toContainText('اللغة');
    await expect(entry.locator('.active-lang .lang-name')).toHaveAttribute(
      'lang',
      lang,
    );
    await entry.click();
    await expect(picker).toBeVisible();
    await expect(picker).toHaveAttribute('dir', 'ltr');
    expect(
      await picker
        .locator('.lang-btn')
        .evaluateAll((buttons) => buttons.map((b) => b.dataset.lang)),
    ).toEqual(order);
    await expect(picker.locator('.language-apply')).toBeDisabled();
    const choose = picker.locator('[data-lang=en]');
    await choose.click();
    await expect(choose).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    expect(await page.evaluate(() => localStorage.getItem('zad_lang'))).toBe(
      lang,
    );
    await expect(picker.locator('.language-apply')).toContainText('English');
    await picker.locator('.language-cancel').click();
    await expect(picker).not.toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(entry).toBeFocused();
    await entry.click();
    await expect(picker.locator('[aria-pressed=true]')).toHaveAttribute(
      'data-lang',
      lang,
    );
    await choose.click();
    await picker.locator('.language-apply').click();
    await expect(picker).not.toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(await page.evaluate(() => localStorage.getItem('zad_lang'))).toBe(
      'en',
    );
    await expect(entry.locator('.active-lang .lang-name')).toHaveText(
      'English',
    );
    await expect(page.locator('#settingsSheet')).toHaveClass(/active/);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
}

test('Back and Escape dismiss only the picker and discard the pending choice', async ({
  page,
}) => {
  await open(page, 'en');
  const entry = page.locator('#settingsLanguage');
  const picker = page.locator('#settingsLanguageDialog');
  await entry.click();
  await picker.locator('[data-lang=fa]').click();
  await page.keyboard.press('Escape');
  await expect(picker).not.toBeVisible();
  await expect(page.locator('#settingsSheet')).toHaveClass(/active/);
  await entry.click();
  await picker.locator('[data-lang=fa]').click();
  await page.goBack();
  await expect(picker).not.toBeVisible();
  await expect(page.locator('#settingsSheet')).toHaveClass(/active/);
  expect(await page.evaluate(() => localStorage.getItem('zad_lang'))).toBe(
    'en',
  );
  await page.goBack();
  await expect(page.locator('#settingsSheet')).not.toHaveClass(/active/);
});

test('a missing offline dictionary never replaces the current language', async ({
  page,
}) => {
  await open(page, 'en');
  await page.route('**/js/i18n/id.js', (route) => route.abort());
  await page.locator('#settingsLanguage').click();
  const picker = page.locator('#settingsLanguageDialog');
  await picker.locator('[data-lang=id]').click();
  await picker.locator('.language-apply').click();
  await expect(picker.locator('.language-status')).toHaveText(
    'Failed to load data',
  );
  await expect(picker.locator('.language-apply')).toBeEnabled();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(await page.evaluate(() => localStorage.getItem('zad_lang'))).toBe(
    'en',
  );
});
