// The app's own confirmation and message windows (js/app-dialog.js) in place of the browser's
// confirm() / alert(): no page opens a browser box; the window follows the theme and the page's
// accent with readable buttons, reads right to left, takes the keyboard, and puts the safe choice
// first when the main button deletes.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:8080';
const ROOT = path.join(__dirname, '..');
test.use({ serviceWorkers: 'block', viewport: { width: 412, height: 915 } });

function noNative(page) {
  const seen = [];
  page.on('dialog', d => { seen.push(d.type() + ': ' + d.message()); d.dismiss().catch(() => {}); });
  return seen;
}
async function go(page, url, theme, lang) {
  await page.addInitScript(([theme, lang]) => {
    if (sessionStorage.getItem('d')) return;
    sessionStorage.setItem('d', '1');
    localStorage.setItem('zad_lang', lang || 'ar');
    localStorage.setItem('themeMode', theme || 'dark');
    localStorage.setItem('vm_settings', JSON.stringify({ mode: 'khatira', kContent: 'text', kTexts: ['نص'], bg: 'g0', miniPreview: false }));
  }, [theme, lang]);
  await page.route(u => !u.href.startsWith(BASE_URL), r => r.abort());
  await page.goto(BASE_URL + url, { waitUntil: 'load' });
}

test('no page calls the browser\'s confirm() / alert() any more', () => {
  const files = [];
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!/^(vendor|node_modules)$/.test(e.name)) walk(p); } else if (/\.(js|html)$/.test(e.name)) files.push(p);
  });
  walk(path.join(ROOT, 'js'));
  walk(path.join(ROOT, 'pages'));
  files.push(path.join(ROOT, 'index.html'));
  const bad = [];
  for (const f of files) {
    if (f.endsWith('app-dialog.js')) continue;
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      // a plain call, not AppDialog.confirm(…) and not the fallback for a page without the module
      if (/(^|[^.\w])(confirm|alert)\(/.test(line) || (/window\.(confirm|alert)\(/.test(line) && !/AppDialog \?/.test(line))) bad.push(path.relative(ROOT, f) + ':' + (i + 1));
    });
  }
  expect(bad).toEqual([]);
  // and every page that asks has the module
  for (const [page, needs] of [['index.html', 'resetData'], ['pages/thabat.html', ''], ['pages/books.html', ''], ['pages/audio.html', ''], ['pages/tajweed.html', ''], ['pages/takrar.html', 'resetTakrar'], ['pages/notifications.html', ''], ['pages/qibla.html', ''], ['pages/quran-v2.html', ''], ['pages/quran-text.html', ''], ['pages/quran.html', ''], ['pages/quran_v2.html', ''], ['pages/video-maker.html', '']]) {
    const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
    expect(html, page).toMatch(/<script src="(\.\.\/)?js\/app-dialog\.js"><\/script>/);
    if (needs) expect(html).toContain(needs);
  }
});

