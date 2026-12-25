const { test, expect } = require('@playwright/test');

test.use({ serviceWorkers: 'block', hasTouch: true });

async function openRadio(page, width, height) {
  await page.setViewportSize({ width, height });
  await page.addInitScript(() => {
    localStorage.setItem('themeMode', 'light');
    localStorage.setItem('zad_lang', 'ar');
  });
  await page.route(url => url.origin !== 'http://localhost:8080', route => route.abort());
  await page.goto('http://localhost:8080/pages/radio.html');
  await expect(page.locator('#nowCategory')).toHaveText('مكة');
  await page.evaluate(() => document.fonts.ready);
}

for (const [width, height] of [[320, 568], [390, 844], [430, 932]]) {
  test(`radio fits ${width}×${height} with a separate city and one title`, async ({ page }) => {
    await openRadio(page, width, height);
    await expect(page.locator('#nowStation')).toHaveText('إذاعة القرآن الكريم');
    await expect(page.locator('.sel-card')).not.toContainText('مكة');
    await expect(page.locator('.sel-card')).toBeInViewport({ ratio: 0.99 });
    await expect(page.locator('.waveform')).toHaveCount(2);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await page.locator('.sel-card').click();
    await expect(page.locator('#stationSheet')).toHaveClass(/active/);
  });
}

test('radio signal follows playback and respects the motion preference', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openRadio(page, 390, 844);
  const bar = page.locator('.waveform .bar').first();
  await expect(bar).toHaveCSS('animation-name', 'none');
  // Isolate the UI from network streams and browser autoplay policy.
  await page.evaluate(() => document.querySelector('audio').dispatchEvent(new Event('playing')));
  await expect(bar).toHaveCSS('animation-name', 'radioWave');
  await page.locator('#mandalaWrap').click();
  await expect(bar).toHaveCSS('animation-play-state', 'paused');
  await page.locator('#favBtn').click();
  await expect(page.locator('#favBtn')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#sleepBtn').click();
  await expect(page.locator('#sleepSheet')).toHaveClass(/active/);
});

test('Makkah first, Cairo uses official stream with a direct fallback', async ({ page }) => {
  await openRadio(page, 390, 844);
  const info=await page.evaluate(()=>{
    const [makkah,cairo]=allStations;
    return { names:[makkah.name,cairo.name], official:cairo.url, fallback:cairo.fallbacks[0], count:allStations.length,
      restored:stationByUrl('https://stream.radiojar.com/8s5u5tpdtwzuv')?.url };
  });
  expect(info.names[0]).toContain('مكة');
  expect(info.names[1]).toContain('القاهرة');
  expect(info.count).toBe(173);
  expect(info.official).toMatch(/^https:\/\/service\.webvideocore\.net\/.*\.m3u8$/);
  expect(info.fallback).toBe('https://radio.xecod.com/station/quran-cairo');
  expect(info.restored).toBe(info.official);
  // No external media is downloaded. The unsupported-HLS path chooses the direct relay.
  const chosen=await page.evaluate(()=>{
    const cairo=allStations[1];
    window.Hls=undefined;
    document.getElementById('hlsLib').dataset.failed='1';
    selectStation(cairo);
    return streamUrl();
  });
  expect(chosen).toBe(info.fallback);
  await page.evaluate(()=>{
    window.Hls={isSupported:()=>true};
  });
  expect(await page.evaluate(()=>streamUrl())).toBe(info.official);
});

