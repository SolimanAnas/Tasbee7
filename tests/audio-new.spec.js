// The new version of the audio page (pages/audio-new.html) and the switch
// between it and pages/audio.html in the settings of either page.
// Audio hosts are mocked with a small local mp3.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:8080';
const MP3 = fs.readFileSync(path.join(__dirname, '..', 'assets', 'media', 'sleep-zikr', 'ar_99.mp3'));

async function mockAudioHosts(ctx, { fail = () => false } = {}) {
  await ctx.route(url => !url.href.startsWith(BASE_URL), async route => {
    const req = route.request();
    if (!/\.mp3(\?|$)/.test(req.url())) return route.abort();
    if (fail(req.url())) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(MP3.length), 'Access-Control-Allow-Origin': '*', 'Accept-Ranges': 'bytes' }, body: MP3 });
  });
}
async function openNew(page) {
  await page.goto(`${BASE_URL}/pages/audio-new.html`, { waitUntil: 'load' });
  await expect(page.locator('#surahs .row').first()).toBeVisible();
}
async function openOld(page, query = '') {
  await page.goto(`${BASE_URL}/pages/audio.html${query}`, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof appData !== 'undefined' && appData.reciters.length > 250 && window.AudioOffline && AudioOffline.ready);
}

test.beforeEach(async ({ context }) => {
  await mockAudioHosts(context);
  await context.addInitScript(() => { try { localStorage.setItem('zad_lang', 'ar'); } catch (e) {} });
});

test.describe('switching between the two versions', () => {
  test('the old page settings open the new page and remember the choice', async ({ page }) => {
    await openOld(page);
    await page.evaluate(() => openSheet('settingsSheet'));
    await expect(page.locator('#newUiRow')).toBeVisible();
    await page.click('#newUiRow');
    await page.waitForURL(/audio-new\.html/);
    expect(await page.evaluate(() => localStorage.getItem('audioUI'))).toBe('new');

    // opening audio.html again now lands on the new page…
    await page.goto(`${BASE_URL}/pages/audio.html`);
    await page.waitForURL(/audio-new\.html/);
    // …the download link included: it opens the download sheet of the new page
    await page.goto(`${BASE_URL}/pages/audio.html?download=1`);
    await page.waitForURL(/audio-new\.html\?download=1$/);
    await expect(page.locator('#offlineSheet')).toHaveJSProperty('open', true, { timeout: 15000 });
  });

  test('the new page settings go back to the old page and remember it', async ({ page }) => {
    await openNew(page);
    await page.evaluate(() => localStorage.setItem('audioUI', 'new'));   // once: an init script would set it again on every load
    await page.click('#openSettings');
    await expect(page.locator('#settings')).toHaveJSProperty('open', true);
    await page.click('#useClassic');
    await page.waitForURL(/audio\.html/);
    expect(await page.evaluate(() => localStorage.getItem('audioUI'))).toBe('classic');
    await page.goto(`${BASE_URL}/pages/audio.html`, { waitUntil: 'load' });
    expect(page.url()).toMatch(/\/pages\/audio\.html$/);   // no redirect any more
  });

  test('the last track carries over in both directions', async ({ page }) => {
    await openNew(page);
    // pick a reciter and a surah on the new page
    await page.evaluate(() => pickReciter(reciters.find(r => r.id === 'ahmed-kaseb')));
    await page.locator('#surahs .row').nth(2).click();
    await expect(page.locator('#mini')).toBeVisible();
    const url = await page.evaluate(() => localStorage.getItem('lastTrack'));
    expect(url).toContain('/003.mp3');

    await openOld(page, '?classic=1');
    expect(await page.evaluate(() => appData.reciters[selectedReciterIndex].id)).toBe('ahmed-kaseb');
    expect(await page.evaluate(() => currentJuzData[selectedJuzIndex].url)).toBe(url);

    await openNew(page);
    await expect(page.locator('#rName')).toHaveText('أحمد كاسب');
    await expect(page.locator('#resumeText')).toHaveText('تابع آل عمران');
  });

  test('stars are shared by both pages', async ({ page }) => {
    await openNew(page);
    await page.click('#star');   // Minshawi (or the first reciter) is not starred by default
    const id = await page.evaluate(() => String(R.id));
    await openOld(page, '?classic=1');
    expect(await page.evaluate(i => readFavReciters().has(i), id)).toBe(true);
  });
});

