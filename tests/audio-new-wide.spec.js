// pages/audio-new.html on wide screens (tablets, car screens, desktop, a phone held sideways):
// two columns, the reciter and what is playing beside the surah list; nothing moves the page.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:8080';
const MP3 = fs.readFileSync(path.join(__dirname, '..', 'assets', 'media', 'sleep-zikr', 'ar_99.mp3'));

test.beforeEach(async ({ context }) => {
  await context.route(url => !url.href.startsWith(BASE_URL), route => {
    if (!/\.mp3(\?|$)/.test(route.request().url())) return route.abort();
    return route.fulfill({ status: 200, headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(MP3.length), 'Access-Control-Allow-Origin': '*' }, body: MP3 });
  });
});
async function open(page, lang = 'ar') {
  await page.addInitScript(l => { try { if (!sessionStorage.getItem('w-seeded')) { sessionStorage.setItem('w-seeded', '1'); localStorage.setItem('zad_lang', l); } } catch { /* storage blocked */ } }, lang);
  await page.goto(`${BASE_URL}/pages/audio-new.html`, { waitUntil: 'load' });
  await expect(page.locator('#surahs .row').first()).toBeVisible();
}
const box = (page, sel) => page.$eval(sel, e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; });

for (const [w, h, what] of [[800, 480, 'car screen'], [844, 390, 'phone held sideways'], [1024, 600, 'tablet, landscape'], [768, 1024, 'tablet, upright'], [1280, 800, 'large tablet']]) {
  test(`${what} (${w}×${h}): two columns, the list scrolls on its own, nothing leaves the screen`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await open(page);
    await page.locator('#surahs .row').nth(10).click();
    await expect(page.locator('#mini')).toBeVisible();
    expect(await page.evaluate(() => document.getElementById('mini').parentElement.id)).toBe('colA');
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    const hero = await box(page, '#hero'), list = await box(page, '.listbox'), mini = await box(page, '#mini'), top = await box(page, '.top');
    expect(hero.l).toBeGreaterThanOrEqual(list.r - 1);          // right to left: the reciter on the right
    expect(top.t).toBeGreaterThanOrEqual(0);
    expect(mini.b).toBeLessThanOrEqual(h);
    expect(list.b).toBeLessThanOrEqual(h);
    expect(await page.$eval('#scroller', e => e.scrollHeight > e.clientHeight)).toBe(true);
    await expect(page.locator('#mPrev')).toBeVisible();
  });
}

test('left to right in English: the reciter on the left', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await open(page, 'en');
  const hero = await box(page, '#hero'), list = await box(page, '.listbox');
  expect(hero.r).toBeLessThanOrEqual(list.l + 1);
});

test('the full player fits a car screen in two columns', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 480 });
  await open(page);
  await page.locator('#surahs .row').first().click();
  await page.click('#openPlayer');
  await expect(page.locator('#player')).toHaveJSProperty('open', true);
  const d = await box(page, '#player'), ttl = await box(page, '#player .ttl'), tools = await box(page, '#player .tools');
  expect(d.t).toBeGreaterThanOrEqual(0);
  expect(d.b).toBeLessThanOrEqual(480);
  expect(tools.r).toBeLessThanOrEqual(ttl.l + 1);              // side by side, not stacked
  expect(await page.$eval('#player .dlg-b', e => e.scrollHeight <= e.clientHeight + 1)).toBe(true);
});

test('turning a tablet moves the mini player between the layouts', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 960 });
  await open(page);
  await page.locator('#surahs .row').first().click();
  expect(await page.evaluate(() => document.getElementById('mini').parentElement.id)).toBe('wrap');
  await expect(page.locator('#mPrev')).toBeHidden();
  await page.setViewportSize({ width: 960, height: 600 });
  await expect.poll(() => page.evaluate(() => document.getElementById('mini').parentElement.id)).toBe('colA');
  await expect(page.locator('#mPrev')).toBeVisible();
  await page.setViewportSize({ width: 600, height: 960 });
  await expect.poll(() => page.evaluate(() => document.getElementById('mini').parentElement.id)).toBe('wrap');
});