test('retired Cairo link restores the station, favorite and recent without duplicates', async ({ page }) => {
  await page.addInitScript(()=>{
    const old={name:'إذاعة القرآن الكريم - القاهرة (بث مباشر)',url:'https://stream.radiojar.com/8s5u5tpdtwzuv'};
    const makkah={name:'إذاعة القرآن الكريم - مكة',url:'https://backup.qurango.net/radio/maher'};
    localStorage.setItem('lastStation',JSON.stringify(old));
    localStorage.setItem('favRadios',JSON.stringify([old,makkah]));
    localStorage.setItem('recentRadios',JSON.stringify([old.url,makkah.url,old.url]));
    localStorage.setItem('zad_lang','ar');
  });
  await page.route(url=>url.origin!=='http://localhost:8080',route=>route.abort());
  await page.goto('http://localhost:8080/pages/radio.html');
  await expect(page.locator('#nowCategory')).toHaveText('القاهرة');
  await expect(page.locator('#favBtn')).toHaveAttribute('aria-pressed','true');
  const restored=await page.evaluate(()=>({last:JSON.parse(localStorage.lastStation).url, favorites:listFor('fav').map(s=>s.url), recent:recents()}));
  expect(restored.last).toContain('webvideocore.net');
  expect(restored.favorites).toHaveLength(2);
  expect(restored.recent).toHaveLength(2);
  expect(restored.favorites[0]).toBe(restored.last);
  expect(restored.recent[0]).toBe(restored.last);
  await page.locator('#favBtn').click();
  expect(await page.evaluate(()=>JSON.parse(localStorage.favRadios).map(s=>s.url))).toEqual(['https://backup.qurango.net/radio/maher']);
});


test('radio JS and JSON catalogs agree and translations survive reordering', async () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const vm = require('node:vm');
  const read = rel => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const source = read('js/radio-stations.js');
  const stationRows = JSON.parse(JSON.stringify(vm.runInNewContext(source + '\nRADIO_STATIONS', {})));
  expect(stationRows).toEqual(JSON.parse(read('json/radio-01.json')).stations);
  expect(new Set(stationRows.map(st => st.name)).size).toBe(173);
  const translations = rows => {
    const sandbox = { window: {}, RADIO_STATIONS: rows };
    vm.runInNewContext(read('js/i18n/names.js'), sandbox);
    return JSON.parse(JSON.stringify(sandbox.window.I18N_NAMES.stations));
  };
  const names = translations(stationRows);
  expect(translations([...stationRows].reverse())).toEqual(names);
  expect(translations([])).toEqual(names);
  expect(Object.keys(names)).toHaveLength(173);
  for (const st of stationRows) {
    expect(names[st.name]?.en).toBeTruthy();
    expect(names[st.name]?.tr).toBeTruthy();
  }
  expect(names[stationRows[0].name].en).toBe('Holy Quran Radio – Makkah');
  expect(names[stationRows[1].name].en).toBe('Holy Quran Radio – Cairo (Live)');
  expect(names[stationRows[2].name].en).toBe('Holy Quran Radio – Sharjah');
  expect(names[stationRows.at(-1).name].en).toBe('Quran Translation – Greek');
});

for (const lang of ['ar', 'en', 'ckb', 'tr', 'ur']) {
  test(`radio: correct station identities and search in ${lang}`, async ({ page }) => {
    await openRadio(page, 390, 844);
    await page.evaluate(l => I18n.setLang(l), lang);
    const latin = lang === 'en' || lang === 'tr';
    const makkah = latin ? 'Holy Quran Radio – Makkah' : 'إذاعة القرآن الكريم - مكة';
    const cairo = latin ? 'Holy Quran Radio – Cairo (Live)' : 'إذاعة القرآن الكريم - القاهرة (بث مباشر)';
    await expect(page.locator('#nowCategory')).toHaveText(latin ? 'Makkah' : 'مكة');
    const names = await page.evaluate(() => allStations.slice(0, 2).map(displayName));
    expect(names).toEqual([makkah, cairo]);
    await page.locator('.sel-card').click();
    await page.locator('#stationSearch').fill(latin ? 'Cairo' : 'القاهرة');
    await expect(page.locator('#stationList .st-title')).toHaveText([cairo]);
    await page.locator('#stationSearch').fill(latin ? 'Makkah' : 'مكة');
    await expect(page.locator('#stationList .st-title')).toHaveText([makkah]);
  });
}
