const { test, expect } = require('@playwright/test');

async function fixture(page, scenario, settings = false) {
  await page.addInitScript((scenario) => {
    const mock = new EventTarget();
    const current = new EventTarget();
    current.state = 'activated';
    current.postMessage = (_, ports) =>
      ports?.[0]?.postMessage({
        type: 'ZAD_BUILD_VERSION',
        version: scenario === 'stale' ? 'v276' : 'v275',
      });
    const reg = new EventTarget();
    reg.active = current;
    mock.controller = current;
    mock.getRegistration = async () =>
      scenario === 'missing' ? undefined : reg;
    mock.ready = Promise.resolve(reg);
    window.updateCalls = 0;
    reg.update = async () => {
      window.updateCalls++;
      if (scenario === 'error') throw new Error('network');
      if (scenario === 'new') {
        const next = new EventTarget();
        next.state = 'installing';
        next.postMessage = () => {};
        reg.installing = next;
        reg.dispatchEvent(new Event('updatefound'));
        setTimeout(() => {
          next.state = 'activated';
          next.postMessage = current.postMessage;
          reg.active = next;
          reg.installing = null;
          mock.controller = next;
          next.dispatchEvent(new Event('statechange'));
          mock.dispatchEvent(new Event('controllerchange'));
        }, 80);
      }
    };
    Object.defineProperty(navigator, 'serviceWorker', {
      value: mock,
      configurable: true,
    });
    Object.defineProperty(navigator, 'onLine', {
      value: scenario !== 'offline',
      configurable: true,
    });
    if (scenario === 'native')
      window.Capacitor = { isNativePlatform: () => true };
    window.I18n = { t: (key) => key }; // test fallback labels while translations load
  }, scenario);
  await page.route('**/update-check-fixture', (route) =>
    route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body:
        '<html lang="ar" dir="rtl"><head><meta charset="utf-8"></head><body><bdi data-app-build>v275</bdi><button id="settingsCheckUpdate">Check</button><small id="settingsUpdateStatus" role="status"></small>' +
        (settings
          ? '<section id="settingsSheet" class="active"><div id="settingsUpdateBannerHost"></div></section>'
          : '') +
        '<script src="/js/sw-update.js"></script></body></html>',
    }),
  );
  await page.goto('/update-check-fixture');
}

for (const [scenario, expected] of [
  ['current', 'أنت تستخدم أحدث إصدار.'],
  ['stale', 'تحديث جاهز. اضغط تحديث لإعادة فتح التطبيق.'],
  ['new', 'تحديث جاهز. اضغط تحديث لإعادة فتح التطبيق.'],
  ['offline', 'لا يوجد اتصال بالإنترنت. حاول مجددًا عند الاتصال.'],
  ['error', 'تعذّر التحقق من التحديثات. حاول مجددًا.'],
  ['missing', 'تعذّر التحقق من تحديثات الويب على هذا الجهاز.'],
  ['native', 'تحقق من تحديث التطبيق من المتجر.'],
]) {
  test(`manual web update: ${scenario}`, async ({ page }) => {
    await fixture(page, scenario);
    await page.locator('#settingsCheckUpdate').click();
    await expect(page.getByRole('status')).toHaveText(expected);
    await expect(page.locator('#settingsCheckUpdate')).toBeEnabled();
    expect(await page.evaluate(() => window.updateCalls)).toBe(
      ['offline', 'missing', 'native'].includes(scenario) ? 0 : 1,
    );
    if (scenario === 'stale' || scenario === 'new') {
      await expect(page.locator('#sw-update-reload')).toBeVisible();
    } else {
      await expect(page.locator('#sw-update-banner')).toHaveCount(0);
    }
    // The app is never forcibly reloaded by a check.
    expect(page.url()).toContain('update-check-fixture');
  });
}

test('an update stays in Settings while open and returns to the home banner on close', async ({
  page,
}) => {
  await fixture(page, 'new', true);
  await page.locator('#settingsCheckUpdate').click();
  await expect(
    page.locator('#settingsUpdateBannerHost #sw-update-banner'),
  ).toBeVisible();
  await page
    .locator('#settingsSheet')
    .evaluate((el) => el.classList.remove('active'));
  await expect(page.locator('body > #sw-update-banner')).toBeVisible();
  await page
    .locator('#settingsSheet')
    .evaluate((el) => el.classList.add('active'));
  await expect(
    page.locator('#settingsUpdateBannerHost #sw-update-reload'),
  ).toBeVisible();
  await page.locator('#sw-update-dismiss').click();
  await expect(page.locator('#sw-update-banner')).toHaveCount(0);
  await page
    .locator('#settingsSheet')
    .evaluate((el) => el.classList.remove('active'));
  await expect(page.locator('#sw-update-banner')).toHaveCount(0);
});
