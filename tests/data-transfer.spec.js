const { test, expect } = require('@playwright/test');

// The real plugin and browser hand-over exist only on a phone. Here one page plays the browser that
// ran the first version, and a stand-in plugin gives its packed data to the app's home page.
const CODE = '0123456789abcdef0123456789abcdef';
const OLD = {
  zad_lang: 'en', grand_total: '1200', total_subhanallah: '900', themeMode: 'sepia',
  quranBookmarks: JSON.stringify([{ id: 1, page: 50, note: 'آية الكرسي' }]),
  audioOfflineIndex: '{"x":1}', notificationUserId: 'web-push-id', neon_save: 'unrelated', 'sb-sibling-auth-token': 'private'
};

async function packFrom(page, saved, withSession = true) {
  await page.goto('/pages/privacy.html');
  await page.evaluate(async ({ saved, withSession }) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, v);
    if (!withSession) return;
    await new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = '../js/tasmee-store.js'; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
    await window.TasmeeStore.addSession({ date: 1700000000000, surah: 2, correct: 9, total: 10 });
  }, { saved, withSession });
  await page.goto(`/pages/transfer.html#n=${CODE}&lang=ar`);
  await expect(page.locator('#send')).toBeVisible();
  return page.evaluate(async () => ({
    ls: window.ZadTransferCore.collect(localStorage)
  }));
}

async function installApp(page, state) {
  await page.addInitScript(state => {
    const saved = JSON.parse(sessionStorage.getItem('__plugin') || 'null') || state;
    const keep = () => sessionStorage.setItem('__plugin', JSON.stringify(saved));
    saved.calls = saved.calls || [];
    keep();
    window.__plugin = saved;
    window.Capacitor = {
      getPlatform: () => 'android', isNativePlatform: () => true,
      Plugins: { App: { addListener: async (name, cb) => { if (name === 'backButton') window.__back = cb; }, exitApp() {} }, ZadTransfer: {
        status: async () => ({ legacy: saved.legacy, done: !!saved.done, ...(saved.data ? { data: saved.data } : {}) }),
        start: async o => { saved.calls.push(['start', o]); keep(); if (saved.noBrowser) throw Object.assign(new Error('x'), { code: 'NO_BROWSER' }); },
        finish: async () => { saved.calls.push(['finish']); saved.done = true; delete saved.data; keep(); },
        discard: async () => { saved.calls.push(['discard']); delete saved.data; keep(); }
      } }
    };
  }, state);
}
const dialog = page => page.locator('#zadTransferDialog');
const store = (page, key) => page.evaluate(k => localStorage.getItem(k), key);

