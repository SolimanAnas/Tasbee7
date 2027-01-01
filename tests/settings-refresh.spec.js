const { test, expect } = require('@playwright/test');

test.use({ serviceWorkers: 'block' });
async function setup(page, lang, theme) {
  await page.addInitScript(
    ({ lang, theme }) => {
      localStorage.setItem('zad_lang', lang);
      localStorage.setItem('themeMode', theme);
      localStorage.setItem('locationAsked', '1');
      localStorage.setItem('prayer_lat', '25.2');
      localStorage.setItem('prayer_lng', '55.27');
      localStorage.setItem('current_location_name', 'Dubai');
      window.Notification = function Notification() {};
      window.Notification.permission = 'granted';
      window.Notification.requestPermission = async () => 'granted';
    },
    { lang, theme },
  );
  await page.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.hostname !== 'localhost' && u.hostname !== '127.0.0.1')
      return route.abort();
    if (route.request().resourceType() === 'media') return route.abort();
    return route.continue();
  });
}
async function openSettings(page) {
  await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(
    () =>
      window.I18n &&
      document.querySelectorAll('#langSwitcher .lang-btn').length === 12,
  );
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--safe-area-inset-top', '36px');
    openSettingsSheet();
  });
  await expect(page.locator('#settingsSheet')).toHaveClass(/active/);
  await page.waitForTimeout(450);
}
for (const [lang, theme, width, height] of [
  ['ar', 'dark', 360, 740],
  ['en', 'light', 360, 740],
  ['tr', 'sepia', 360, 740],
  ['ur', 'plain-dark', 360, 740],
  ['ckb', 'dark', 360, 740],
  ['hi', 'light', 360, 740],
  ['bn', 'dark', 360, 740],
  ['id', 'sepia', 360, 740],
  ['fr', 'plain-dark', 320, 640],
  ['es', 'light', 320, 640],
  ['ml', 'dark', 320, 640],
  ['fa', 'light', 360, 740],
  ['ar', 'sepia', 844, 390],
  ['en', 'dark', 844, 390],
]) {
  test(`menus fit ${lang} ${theme} ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await setup(page, lang, theme);
    await openSettings(page);
    const sheet = page.locator('#settingsSheet');
    const inner = await sheet.evaluate((e) => ({
      width: e.scrollWidth,
      client: e.clientWidth,
      top: e.getBoundingClientRect().top,
      scrollWidth: e.querySelector('.sheet-content').scrollWidth,
      scrollClient: e.querySelector('.sheet-content').clientWidth,
    }));
    expect(inner.width).toBeLessThanOrEqual(inner.client + 1);
    expect(inner.scrollWidth).toBeLessThanOrEqual(inner.scrollClient + 1);
    expect(inner.top).toBeGreaterThanOrEqual(35);
    await expect(sheet.locator('#settingsLanguage')).toBeVisible();
    await expect(sheet.locator('.lang-glyph')).toHaveCount(0);
    await expect(sheet.locator('.menu-heading')).toHaveCount(4);
    await sheet.locator('#settingsLanguage').click();
    const picker = page.locator('#settingsLanguageDialog');
    await expect(picker).toBeVisible();
    await expect(picker.locator('.lang-glyph')).toHaveCount(12);
    await expect
      .poll(() =>
        picker
          .locator('.lang-glyph')
          .evaluateAll((imgs) =>
            imgs.every(
              (i) =>
                i.complete && i.naturalWidth === 160 && i.naturalHeight === 160,
            ),
          ),
      )
      .toBe(true);
    await expect(picker.locator('.lang-flag')).toHaveCount(0);
    await expect(
      picker.locator('#langSwitcher [aria-pressed=true]'),
    ).toHaveAttribute('data-lang', lang);
    expect(
      await picker
        .locator('#langSwitcher')
        .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
    ).toBe(true);
    await picker.locator('.language-close').click();
    await expect(picker).not.toBeVisible();
    await expect(sheet.locator('.settings-close')).toBeVisible();
    await sheet.locator('.settings-close').click();
    await expect(sheet).not.toHaveClass(/active/);
    await page.goto('/pages/notifications.html', {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForFunction(
      () =>
        document.querySelector('#permissionPanel').dataset.state === 'active',
    );
    await expect(page.locator('input[role=switch]')).toHaveCount(9);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width + 1);
    await page.locator('.times-panel:has(#timesList) summary').click();
    await expect(page.locator('.times-panel:has(#timesList)')).toHaveAttribute(
      'open',
      '',
    );
    await page.locator('.times-panel:has(#timesList) summary').click();
    await expect(
      page.locator('.times-panel:has(#timesList)'),
    ).not.toHaveAttribute('open', '');
  });
}

test('offline checkbox changes selected total, skips missing Hadith and preserves already cached books', async ({
  page,
}) => {
  await page.setViewportSize({ width: 412, height: 860 });
  await setup(page, 'ar', 'dark');
  const fake = [
    '/offline-probe/base.json',
    '/assets/hadith/index-required.json',
    '/offline-probe/tafsir.json',
    '/assets/hadith/test-saved.json',
    '/assets/hadith/test-missing.json',
  ];
  const requested = [];
  await page.route('**/sw.js', (r) =>
    r.fulfill({
      contentType: 'application/javascript',
      body: `const CACHE_NAME = "zad-muslim-fixture";\nconst STATIC_ASSETS = [\n "./offline-probe/base.json",\n "./assets/hadith/index-required.json",\n];\nconst OPTIONAL_ASSETS = [\n "./offline-probe/tafsir.json",\n "./assets/hadith/test-saved.json",\n "./assets/hadith/test-missing.json",\n];`,
    }),
  );
  await page.route(
    /\/(?:offline-probe|assets\/hadith)\/(?:base|tafsir|index-required|test-saved|test-missing)\.json$/,
    (route) => {
      requested.push(new URL(route.request().url()).pathname);
      return route.fulfill({
        contentType: 'application/json',
        body: '{"test":true}',
      });
    },
  );
  await openSettings(page);
  await page.evaluate(async () => {
    const c = await caches.open('zad-muslim-fixture');
    await c.put('/assets/hadith/test-saved.json', new Response('saved-book'));
    await c.put('/offline-probe/base.json', new Response('saved-base'));
  });
  await page.evaluate(() => openOfflineModal());
  const choice = page.locator('#offlineIncludeHadith');
  await expect(choice).not.toBeChecked();
  await expect(page.locator('#offlineStatusText')).toHaveText('1 / 3');
  await expect(page.locator('#offlineStatusText')).toHaveAttribute(
    'dir',
    'ltr',
  );
  await page.locator('#offlineDownloadBtn').click();
  await expect(page.locator('#offlineStatusText')).toContainText(
    'تم تحميل الملفات المحددة',
  );
  expect(requested).toEqual(expect.arrayContaining(fake.slice(1, 3)));
  expect(requested).not.toContain(fake[4]);
  expect(
    await page.evaluate(async () => {
      const c = await caches.open('zad-muslim-fixture');
      return (await c.match('/assets/hadith/test-saved.json')).text();
    }),
  ).toBe('saved-book');
  await choice.check();
  await expect(page.locator('#offlineStatusText')).toHaveText('4 / 5');
  await page.locator('#offlineDownloadBtn').click();
  await expect(page.locator('#offlineStatusText')).toContainText(
    'تم تحميل الملفات المحددة',
  );
  expect(requested).toContain(fake[4]);
  await choice.uncheck();
  await expect(page.locator('#offlineStatusText')).toContainText(
    'تم تحميل الملفات المحددة',
  );
  expect(
    await page.evaluate(async () => {
      const c = await caches.open('zad-muslim-fixture');
      return !!(await c.match('/assets/hadith/test-missing.json'));
    }),
  ).toBe(true);
  await page.locator('#offlineModal .btn-secondary').click();
  await expect(page.locator('#offlineModal')).not.toHaveClass(/active/);
});

test('shared language picker has neutral glyphs and switches language', async ({
  page,
}) => {
  await setup(page, 'ar', 'dark');
  await openSettings(page);
  await page.evaluate(() => {
    closeAllSheets();
    I18n.openLangSheet();
  });
  await expect(page.locator('.i18n-ls-glyph')).toHaveCount(12);
  await expect
    .poll(() =>
      page
        .locator('.i18n-ls-glyph')
        .evaluateAll((imgs) =>
          imgs.every(
            (i) =>
              i.complete && i.naturalWidth === 360 && i.naturalHeight === 144,
          ),
        ),
    )
    .toBe(true);
  await expect(page.locator('.i18n-ls-flag')).toHaveCount(0);
  await page.locator('.i18n-ls-row[data-lang=en]').click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
});

test('web upgrade copies existing Hadith books before removing only old Zad shells', async () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const source = fs.readFileSync(
    require('node:path').join(__dirname, '../sw.js'),
    'utf8',
  );
  const scope = 'https://example.test/Tasbee7/';
  const books = [
    'assets/hadith/bukhari.json',
    'assets/hadith/muslim.json',
    'assets/hadith/abudawud.json',
    'assets/hadith/tirmidhi.json',
  ];
  const currentName = source.match(/const CACHE_NAME\s*=\s*"([^"]+)"/)[1];
  const build = Number(currentName.match(/v(\d+)$/)[1]);
  const priorShell = `zad-muslim-v${build - 1}`;
  const stores = new Map(),
    actions = {},
    fetches = [];
  const u = (k) => new URL(k, scope).href;
  function open(name) {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      match: async (key) => store.get(u(key))?.clone(),
      put: async (key, res) => {
        store.set(u(key), res);
      },
    };
  }
  const old = open('zad-muslim-v297');
  await old.put(books[0], new Response('older saved hadith'));
  const previous = open('zad-muslim-v299');
  await previous.put(books[0], new Response('older version'));
  const prior = open('zad-muslim-v300');
  await prior.put(books[0], new Response('previous version'));
  const recent = open('zad-muslim-v301');
  await recent.put(books[0], new Response('middle version'));
  const previousLatest = open('zad-muslim-v302');
  await previousLatest.put(books[0], new Response('prior version'));
  const latest = open('zad-muslim-v303');
  await latest.put(books[0], new Response('saved hadith'));
  await old.put(books[2], new Response('only saved in earlier version'));
  await open(priorShell).put(
    books[3],
    new Response('only saved in immediately previous version'),
  );
  await old.put('index.html', new Response('old page'));
  await open('diwan-library-fixture').put(books[1], new Response('other app'));
  const self = {
    registration: { scope },
    location: new URL(scope),
    skipWaiting() {},
    clients: { claim: async () => {} },
    addEventListener: (name, handler) => {
      actions[name] = handler;
    },
  };
  vm.runInNewContext(source, {
    self,
    URL,
    Response,
    importScripts() {},
    console: { log() {}, warn() {} },
    caches: {
      keys: async () => [...stores.keys()],
      open: async (n) => open(n),
      delete: async (n) => stores.delete(n),
    },
    fetch: async (asset) => {
      fetches.push(asset);
      return new Response('new shell', { status: 200 });
    },
  });
  let pending;
  actions.install({
    waitUntil: (p) => {
      pending = p;
    },
  });
  await pending;
  // Every bump must carry saved books over from the version it replaces.
  expect(source).toContain(`"zad-muslim-v${build - 1}"`);
  const next = open(currentName);
  expect(await (await next.match(books[0])).text()).toBe('saved hadith');
  expect(await next.match(books[1])).toBeUndefined();
  expect(await (await next.match(books[2])).text()).toBe(
    'only saved in earlier version',
  );
  expect(await (await next.match(books[3])).text()).toBe(
    'only saved in immediately previous version',
  );
  expect(await (await next.match('index.html')).text()).toBe('new shell');
  expect(
    fetches.some((asset) => books.some((book) => String(asset).includes(book))),
  ).toBe(false);
  actions.activate({
    waitUntil: (p) => {
      pending = p;
    },
  });
  await pending;
  expect(stores.has('zad-muslim-v297')).toBe(false);
  expect(stores.has('zad-muslim-v299')).toBe(false);
  expect(stores.has('zad-muslim-v300')).toBe(false);
  expect(stores.has('zad-muslim-v301')).toBe(false);
  expect(stores.has('zad-muslim-v302')).toBe(false);
  expect(stores.has('zad-muslim-v303')).toBe(false);
  expect(stores.has(priorShell)).toBe(false);
  expect(stores.has('diwan-library-fixture')).toBe(true);
  expect(await (await next.match(books[3])).text()).toBe(
    'only saved in immediately previous version',
  );
  expect(await (await next.match(books[0])).text()).toBe('saved hadith');
});

test('text Mushaf offline modal has the same opt-in, safe sizing and close control', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await setup(page, 'ar', 'dark');
  await page.goto('/pages/quran-text.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.OfflineDownload);
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--safe-area-inset-top', '36px');
    OfflineDownload.open();
  });
  const modal = page.locator('#offlineModal');
  await expect(modal).toHaveClass(/active/);
  await expect(modal.locator('#offlineIncludeHadith')).not.toBeChecked();
  const size = await modal.locator('.modal-content').evaluate((el) => ({
    client: el.clientWidth,
    scroll: el.scrollWidth,
    top: el.getBoundingClientRect().top,
  }));
  expect(size.scroll).toBeLessThanOrEqual(size.client + 1);
  expect(size.top).toBeGreaterThanOrEqual(35);
  await modal.locator('.offline-btn-secondary').click();
  await expect(modal).not.toHaveClass(/active/);
});

test('gold first-run tick is decorative, does not intercept a tap, and tracks the chosen language', async ({
  page,
}) => {
  // Opens the picker twice for each of the twelve languages.
  test.setTimeout(60000);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.route('**/*', (r) => {
    const url = new URL(r.request().url());
    return (url.hostname === 'localhost' || url.hostname === '127.0.0.1') &&
      r.request().resourceType() !== 'media'
      ? r.continue()
      : r.abort();
  });
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('welcomeFixture')) {
      sessionStorage.setItem('welcomeFixture', '1');
      localStorage.setItem('themeMode', 'dark');
      localStorage.setItem('locationAsked', '1');
      localStorage.setItem('prayer_lat', '25.2');
      localStorage.setItem('prayer_lng', '55.27');
      localStorage.removeItem('zad_lang');
    }
  });
  await page.goto('/index.html', { waitUntil: 'load' });
  const modal = page.locator('#i18nLangSheetWrap');
  await expect(modal).toBeVisible();
  await expect(modal.locator('[aria-pressed=true]')).toHaveCount(1);
  await expect(modal.locator('[aria-pressed=true]')).toHaveAttribute(
    'data-lang',
    'ar',
  );
  const tick = modal.locator('.i18n-ls-row.active .i18n-ls-check');
  await expect(tick).toHaveAttribute('aria-hidden', 'true');
  await expect(tick).toHaveCSS('pointer-events', 'none');
  await expect(tick).toHaveCSS('opacity', '1');
  // The gold mark overlaps the pill edge, but it must not block the actual button.
  await modal.locator('[data-lang=ar]').click();
  await expect(modal).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('zad_lang'))).toBe(
    'ar',
  );
  for (const lang of [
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
    'ar',
  ]) {
    await page.evaluate(() => I18n.openLangSheet());
    await expect(modal).toBeVisible();
    await modal.locator(`[data-lang=${lang}]`).click();
    await expect(modal).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('zad_lang'))).toBe(
      lang,
    );
    await page.evaluate(() => I18n.openLangSheet());
    await expect(modal.locator('[aria-pressed=true]')).toHaveAttribute(
      'data-lang',
      lang,
    );
    await expect(modal.locator('.i18n-ls-row.active .i18n-ls-check')).toHaveCSS(
      'opacity',
      '1',
    );
    await expect(
      modal.locator('.i18n-ls-row:not(.active) .i18n-ls-check').first(),
    ).toHaveCSS('opacity', '0');
    // Close using the selected option again; no duplicate selection nor stuck sheet.
    await modal.locator(`[data-lang=${lang}]`).click();
    await expect(modal).toHaveCount(0);
  }
});