test.describe('the new page', () => {
  test('lists surahs with their type and ayah count, and plays one', async ({ page }) => {
    await openNew(page);
    await expect(page.locator('#surahs .row').first()).toHaveAttribute('aria-label', /الفاتحة، مكية، ٧ آيات/);
    await page.locator('#surahs .row').nth(1).click();
    await expect(page.locator('#surahs .row').nth(1)).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('#mTitle')).toHaveText('سورة البقرة');
    await expect(page.locator('#mPlay')).toHaveAttribute('aria-label', /سورة البقرة/);
  });

  test('a search with no match says so and can be cleared', async ({ page }) => {
    await openNew(page);
    await page.fill('#q', 'زززز');
    await expect(page.locator('#surahs .empty')).toContainText('لا توجد سورة باسم «زززز»');
    await page.click('#clearQ');
    await expect(page.locator('#q')).toBeFocused();
    await expect(page.locator('#surahs .row').first()).toBeVisible();
  });

  test('a track that fails shows a message with a retry', async ({ page, context }) => {
    await context.unrouteAll();
    await mockAudioHosts(context, { fail: () => true });
    await openNew(page);
    await page.locator('#surahs .row').first().click();
    await expect(page.locator('#err')).toBeVisible();
    await expect(page.locator('#errText')).toContainText('تعذّر تشغيل');
    await expect(page.locator('#retry')).toBeVisible();
  });

  test('the reciter list opens as a dialog, closes with Escape and gives focus back', async ({ page }) => {
    await openNew(page);
    await page.focus('#openReciters');
    await page.keyboard.press('Enter');
    await expect(page.locator('#reciters')).toHaveJSProperty('open', true);
    await page.keyboard.press('Escape');
    await expect(page.locator('#reciters')).toHaveJSProperty('open', false);
    await expect(page.locator('#openReciters')).toBeFocused();
  });

  test('only the surah list scrolls: the header and the reciter card stay in place', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openNew(page);
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1)).toBe(true);
    const topBefore = await page.$eval('#hero', e => e.getBoundingClientRect().top);
    await page.$eval('#scroller', e => { e.scrollTop = 1200; });
    expect(await page.$eval('#scroller', e => e.scrollTop)).toBeGreaterThan(0);
    expect(await page.$eval('#hero', e => e.getBoundingClientRect().top)).toBe(topBefore);
  });

  test('the list fades only at an edge with more to scroll', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openNew(page);
    await expect(page.locator('#scroller')).toHaveClass(/\bfb\b/);
    await expect(page.locator('#scroller')).not.toHaveClass(/\bft\b/);
    await page.$eval('#scroller', e => { e.scrollTop = e.scrollHeight; });
    await expect(page.locator('#scroller')).toHaveClass(/\bft\b/);
    await expect(page.locator('#scroller')).not.toHaveClass(/\bfb\b/);
  });

  test('the playing surah stays above the mini player, never under it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openNew(page);
    await page.locator('#surahs .row').nth(4).click();
    await expect(page.locator('#mini')).toBeVisible();
    const r = await page.evaluate(() => ({ list: document.getElementById('scroller').getBoundingClientRect().bottom, mini: document.getElementById('mini').getBoundingClientRect().top }));
    expect(r.list).toBeLessThanOrEqual(r.mini);
  });

  test('the reciter photo and name open the reciter list', async ({ page }) => {
    await openNew(page);
    await expect(page.locator('#openReciters')).toHaveAttribute('aria-label', /تغيير القارئ/);
    await page.click('#rPhoto');
    await expect(page.locator('#reciters')).toHaveJSProperty('open', true);
  });

  test('on a short screen narrower than the two-column layout the whole page scrolls instead', async ({ page }) => {
    await page.setViewportSize({ width: 700, height: 390 });
    await openNew(page);
    expect(await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)).toBe(true);
  });

  test('when the reciter lists cannot load, it says so and retries', async ({ page, context }) => {
    let fail = true;
    await context.route('**/json/audio-*.json', r => fail ? r.abort() : r.continue());
    await page.goto(`${BASE_URL}/pages/audio-new.html`, { waitUntil: 'load' });
    await expect(page.locator('#surahs [role=alert]')).toContainText('تعذّر تحميل قائمة القرّاء');
    await expect(page.locator('#openReciters')).toBeDisabled();
    fail = false;
    await page.click('#reload');
    await expect(page.locator('#surahs .row').first()).toBeVisible();
  });
});
