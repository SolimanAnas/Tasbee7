// Starred (favourite) reciters in the reciter list of pages/audio.html:
// starred reciters come first, nine are starred until the listener changes
// something, and a set of reciters sits right after «محمود علي البنا».
const { test, expect } = require('@playwright/test');

const BASE_URL = 'http://localhost:8080';
const DEFAULTS = ['minshawi_new', 'ahmed-kaseb', 'haitham-al-dukhin', 'muhammad-abadh', 'ahmed-al-nafis', '219', 'islam-sobhi', 'abdul-rahman-musaad', '231'];

async function openPage(page) {
  await page.addInitScript(() => { try { localStorage.setItem('zad_lang', 'ar'); } catch (e) {} });
  await page.goto(`${BASE_URL}/pages/audio.html`, { waitUntil: 'load' });
  // AudioOffline.init runs after the lists are loaded and ordered
  await page.waitForFunction(() => window.AudioOffline && AudioOffline.ready && typeof appData !== 'undefined' && appData.reciters.length > 250);
}
const rowNames = page => page.$$eval('#selectionList .selection-item .sel-title', els => els.map(e => e.textContent));
const rowIds = page => page.evaluate(() => {
  // reciter ids in the order of the open list (rows carry the display name)
  const byName = new Map(appData.reciters.map((r, i) => [reciterDisplay(r), String(r.id)]));
  return [...document.querySelectorAll('#selectionList .selection-item .sel-title')].map(e => byName.get(e.textContent));
});

test.describe('favourite reciters', () => {
  test('the nine default favourites are first and starred', async ({ page }) => {
    await openPage(page);
    await page.evaluate(() => openReciterSheet());
    const ids = await rowIds(page);
    expect(new Set(ids.slice(0, DEFAULTS.length))).toEqual(new Set(DEFAULTS));
    await expect(page.locator('#selectionList .sel-fav.on')).toHaveCount(DEFAULTS.length);
    expect(await page.evaluate(() => localStorage.getItem('favReciters'))).toBeNull();   // defaults need no storage
  });

  test('unstarring and starring re-sorts the list and survives a reload', async ({ page }) => {
    await openPage(page);
    await page.evaluate(() => openReciterSheet());
    const firstId = (await rowIds(page))[0];
    await page.locator('#selectionList .selection-item').first().locator('.sel-fav').click();
    await expect(page.locator('#selectionList .sel-fav.on')).toHaveCount(DEFAULTS.length - 1);
    expect(await rowIds(page)).not.toContain(undefined);
    expect((await rowIds(page)).slice(0, DEFAULTS.length - 1)).not.toContain(firstId);

    await page.fill('#reciterSearchInput', 'الشريم');
    await page.locator('#selectionList .selection-item').first().locator('.sel-fav').click();
    await page.fill('#reciterSearchInput', '');
    await expect(page.locator('#selectionList .sel-fav.on')).toHaveCount(DEFAULTS.length);

    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.AudioOffline && AudioOffline.ready && appData.reciters.length > 250);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('favReciters')));
    expect(stored).toContain('shuraim');
    expect(stored).not.toContain(firstId);
    await page.evaluate(() => openReciterSheet());
    await expect(page.locator('#selectionList .sel-fav.on')).toHaveCount(DEFAULTS.length);
  });

  test('tapping the star does not pick the reciter; tapping the row does', async ({ page }) => {
    await openPage(page);
    await page.evaluate(() => openReciterSheet());
    const before = await page.evaluate(() => selectedReciterIndex);
    await page.locator('#selectionList .selection-item').nth(2).locator('.sel-fav').click();
    await expect(page.locator('#selectionSheet')).toHaveClass(/active/);
    expect(await page.evaluate(() => selectedReciterIndex)).toBe(before);
    await page.locator('#selectionList .selection-item').nth(2).locator('.sel-title').click();
    await expect(page.locator('#selectionSheet')).not.toHaveClass(/active/);
  });

  test('with no stars the list is back in its own order', async ({ page }) => {
    await page.addInitScript(() => { try { localStorage.setItem('favReciters', '[]'); } catch (e) {} });
    await openPage(page);
    await page.evaluate(() => openReciterSheet());
    await expect(page.locator('#selectionList .sel-fav.on')).toHaveCount(0);
    // by display name: two reciters share a name, so ids can't be told apart from the rows
    expect(await rowNames(page)).toEqual(await page.evaluate(() => appData.reciters.map(r => reciterDisplay(r))));
  });
});

test.describe('reciter order', () => {
  test('the moved reciters follow «محمود علي البنا» in the requested order', async ({ page }) => {
    await openPage(page);
    const ids = await page.evaluate(() => appData.reciters.map(r => String(r.id)));
    const at = ids.indexOf('banna_murattal');
    const want = ['immas-of-al-masjed-al-haram', "imams-of-the-prophet's-masjid", 'ahmed-nasr', 'muhammad-abadh', '76', 'abu-bakr-al-shatri', 'ahmed-al-nafis', '254', 'ahmed-bin-talib-hamid', '21136', '21181', '21188', '217', '219', '67', '64', '81', 'ghamdi', 'dosari', '221_alt', '240', 'mansour-al-salmi', '264', '286', '46'];
    expect(ids.slice(at + 1, at + 1 + want.length)).toEqual(want);
    expect(new Set(ids).size).toBe(ids.length);   // nobody listed twice
  });

  test('«عبد الرحمن مسعد» has full surahs and numbered «ما تيسر» clips', async ({ page }) => {
    await openPage(page);
    const r = await page.evaluate(() => appData.reciters.find(x => x.id === 'abdul-rahman-musaad'));
    expect(r.items).toHaveLength(48);
    expect(r.items.map(i => i.name)).toContain('2 - ما تيسر من سورة البقرة (2)');
    expect(r.items.map(i => i.name)).toContain('114 - سورة الناس');
  });
});
