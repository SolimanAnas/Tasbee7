const { chromium } = require('@playwright/test');
const fs = require('fs');

const CHROME_1194 = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const executablePath = fs.existsSync(CHROME_1194) ? CHROME_1194
  : process.env.PW_CHROMIUM && fs.existsSync(process.env.PW_CHROMIUM) ? process.env.PW_CHROMIUM : undefined;

const BASE_URL = 'http://localhost:8080';
const WARMUP_URLS = [
  '/pages/video-maker.html',
  '/pages/quran.html',
  '/pages/quran-text.html?page=2',
  '/pages/audio-new.html',
  '/pages/audio.html',
  '/pages/radio.html',
];

module.exports = async function globalSetup() {
  const start = Date.now();
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.route('**/*', (route) => {
      if (route.request().url().startsWith(BASE_URL)) {
        return route.continue();
      }
      return route.abort();
    });
    for (const path of WARMUP_URLS) {
      try {
        await page.goto(`${BASE_URL}${path}`, { waitUntil: 'load', timeout: 60000 });
      } catch {
        // Ignore warm-up failures so they never fail the test run
      }
    }
  } finally {
    await browser.close();
  }
  console.log(`warm-up: ${WARMUP_URLS.length} pages in ${Date.now() - start} ms`);
};
