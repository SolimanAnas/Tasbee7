// Screenshots for the README: screenshots/<name>.png (phone) and <name>-tablet.png.
//
// Each page is shot the way a returning reader sees it: Arabic chosen, a location
// set (Cairo), first-visit hints dismissed, entrance animations off, no service
// worker. Phone: 412×780 at 3.5× (1442×2730). Tablet: 820×1180 at 2× (1640×2360).
//
//   npm run screenshots                         every page, dark theme
//   npm run screenshots -- --theme=light        light | dark | sepia
//   npm run screenshots -- --only=home,quran    just these names
//
// Some pages use the network (recitations, for one); HTTPS_PROXY is honoured when it
// is set, and PW_CHROMIUM names a Chromium binary to use instead of Playwright's own
// download.
const { chromium, devices } = require('playwright');
const path = require('path');
const fs = require('fs');
const http = require('http');

const arg = name => (process.argv.find(a => a.startsWith(`--${name}=`)) || '').split('=')[1];
const THEME = arg('theme') || 'dark';
const ONLY = (arg('only') || '').split(',').filter(Boolean);
if (!['dark', 'light', 'sepia'].includes(THEME)) {
  console.error(`Unknown theme "${THEME}" (dark, light or sepia).`);
  process.exit(1);
}

// A week of use for the «إنجازاتي» sheet: tasbeeh, adhkar and Quran pages a day. Runs in the
// page before its scripts (dates in the page's time zone); the keys are removed after the shot.
function sampleWeek() {
  const pad = n => String(n).padStart(2, '0');
  const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const week = [[233, 12, 4], [100, 9, 6], [341, 15, 3], [167, 11, 8], [400, 18, 5], [99, 7, 10], [264, 14, 6]];
  const log = {};
  week.forEach(([m, a, q], i) => {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (week.length - 1 - i));
    log[dayKey(d)] = { m, a, q };
  });
  const today = new Date().toDateString();
  const [m, a, q] = week[week.length - 1];
  localStorage.setItem('dhikr_log', JSON.stringify(log));
  for (const [k, v] of [['masbaha', m], ['azkar', a], ['khatma', q]]) {
    localStorage.setItem(k + '_today', String(v));
    localStorage.setItem(k + '_last_date', today);
  }
  localStorage.setItem('streakDays', '7');
  localStorage.setItem('streak_last_date', today);
  localStorage.setItem('grand_total', '5230');
}
const SAMPLE_WEEK_KEYS = ['dhikr_log', 'masbaha_today', 'masbaha_last_date', 'azkar_today', 'azkar_last_date',
  'khatma_today', 'khatma_last_date', 'streakDays', 'streak_last_date', 'grand_total'];

// Headless Chromium has no compass, so the Qibla page is fed what a phone lying flat and
// facing the Qibla from Cairo reports: alpha = 360° − magnetic heading (131° ≈ 136° true).
async function faceQibla() {
  for (let i = 0; i < 40; i++) {
    window.dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: 229, beta: 0, gamma: 0, absolute: true }));
    await new Promise(done => setTimeout(done, 50));
  }
}

