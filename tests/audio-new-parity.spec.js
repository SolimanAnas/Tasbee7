// pages/audio-new.html: the features it shares with pages/audio.html (continuous playback with
// the floating player, settings, sleep timer, favourite surahs, shuffle, speed, Media Session,
// languages) and a layout that never moves the page itself. Audio hosts are mocked.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:8080';
const MP3 = fs.readFileSync(path.join(__dirname, '..', 'assets', 'media', 'sleep-zikr', 'ar_99.mp3'));

async function mockAudioHosts(ctx) {
  await ctx.route(url => !url.href.startsWith(BASE_URL), async route => {
    const req = route.request();
    if (!/\.mp3(\?|$)/.test(req.url())) return route.abort();
    return route.fulfill({ status: 200, headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(MP3.length), 'Access-Control-Allow-Origin': '*', 'Accept-Ranges': 'bytes' }, body: MP3 });
  });
}
async function openNew(page, lang = 'ar') {
  await page.addInitScript(l => { try { if (!sessionStorage.getItem('t-seeded')) { sessionStorage.setItem('t-seeded', '1'); localStorage.setItem('zad_lang', l); } } catch (e) {} }, lang);
  await page.goto(`${BASE_URL}/pages/audio-new.html`, { waitUntil: 'load' });
  await expect(page.locator('#surahs .row').first()).toBeVisible();
}
const pageGeometry = page => page.evaluate(() => ({
  scrollY: window.scrollY,
  fits: document.documentElement.scrollHeight <= innerHeight + 1,
  headerTop: document.querySelector('.top').getBoundingClientRect().top,
  miniBottom: document.getElementById('mini').hidden ? null : document.getElementById('mini').getBoundingClientRect().bottom,
  vh: innerHeight,
}));

test.beforeEach(async ({ context }) => { await mockAudioHosts(context); });

test.describe('layout', () => {
  test('resuming a surah in the middle of the list scrolls the list, never the page', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => { try { if (!sessionStorage.getItem('seed')) { sessionStorage.setItem('seed', '1'); localStorage.setItem('lastTrack', 'https://media.way2quran.com/abu-bakr-al-shatri/hafs-an-asim/023.mp3'); localStorage.setItem('lastReciter', 'أبو بكر الشاطري'); } } catch (e) {} });
    await openNew(page);
    await expect(page.locator('#resumeText')).toContainText('المؤمنون');
    expect(await page.$eval('#scroller', e => e.scrollTop)).toBeGreaterThan(300);
    let g = await pageGeometry(page);
    expect(g.scrollY).toBe(0);
    expect(g.fits).toBe(true);
    // playing a surah far down keeps the header and the mini player on the screen
    await page.locator('#surahs .row').nth(40).click();
    await expect(page.locator('#mini')).toBeVisible();
    g = await pageGeometry(page);
    expect(g.scrollY).toBe(0);
    expect(g.headerTop).toBeGreaterThanOrEqual(0);
    expect(g.miniBottom).toBeLessThanOrEqual(g.vh);
  });

  test('a phone shorter than the design still shows the header and the mini player', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 600 });
    await openNew(page);
    await page.locator('#surahs .row').nth(3).click();
    await expect(page.locator('#mini')).toBeVisible();
    const g = await pageGeometry(page);
    expect(g.fits).toBe(true);
    expect(g.headerTop).toBeGreaterThanOrEqual(0);
    expect(g.miniBottom).toBeLessThanOrEqual(g.vh);
  });
});