for (const theme of ['dark', 'light', 'sepia']) {
  test(`video maker «جديد» (${theme}): the app's window, themed, readable, right to left; Escape and «إلغاء» keep the work`, async ({ page }) => {
    const seen = noNative(page);
    await go(page, '/pages/video-maker.html', theme);
    await expect(page.locator('#vmSurahLabel')).not.toBeEmpty({ timeout: 20000 });
    await page.locator('#vmSettingsBtn').click();
    await page.locator('#vmFileNew').click();
    const dlg = page.locator('.app-dlg');
    await expect(dlg).toBeVisible();
    await expect(dlg).toHaveAttribute('role', 'alertdialog');
    await expect(dlg).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('.app-dlg-title')).toHaveText('جديد');
    await expect(page.locator('.app-dlg-msg')).toHaveText('البدء من جديد؟ تستطيع التراجع بعدها.');
    await expect(page.locator('.app-dlg-ok')).toHaveText('جديد');
    await expect(page.locator('.app-dlg-cancel')).toHaveText('إلغاء');
    await expect(page.locator('.app-dlg-ok')).toBeFocused();
    const look = await page.evaluate(() => {
      const rgb = s => s.match(/[\d.]+/g).slice(0, 3).map(Number);
      const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
      const ratio = (a, b) => { const x = lum(rgb(a)), y = lum(rgb(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const cs = s => getComputedStyle(document.querySelector(s));
      const box = cs('.app-dlg'), ok = cs('.app-dlg-ok'), no = cs('.app-dlg-cancel'), msg = cs('.app-dlg-msg'), title = cs('.app-dlg-title');
      const r = document.querySelector('.app-dlg').getBoundingClientRect();
      return { okc: [ok.color, ok.backgroundColor], bg: box.backgroundColor, ok: ratio(ok.color, ok.backgroundColor), title: ratio(title.color, box.backgroundColor), msg: ratio(msg.color, box.backgroundColor),
        no: ratio(no.color, box.backgroundColor), okH: document.querySelector('.app-dlg-ok').getBoundingClientRect().height,
        font: box.fontFamily === getComputedStyle(document.body).fontFamily, fits: r.left >= 0 && r.right <= innerWidth };
    });
    expect(look.ok, 'main button text ' + look.okc).toBeGreaterThanOrEqual(4.5);
    expect(look.title).toBeGreaterThanOrEqual(7);
    expect(look.msg).toBeGreaterThanOrEqual(4.5);
    expect(look.no).toBeGreaterThanOrEqual(4.5);
    expect(look.okH).toBeGreaterThanOrEqual(44);
    expect(look.font, 'the page\'s own font').toBe(true);
    expect(look.fits).toBe(true);
    expect(look.bg).toBe({ dark: 'rgb(21, 28, 44)', light: 'rgb(255, 255, 255)', sepia: 'rgb(251, 244, 228)' }[theme]);
    // Tab stays inside; Escape is «no»
    await page.keyboard.press('Tab');
    await expect(page.locator('.app-dlg-cancel')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('.app-dlg-ok')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dlg).toHaveCount(0);
    expect(await page.evaluate(() => VM.state.kTexts)).toEqual(['نص']);
    await expect(page.locator('#vmFileNew')).toBeFocused();            // focus back where it was
    // «إلغاء», then a tap outside: nothing changes either
    await page.locator('#vmFileNew').click();
    await page.locator('.app-dlg-cancel').click();
    await page.locator('#vmFileNew').click();
    await page.mouse.click(10, 10);
    await expect(dlg).toHaveCount(0);
    expect(await page.evaluate(() => VM.state.kTexts)).toEqual(['نص']);
    // the main button does it
    await page.locator('#vmFileNew').click();
    await page.locator('.app-dlg-ok').click();
    await expect.poll(() => page.evaluate(() => VM.state.kTexts)).toEqual(['']);
    expect(seen).toEqual([]);
  });
}

test('a delete asks in red, with «حذف» on its button and the focus on «إلغاء»; in English too', async ({ page }) => {
  const seen = noNative(page);
  await go(page, '/pages/thabat.html', 'light', 'en');
  await page.waitForFunction(() => typeof window.wipeAll === 'function');
  await page.evaluate(() => { window.wipeAll(); });
  await expect(page.locator('.app-dlg')).toHaveClass(/danger/);
  await expect(page.locator('.app-dlg')).toHaveAttribute('dir', 'ltr');
  await expect(page.locator('.app-dlg-ok')).toHaveText('Delete');
  await expect(page.locator('.app-dlg-cancel')).toHaveText('Cancel');
  await expect(page.locator('.app-dlg-cancel')).toBeFocused();
  await page.keyboard.press('Enter');                                   // Enter on the focused «Cancel»
  await expect(page.locator('.app-dlg')).toHaveCount(0);
  expect(seen).toEqual([]);
});

test('one window at a time: a second waits for the first; messages have one button', async ({ page }) => {
  const seen = noNative(page);
  await go(page, '/pages/video-maker.html', 'dark');
  await expect(page.locator('#vmSurahLabel')).not.toBeEmpty({ timeout: 20000 });
  const answers = page.evaluate(() => Promise.all([AppDialog.confirm('الأول؟'), AppDialog.alert('الثاني', { icon: 'success' })]));
  await expect(page.locator('.app-dlg')).toHaveCount(1);
  await expect(page.locator('.app-dlg-msg')).toHaveText('الأول؟');
  await page.locator('.app-dlg-ok').click();
  await expect(page.locator('.app-dlg-msg')).toHaveText('الثاني');
  await expect(page.locator('.app-dlg-cancel')).toHaveCount(0);
  await expect(page.locator('.app-dlg-ok')).toHaveText('موافق');
  await page.locator('.app-dlg-ok').click();
  expect(await answers).toEqual([true, undefined]);
  expect(seen).toEqual([]);
});

test('the home page: «reset data» asks in the app\'s window; declined, nothing is cleared', async ({ page }) => {
  const seen = noNative(page);
  await go(page, '/index.html', 'sepia');
  await page.waitForFunction(() => typeof window.resetData === 'function' && window.AppDialog);
  await page.evaluate(() => { localStorage.setItem('keepme', '1'); window.resetData(); });
  await expect(page.locator('.app-dlg.danger')).toBeVisible();
  await page.locator('.app-dlg-cancel').click();
  expect(await page.evaluate(() => localStorage.getItem('keepme'))).toBe('1');
  expect(seen).toEqual([]);
});