// name → page. Optional, in the order they apply:
//   storage  localStorage for this shot only (removed after it)
//   init     a function run before the page's scripts; cleanup: the keys it leaves
//   css      a style added once the page has loaded
//   click    selectors to press, in order
//   act      a function run in the page after that
//   open     a function the page defines, called last (a sheet to show)
const SHOTS = [
  { name: 'home', url: '/index.html' },
  { name: 'achievements', url: '/index.html', open: 'openStatsSheet', init: sampleWeek, cleanup: SAMPLE_WEEK_KEYS },
  { name: 'downloads', url: '/index.html', open: 'openDownloadsSheet' },
  { name: 'quran', url: '/pages/quran.html' },
  { name: 'quran-text', url: '/pages/quran-text.html' },
  { name: 'audio', url: '/pages/audio.html' },
  { name: 'audio-new', url: '/pages/audio-new.html' },
  { name: 'radio', url: '/pages/radio.html' },
  {
    name: 'takrar', url: '/pages/takrar.html',
    storage: { takrarPrefs: JSON.stringify({ reciter: 'husary', rangeType: 'surah', surah: 67, ayahFrom: 1, ayahTo: 30, ayahRepeatEnabled: true, ayahRepeat: 3 }) },
  },
  { name: 'khatma', url: '/pages/khatma.html' },
  { name: 'video-maker', url: '/pages/video-maker.html', storage: { vm_settings: JSON.stringify({ surah: 94, from: 5, to: 6, bg: 'i:20.webp' }) } },
  { name: 'azkar', url: '/pages/azkar.html?type=morning' },
  { name: 'hisn', url: '/pages/hisn.html' },
  { name: 'duaa', url: '/pages/duaa.html' },
  { name: 'sleeping', url: '/pages/sleeping.html' },
  { name: 'salah', url: '/pages/salah.html' },
  { name: 'hadith-viewer', url: '/pages/hadith-viewer.html' },
  { name: 'hadith', url: '/pages/hadith.html' },
  { name: 'nawawi', url: '/pages/nawawi.html' },
  { name: 'qudsi', url: '/pages/qudsi.html' },
  { name: 'tajweed', url: '/pages/tajweed.html' },
  { name: 'nahw', url: '/pages/nahw.html' },
  { name: 'nahw-kids', url: '/pages/nahw-kids.html' },
  { name: 'books', url: '/pages/books.html' },
  { name: 'masbaha', url: '/pages/masbaha.html' },
  { name: 'thabat', url: '/pages/thabat.html' },
  // The turned dial's square layers stick out of #view-2d on a phone-wide screen (their corners
  // are transparent) and widen the page, which the capture then shows zoomed out; the shot clips
  // them, as a phone at normal zoom shows the page.
  { name: 'qibla', url: '/pages/qibla.html', css: '#view-2d { overflow: hidden; }', click: ['#start-btn'], act: faceQibla },
  { name: 'notifications', url: '/pages/notifications.html' },
  { name: 'tasmee-dashboard', url: '/pages/tasmee-dashboard.html' },
  { name: 'tasmee-review', url: '/pages/tasmee-review.html' },
  { name: 'howto', url: '/pages/howto.html' },
  { name: 'about', url: '/pages/about.html' },
].filter(s => !ONLY.length || ONLY.includes(s.name));

// Cairo: far enough from the Kaaba for the Qibla page to show a direction and a distance.
const PLACE = { latitude: 30.0444, longitude: 31.2357, name: 'القاهرة', method: 'Egypt', tz: 'Africa/Cairo' };

// localStorage a returning reader has (set only when missing, so a page's own changes stay).
const SEED = {
  zad_lang: 'ar',                                   // no first-run language sheet
  themeMode: THEME,
  prayer_lat: String(PLACE.latitude),
  prayer_lng: String(PLACE.longitude),
  current_location_name: PLACE.name,
  calcMethod: PLACE.method,
  locationAsked: '1',                               // no location step
  zad_install_snooze: String(Date.now() + 365 * 864e5),
  takrarWelcomeSeen: '1',
  zoom_hint_dismissed: '1',
  qtZoomHintDone: '1',
  qtZoomHintCount: '3',
  tpv2_marker_hint: '1',
};

const DEVICES = [
  { suffix: '', label: 'phone 412×780 @3.5×', viewport: { width: 412, height: 780 }, deviceScaleFactor: 3.5, userAgent: devices['Pixel 7'].userAgent },
  { suffix: '-tablet', label: 'tablet 820×1180 @2×', viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, userAgent: devices['Galaxy Tab S9'].userAgent },
];