test.describe('continuous playback', () => {
  test('home opens over the player, the audio keeps going and the floating player controls it', async ({ page }) => {
    test.skip(!(await page.evaluate(() => 'navigation' in window).catch(() => true)), 'needs the Navigation API');
    await openNew(page);
    await page.locator('#surahs .row').first().click();
    await page.waitForFunction(() => document.getElementById('audio').currentTime > 0.3);
    await page.click('#homeBtn');
    await expect(page.locator('#zadFrame')).toHaveAttribute('src', /index\.html/);
    await expect(page.locator('#zadIsland')).toBeVisible();
    await expect(page.locator('#zadIsland .zi-title')).toHaveText('سورة الفاتحة');
    expect(await page.evaluate(() => !document.getElementById('audio').paused)).toBe(true);
    // the floating player pauses the recitation
    await page.click('#zadIsland .zi-play');
    expect(await page.evaluate(() => document.getElementById('audio').paused)).toBe(true);
  });

  test('a link back to audio.html inside the frame returns to this player instead of loading another', async ({ page }) => {
    await openNew(page);
    await page.locator('#surahs .row').first().click();
    await page.waitForFunction(() => document.getElementById('audio').currentTime > 0.3);
    await page.click('#homeBtn');
    await expect(page.locator('#zadFrame')).toBeVisible();
    // the player wires each page once it has loaded in the frame
    await page.waitForFunction(() => { const f = document.getElementById('zadFrame'); try { return !!(f && f.contentWindow.__zadWired); } catch (e) { return false; } });
    const frame = page.frame({ url: /index\.html/ });
    await frame.evaluate(() => { const a = document.createElement('a'); a.href = 'pages/audio.html'; document.body.appendChild(a); a.click(); });
    await expect(page.locator('#zadFrame')).toHaveCount(0);
    expect(await page.evaluate(() => !document.getElementById('audio').paused)).toBe(true);
  });

  test('the setting is shared with audio.html', async ({ page }) => {
    await openNew(page);
    await page.click('#openSettings');
    await expect(page.locator('#continuous')).toHaveAttribute('aria-checked', 'true');
    await page.click('#continuous');
    await expect(page.locator('#continuous')).toHaveAttribute('aria-checked', 'false');
    expect(await page.evaluate(() => localStorage.getItem('continuousAudio'))).toBe('false');
  });
});

test.describe('settings', () => {
  test('auto-play off: the next surah is loaded but waits', async ({ page }) => {
    await openNew(page);
    await page.click('#openSettings');
    await page.click('#autoplay');
    expect(await page.evaluate(() => localStorage.getItem('audioAutoPlay'))).toBe('false');
    await page.keyboard.press('Escape');
    await page.locator('#surahs .row').first().click();
    await page.waitForFunction(() => document.getElementById('audio').currentTime > 0.2);
    await page.evaluate(() => document.getElementById('audio').dispatchEvent(new Event('ended')));
    await expect(page.locator('#mTitle')).toHaveText('سورة البقرة');
    expect(await page.evaluate(() => document.getElementById('audio').paused)).toBe(true);
  });

  test('theme changes from the settings and is remembered', async ({ page }) => {
    await openNew(page);
    await page.click('#openSettings');
    await page.locator('#themeSeg label', { hasText: 'داكن' }).click();
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
    expect(await page.evaluate(() => localStorage.getItem('themeMode'))).toBe('dark');
  });

  test('clear data asks first, in a window that works above the open settings', async ({ page }) => {
    await openNew(page);
    await page.evaluate(() => localStorage.setItem('favorites', JSON.stringify([{ reciter: 'x', surah: '1 - سورة الفاتحة', url: 'https://example.com/1.mp3' }])));
    await page.click('#openSettings');
    await page.click('#clearRow');
    const dlg = page.locator('.app-dlg');
    await expect(dlg).toBeVisible();
    await dlg.locator('.app-dlg-cancel').click();       // usable although the settings dialog is modal
    await expect(dlg).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('favorites'))).not.toBeNull();
    await page.click('#clearRow');
    await page.locator('.app-dlg .app-dlg-ok').click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('favorites'))).toBeNull();
  });

  test('the back button closes the open sheet and stays on the page', async ({ page }) => {
    await openNew(page);
    await page.click('#openSettings');
    await expect(page.locator('#settings')).toHaveJSProperty('open', true);
    await page.goBack();
    await expect(page.locator('#settings')).toHaveJSProperty('open', false);
    expect(page.url()).toMatch(/audio-new\.html/);
  });
});

