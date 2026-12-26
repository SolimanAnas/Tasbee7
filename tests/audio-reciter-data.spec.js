// Reciter data (json/audio-0*.json): no duplicate reciters, every photo exists, and what a
// listener kept under a merged duplicate (stars, last track, favourite surahs, downloads)
// moves to the entry that stays (js/reciter-prefs.js MERGED / MOVED).
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:8080';
const ROOT = path.join(__dirname, '..');
const RECITERS = ['audio-01.json', 'audio-02.json'].flatMap(f => JSON.parse(fs.readFileSync(path.join(ROOT, 'json', f), 'utf8')).reciters);
const MP3 = fs.readFileSync(path.join(ROOT, 'assets', 'media', 'sleep-zikr', 'ar_99.mp3'));
const norm = s => String(s).replace(/\(.*?\)/g, '').replace(/[ً-ْٰـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, '');
const variant = s => ((/\((.*?)\)/.exec(s) || [])[1] || '');

test.describe('reciter data', () => {
  test('no two reciters share a name (same variant) or a source', () => {
    const names = new Map(), sources = new Map();
    for (const r of RECITERS) {
      const k = norm(r.name) + '|' + variant(r.name);
      expect(names.get(k), `«${r.name}» is listed twice (${names.get(k)} and ${r.id})`).toBeUndefined();
      names.set(k, r.id);
      if (r.type === 'surah') {
        expect(sources.get(r.baseUrl), `${r.baseUrl} is used twice`).toBeUndefined();
        sources.set(r.baseUrl, r.id);
      }
    }
  });

  test('ids are unique and the merged duplicates are gone', () => {
    const ids = RECITERS.map(r => String(r.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const gone of ['92', '220', '245']) expect(ids).not.toContain(gone);
    for (const kept of ['dosari', '9', 'mansour-al-salmi']) expect(ids).toContain(kept);
  });

  test('Hazza Al-Balushi exposes only the 91 surahs published by MP3Quran', () => {
    const reciter = RECITERS.find(r => r.id === '231');
    expect(reciter).toMatchObject({
      name: 'هزاع البلوشي',
      englishName: 'Hazza Al-Balushi',
      type: 'surah',
      baseUrl: 'https://cdn.mp3quran.net/audio/hazza-balushi/r1/',
      missing: [2, 3, 4, 5, 7, 9, 10, 11, 16, 23, 24, 26, 27, 28, 33, 48, 58, 59, 60, 62, 64, 65, 66],
    });
    expect(Array.from({ length: 114 }, (_, i) => i + 1).filter(n => !reciter.missing.includes(n))).toHaveLength(91);
  });

  test('Abdelaziz Suhaim uses the 16 published Warsh surahs, not a full mushaf', () => {
    const reciter = RECITERS.find(r => r.id === '307');
    expect(reciter).toMatchObject({
      name: 'عبدالعزيز سحيم (رواية ورش)',
      englishName: 'Abdelaziz Suhaim (Warsh)',
      type: 'surah',
      baseUrl: 'https://cdn.mp3quran.net/audio/abdelaziz-sheim/r1/',
    });
    expect(Array.from({ length: 114 }, (_, i) => i + 1).filter(n => !reciter.missing.includes(n))).toEqual([1,18,19,31,49,50,51,55,56,66,67,72,75,87,89,112]);
  });

  test('the eight additional reciters expose their published recitations with accurate styles', () => {
    const expected = [
      {
        "id": "12",
        "name": "إدريس أبكر",
        "baseUrl": "https://cdn.mp3quran.net/audio/idrees-abkar/r1/",
        "missing": []
      },
      {
        "id": "225",
        "name": "عبدالرحمن العوسي",
        "baseUrl": "https://cdn.mp3quran.net/audio/abdulrahman-oosi/r1/",
        "missing": []
      },
      {
        "id": "21201",
        "name": "عاصم اللحيدان",
        "baseUrl": "https://cdn.mp3quran.net/audio/asim-luhaidan/r1/",
        "missing": []
      },
      {
        "id": "21203",
        "name": "أيمن رشدي سويد (المصحف المعلم)",
        "baseUrl": "https://cdn.mp3quran.net/audio/ayman-rushdi-swaid/r1/",
        "missing": []
      },
      {
        "id": "278",
        "name": "أحمد عيسى المعصراوي",
        "baseUrl": "https://cdn.mp3quran.net/audio/ahmad-masarawi/r1/",
        "missing": []
      },
      {
        "id": "301",
        "name": "فيصل الهاجري",
        "baseUrl": "https://cdn.mp3quran.net/audio/faisal-hajri/r1/",
        "missing": []
      },
      {
        "id": "162",
        "name": "حسين آل الشيخ",
        "baseUrl": "https://cdn.mp3quran.net/audio/hussain-sheikh/r1/",
        "missing": [
          18,
          27,
          28,
          33,
          84
        ]
      },
      {
        "id": "305",
        "name": "هشام الهراز (رواية ورش)",
        "baseUrl": "https://cdn.mp3quran.net/audio/hicham-lharraz/r1/",
        "missing": [
          33
        ]
      }
    ];
    for (const entry of expected) {
      const reciter = RECITERS.find(r => r.id === entry.id);
      expect(reciter).toMatchObject({ name: entry.name, type: 'surah', baseUrl: entry.baseUrl });
      expect(reciter.missing || []).toEqual(entry.missing);
    }
  });

  test('every photo in the data exists', () => {
    for (const r of RECITERS.filter(x => x.photo)) {
      expect(fs.existsSync(path.join(ROOT, r.photo)), `${r.id}: ${r.photo}`).toBe(true);
    }
  });
});

test.describe('merged reciters', () => {
  test.beforeEach(async ({ context }) => {
    await context.route(url => !url.href.startsWith(BASE_URL), route => {
      if (!/\.mp3(\?|$)/.test(route.request().url())) return route.abort();
      return route.fulfill({ status: 200, headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': String(MP3.length), 'Access-Control-Allow-Origin': '*' }, body: MP3 });
    });
  });

  test('stars, last track and favourite surahs move to the kept entry', async ({ page }) => {
    await page.addInitScript(() => {
      try {
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('zad_lang', 'ar');
        localStorage.setItem('favReciters', JSON.stringify(['92', '245']));
        localStorage.setItem('lastTrack', 'https://server14.mp3quran.net/mansor/018.mp3');
        localStorage.setItem('lastReciter', 'منصور السالمي');
        localStorage.setItem('favorites', JSON.stringify([{ reciter: 'أحمد نعينع - مرتل', surah: '36 - سورة يس', url: 'https://server11.mp3quran.net/ahmad_nu/036.mp3' }]));
      } catch { /* storage blocked */ }
    });
    await page.goto(`${BASE_URL}/pages/audio-new.html`, { waitUntil: 'load' });
    await expect(page.locator('#surahs .row').first()).toBeVisible();
    await expect(page.locator('#rName')).toHaveText('منصور السالمي');
    await expect(page.locator('#resumeText')).toHaveText('تابع الكهف');
    expect(await page.evaluate(() => localStorage.getItem('lastTrack'))).toBe('https://media.way2quran.com/mansour-al-salmi/hafs-an-asim/018.mp3');
    expect(await page.evaluate(() => [...ReciterPrefs.readFav()].sort())).toEqual(['dosari', 'mansour-al-salmi']);
    // the favourite saved under the removed «أحمد نعينع - مرتل» plays under «أحمد نعينع»
    await page.click('#openSettings');
    await page.click('#favsRow');
    await page.click('#favList [data-play="0"]');
    await expect(page.locator('#rName')).toHaveText('أحمد نعينع');
    await expect(page.locator('#mTitle')).toHaveText('سورة يس');
  });

  test('surahs saved for offline listening move to the kept entry', async ({ page }) => {
    await page.goto(`${BASE_URL}/pages/audio-new.html`, { waitUntil: 'load' });
    await page.evaluate(async () => {
      const c = await caches.open('quran-audio-offline-v1');
      await c.put('https://server14.mp3quran.net/mansor/001.mp3', new Response(new Blob([new Uint8Array(64)]), { headers: { 'Content-Type': 'audio/mpeg' } }));
      localStorage.setItem('audioOfflineIndex', JSON.stringify({ 245: { name: 'منصور السالمي', saved: 1, total: 114, bytes: 64, updated: 1 } }));
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.AudioOffline && AudioOffline.ready);
    const st = await page.evaluate(async () => {
      const c = await caches.open('quran-audio-offline-v1');
      const keys = (await c.keys()).map(k => k.url);
      return { keys, idx: Object.keys(JSON.parse(localStorage.getItem('audioOfflineIndex') || '{}')) };
    });
    expect(st.keys).toContain('https://media.way2quran.com/mansour-al-salmi/hafs-an-asim/001.mp3');
    expect(st.keys).not.toContain('https://server14.mp3quran.net/mansor/001.mp3');
    expect(st.idx).toEqual(['mansour-al-salmi']);
  });
});

test.describe('Hazza Al-Balushi in both audio layouts', () => {
  test.beforeEach(async ({ context }) => {
    await context.route(url => !url.href.startsWith(BASE_URL), route => {
      if (!/\.mp3(\?|$)/.test(route.request().url())) return route.abort();
      return route.fulfill({ status: 200, headers: { 'Content-Type': 'audio/mpeg', 'Access-Control-Allow-Origin': '*' }, body: MP3 });
    });
  });

  test('new layout finds Hazza by English name and lists the published surahs', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('zad_lang', 'ar'));
    await page.goto(`${BASE_URL}/pages/audio-new.html`);
    await expect(page.locator('#openReciters')).toBeEnabled();
    await page.click('#openReciters');
    await page.fill('#rq', 'Hazza');
    const pick = page.locator('#rl .pick');
    await expect(pick).toHaveCount(1);
    await expect(pick).toContainText('هزاع البلوشي');
    await expect(page.locator('#rl .star')).toHaveAttribute('aria-pressed', 'true');
    await pick.click();
    await expect(page.locator('#rName')).toHaveText('هزاع البلوشي');
    await expect(page.locator('#surahs .row')).toHaveCount(91);
    await expect(page.locator('#surahs .row .num').first()).toHaveText('١');
    await expect(page.locator('#surahs .row .num').last()).toHaveText('١١٤');
  });

  test('classic layout finds Hazza by Arabic name and omits unavailable surahs', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('zad_lang', 'ar'));
    await page.goto(`${BASE_URL}/pages/audio.html?classic=1`);
    await expect(page.locator('#nowReciter')).not.toHaveText('—');
    await page.locator('#reciterSelectBtn').click();
    await page.fill('#reciterSearchInput', 'هزاع البلوشي');
    const pick = page.locator('#selectionList .selection-item');
    await expect(pick).toHaveCount(1);
    await expect(pick).toContainText('هزاع البلوشي');
    await pick.click();
    await expect(page.locator('#nowReciter')).toHaveText('هزاع البلوشي');
    await page.locator('#juzSelectBtn').click();
    await expect(page.locator('#selectionList .selection-item')).toHaveCount(91);
    await expect(page.locator('#selectionList .sel-num').first()).toHaveText('1');
    await expect(page.locator('#selectionList .sel-num').last()).toHaveText('114');
  });
});