test.describe('Moving data from the first Android version', () => {
  test('the browser page sends only to the app, and needs the code from the app', async ({ page }) => {
    const { ls } = await packFrom(page, OLD);
    expect(ls.grand_total).toBe('1200');
    expect(ls.audioOfflineIndex).toBeUndefined();
    expect(ls.notificationUserId).toBeUndefined();
    expect(ls.neon_save).toBeUndefined();
    expect(ls['sb-sibling-auth-token']).toBeUndefined();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('#send')).toHaveText('Send to the app');

    await page.goto('about:blank');
    await page.goto('/pages/transfer.html');
    await expect(page.locator('#body')).toContainText('Settings');
    await expect(page.locator('#send')).toBeHidden();
  });

  test('a browser with nothing saved says so', async ({ page }) => {
    await page.goto(`/pages/transfer.html#n=${CODE}&lang=tr`);
    await expect(page.locator('#body')).toContainText('kayıtlı veri yok');
    await expect(page.locator('#send')).toBeHidden();
    // Reading must not leave an empty memorisation database behind.
    expect((await page.evaluate(() => indexedDB.databases())).map(d => d.name)).not.toContain('tasmeePro');
  });

  test('the offer comes before the language picker, and Later leaves a settings row', async ({ page }) => {
    await page.addInitScript(() => {
      window.__located = 0;
      navigator.geolocation.getCurrentPosition = (ok, fail) => { window.__located++; fail?.(new Error('denied')); };
    });
    await installApp(page, { legacy: true });
    await page.goto('/index.html');
    await expect(dialog(page)).toBeVisible();
    await expect(page.locator('#i18nLangSheetWrap')).toHaveCount(0);
    await page.waitForTimeout(1000);
    expect(await page.evaluate(() => window.__located)).toBe(0);
    await dialog(page).locator('button.main').click();
    expect(await page.evaluate(() => window.__plugin.calls[0][0])).toBe('start');
    await dialog(page).locator('button').last().click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.locator('#i18nLangSheetWrap')).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.__located)).toBe(1);
    await page.locator('#i18nLangSheetWrap [data-lang="en"]').click();
    await page.reload();
    await page.evaluate(() => window.openSettingsSheet());
    await expect(page.locator('#transferDataRow')).toBeVisible();
    await expect(page.locator('#transferDataRow .s-title')).toHaveText('Bring your previous data');
    await expect(dialog(page)).toHaveCount(0);
    await page.locator('#transferDataRow').click();
    await expect(dialog(page)).toBeVisible();
  });

  test('Android Back closes the offer, not the app', async ({ page }) => {
    await installApp(page, { legacy: true });
    await page.goto('/index.html');
    await expect(dialog(page)).toBeVisible();
    await page.waitForFunction(() => window.__back);
    await page.evaluate(() => window.__back({ canGoBack: false }));
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.locator('#exitOverlay')).not.toHaveClass(/active/);
    await expect(page.locator('#i18nLangSheetWrap')).toBeVisible();
  });

  test('new readers and the website never see it', async ({ page }) => {
    await installApp(page, { legacy: false });
    await page.goto('/index.html');
    await expect(page.locator('#i18nLangSheetWrap')).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.locator('#transferDataRow')).toBeHidden();
  });

  test('received data is added to what the app already has, once', async ({ page, browser }) => {
    const other = await (await browser.newContext()).newPage();
    await packFrom(other, OLD);
    const data = await other.evaluate(async code => window.ZadTransferCore.pack({
      v: 1, id: code, ls: window.ZadTransferCore.collect(localStorage),
      db: { sessions: [{ id: 1, date: 1700000000000, surah: 2, correct: 9, total: 10 }], mistakes: [], revisions: [{ key: '2:255', surah: 2, ayah: 255, level: 3 }] }
    }), CODE);
    await other.context().close();

    await page.goto('/pages/privacy.html');
    await page.evaluate(() => { localStorage.setItem('grand_total', '5'); localStorage.setItem('zad_lang', 'ar'); });
    await installApp(page, { legacy: true, data });
    await page.goto('/index.html');
    await expect(dialog(page)).toContainText('Your previous data has been moved.');
    expect(await store(page, 'grand_total')).toBe('1205');
    expect(await store(page, 'neon_save')).toBeNull();
    expect(await store(page, 'sb-sibling-auth-token')).toBeNull();
    expect(JSON.parse(await store(page, 'quranBookmarks'))[0].note).toBe('آية الكرسي');
    expect(await store(page, 'zad_lang')).toBe('en');
    expect(await page.evaluate(() => window.__plugin.calls.map(c => c[0]))).toEqual(['finish']);
    const rows = () => page.evaluate(() => new Promise(resolve => {
      const r = indexedDB.open('tasmeePro');
      r.onsuccess = () => { const q = r.result.transaction('sessions').objectStore('sessions').getAll(); q.onsuccess = () => { r.result.close(); resolve(q.result.length); }; };
    }));
    expect(await rows()).toBe(1);
    await dialog(page).locator('button').click();
    await expect(page.locator('#i18nLangSheetWrap')).toHaveCount(0);

    // The app closed before Android heard it was finished: the same copy arrives again.
    await page.evaluate(data => {
      const s = JSON.parse(sessionStorage.getItem('__plugin')); s.data = data; s.done = false;
      sessionStorage.setItem('__plugin', JSON.stringify(s));
    }, data);
    await page.reload();
    await expect(dialog(page)).toContainText('has been moved');
    expect(await store(page, 'grand_total')).toBe('1205');
    expect(await rows()).toBe(1);
  });

  test('a damaged copy changes nothing and can be tried again', async ({ page }) => {
    await page.goto('/pages/privacy.html');
    await page.evaluate(() => { localStorage.setItem('grand_total', '5'); localStorage.setItem('zad_lang', 'en'); });
    await installApp(page, { legacy: true, data: 'g.broken' });
    await page.goto('/index.html');
    await expect(dialog(page)).toContainText('could not be moved');
    expect(await store(page, 'grand_total')).toBe('5');
    expect(await page.evaluate(() => window.__plugin.calls.map(c => c[0]))).toEqual(['discard']);
  });

  test('a missing browser is explained', async ({ page }) => {
    await installApp(page, { legacy: true, noBrowser: true });
    await page.goto('/index.html');
    await dialog(page).locator('button.main').click();
    await expect(dialog(page).locator('p')).toContainText(/browser|المتصفح/);
  });
});
