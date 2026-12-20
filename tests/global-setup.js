const { chromium } = require('@playwright/test');
const WARMUP_URLS = [
  '/pages/video-maker.html',
  '/pages/quran.html',
  '/pages/quran-text.html?page=2',
  '/pages/audio-new.html',
  '/pages/audio.html',
  '/pages/radio.html',
];

module.exports = async function globalSetup(config) {
  const start = Date.now();
  const [project] = config.projects;
  if (!project?.use.baseURL) return;
  const base = new URL(project.use.baseURL);
  let browser;
  let loaded = 0;
  try {
    browser = await chromium.launch({ ...project.use.launchOptions, timeout: 5000 });
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.route('**/*', (route) =>
      new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort()
    );
    for (const path of WARMUP_URLS) {
      const remaining = 10000 - (Date.now() - start);
      if (remaining <= 0) break;
      try {
        const response = await page.goto(new URL(path, base).href, {
          waitUntil: 'load',
          timeout: Math.min(2000, remaining),
        });
        if (response?.ok()) loaded++;
      } catch {
        // Warm-up is optional; the suite still checks these pages.
      }
    }
  } catch (error) {
    console.warn('Playwright warm-up unavailable:', error.message);
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
  console.log(`warm-up: ${loaded}/${WARMUP_URLS.length} pages in ${Date.now() - start} ms`);
};