// ---- Static file server ----
const ROOT = path.resolve(__dirname, '..');
const PORT = 8089;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.wasm': 'application/wasm',
  '.db': 'application/octet-stream',
  '.sqlite': 'application/octet-stream',
  '.onnx': 'application/octet-stream',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
  const filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<h1>404 Not Found</h1>');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(data);
  });
});

// Fonts ready, the pictures on screen loaded (or failed), then a moment for late layout.
async function settle(page) {
  await page.evaluate(async () => {
    try { await document.fonts.ready; } catch { /* no font API */ }
    const onScreen = [...document.images].filter(img => {
      if (img.complete) return false;
      const r = img.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight && r.width > 0;
    });
    await Promise.race([
      Promise.all(onScreen.map(img => new Promise(done => {
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
      }))),
      new Promise(done => setTimeout(done, 8000)),
    ]);
  });
  await page.waitForTimeout(1500);
}

server.listen(PORT, async () => {
  const OUT = path.join(ROOT, 'screenshots');
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  // PW_CHROMIUM: a Chromium to use when Playwright's own download is missing (as in playwright.config.js).
  const executablePath = process.env.PW_CHROMIUM && fs.existsSync(process.env.PW_CHROMIUM) ? process.env.PW_CHROMIUM : undefined;
  const browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}),
  });
  let failed = 0;

  for (const device of DEVICES) {
    console.log(`\n${device.label} — ${THEME} theme`);
    const ctx = await browser.newContext({
      viewport: device.viewport,
      deviceScaleFactor: device.deviceScaleFactor,
      userAgent: device.userAgent,
      isMobile: true,
      hasTouch: true,
      colorScheme: THEME === 'light' ? 'light' : 'dark',
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
      locale: 'ar',
      timezoneId: PLACE.tz,
      geolocation: { latitude: PLACE.latitude, longitude: PLACE.longitude },
      permissions: ['geolocation', 'accelerometer', 'gyroscope', 'magnetometer'],
    });
    await ctx.addInitScript(seed => {
      try {
        for (const [k, v] of Object.entries(seed)) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
      } catch { /* storage blocked */ }
    }, SEED);

    for (const shot of SHOTS) {
      const file = `${shot.name}${device.suffix}.png`;
      process.stdout.write(`  ${file} ... `);
      const page = await ctx.newPage();
      const leaves = [...(shot.cleanup || []), ...Object.keys(shot.storage || {})];
      try {
        if (shot.storage) {
          await page.addInitScript(s => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, shot.storage);
        }
        if (shot.init) await page.addInitScript(shot.init);
        await page.goto(`http://localhost:${PORT}${shot.url}`, { waitUntil: 'load', timeout: 45000 });
        await settle(page);
        if (shot.css) await page.addStyleTag({ content: shot.css });
        for (const selector of [].concat(shot.click || [])) {
          // Pressed once it shows; one that never shows (another device, another browser) is skipped.
          const target = page.locator(selector).first();
          const shown = await target.waitFor({ state: 'visible', timeout: 4000 }).then(() => true, () => false);
          if (shown) { await target.click(); await page.waitForTimeout(1500); }
        }
        if (shot.act) {
          await page.evaluate(shot.act);
          await page.waitForTimeout(800);
        }
        if (shot.open) {
          await page.evaluate(fn => window[fn](), shot.open);
          await page.waitForTimeout(900);
        }
        await page.screenshot({ path: path.join(OUT, file) });
        console.log('ok');
      } catch (e) {
        failed++;
        console.log(`failed: ${e.message.split('\n')[0]}`);
      }
      // What this shot stored stays out of the next pages.
      if (leaves.length) await page.evaluate(keys => keys.forEach(k => localStorage.removeItem(k)), leaves).catch(() => {});
      await page.close();
    }
    await ctx.close();
  }

  await browser.close();
  server.close();
  console.log(failed ? `\n${failed} screenshot(s) failed.` : `\nDone: ${SHOTS.length} pages × ${DEVICES.length} devices.`);
  process.exit(failed ? 1 : 0);
});