test.describe('player tools', () => {
  test('sleep timer: a preset counts down and can be cancelled', async ({ page }) => {
    await openNew(page);
    await page.locator('#surahs .row').first().click();
    await page.click('#openPlayer');
    await page.click('#tSleep');
    await expect(page.locator('#timer')).toHaveJSProperty('open', true);
    await page.click('#tmPresets [data-min="15"]');
    await expect(page.locator('#tSleep')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#sleepV')).toHaveText(/١٤:٥\d|١٥:٠٠/);
    await page.click('#openSettings').catch(() => {});
    await page.evaluate(() => openTimer(document.getElementById('openSettings')));
    await page.click('#tmCancel');
    await expect(page.locator('#tSleep')).toHaveAttribute('aria-pressed', 'false');
  });

  test('sleep timer at the end of the surah stops instead of moving on', async ({ page }) => {
    await openNew(page);
    await page.locator('#surahs .row').first().click();
    await page.waitForFunction(() => document.getElementById('audio').currentTime > 0.2);
    await page.evaluate(() => openTimer(document.getElementById('openPlayer')));
    await page.click('#tmPresets [data-end]');
    await page.evaluate(() => document.getElementById('audio').dispatchEvent(new Event('ended')));
    await expect(page.locator('#mTitle')).toHaveText('سورة الفاتحة');
  });

  test('favourite surah: the heart saves it in the list audio.html reads', async ({ page }) => {
    await openNew(page);
    await page.locator('#surahs .row').nth(1).click();
    await page.click('#openPlayer');
    await page.click('#tFav');
    await expect(page.locator('#tFav')).toHaveAttribute('aria-pressed', 'true');
    const favs = await page.evaluate(() => JSON.parse(localStorage.getItem('favorites')));
    expect(favs).toHaveLength(1);
    expect(favs[0].surah).toBe('2 - سورة البقرة');
    await page.keyboard.press('Escape');
    await page.click('#openSettings');
    await page.click('#favsRow');
    await expect(page.locator('#favList [data-play]')).toHaveCount(1);
    await page.click('#favList [data-del="0"]');
    await expect(page.locator('#favList .empty')).toBeVisible();
  });

  test('shuffle, repeat and speed', async ({ page }) => {
    await openNew(page);
    await page.locator('#surahs .row').first().click();
    await page.click('#openPlayer');
    await page.click('#tSpeed');
    expect(await page.evaluate(() => document.getElementById('audio').playbackRate)).toBe(1.25);
    await page.click('#tShuffle');
    await expect(page.locator('#tShuffle')).toHaveAttribute('aria-pressed', 'true');
    await page.click('#tRepeat');
    await page.evaluate(() => document.getElementById('audio').dispatchEvent(new Event('ended')));
    await expect(page.locator('#pTitle')).toHaveText('سورة الفاتحة');   // repeat wins over moving on
  });

  test('the lock screen / notification shows the surah and the reciter', async ({ page }) => {
    await openNew(page);
    await page.locator('#surahs .row').nth(1).click();
    const md = await page.evaluate(() => navigator.mediaSession && navigator.mediaSession.metadata && { title: navigator.mediaSession.metadata.title, artist: navigator.mediaSession.metadata.artist });
    expect(md.title).toBe('سورة البقرة');
    expect(md.artist.length).toBeGreaterThan(0);
  });

  test('the download sheet opens from the reciter card and lists the reciter', async ({ page }) => {
    await openNew(page);
    await page.click('#saveAll');
    await expect(page.locator('#offlineSheet')).toHaveJSProperty('open', true);
    await expect(page.locator('#offlineBody .offl-card')).toBeVisible();
  });
});

test.describe('languages', () => {
  test('English: left to right, translated names and counts', async ({ page }) => {
    await openNew(page, 'en');
    expect(await page.evaluate(() => document.documentElement.dir)).toBe('ltr');
    await expect(page.locator('h1')).toHaveText('Quran Audio');
    await expect(page.locator('#surahs .row').first()).toHaveAttribute('aria-label', /^Al-Fatihah, Meccan, 7 verses/);
    await expect(page.locator('#q')).toHaveAttribute('placeholder', 'Search by surah name or number');
  });

  test('switching the language repaints the page without a reload', async ({ page }) => {
    await openNew(page);
    await page.evaluate(() => I18n.setLang('tr'));
    await expect(page.locator('h1')).not.toHaveText('الاستماع للقرآن');
    await expect(page.locator('#surahs .row').first()).toHaveAttribute('aria-label', /Mekkî/);
    expect(await page.evaluate(() => document.documentElement.dir)).toBe('ltr');
  });
});
