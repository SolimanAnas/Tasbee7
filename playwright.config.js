const { defineConfig } = require('@playwright/test');
const fs = require('fs');

// Use pre-installed browser if the default revision isn't available
const CHROME_1194 = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const executablePath = fs.existsSync(CHROME_1194) ? CHROME_1194
  : process.env.PW_CHROMIUM && fs.existsSync(process.env.PW_CHROMIUM) ? process.env.PW_CHROMIUM : undefined;

module.exports = defineConfig({
  testDir: './tests',
  testIgnore: '**/node/**',        // plain Node unit tests: npm run test:unit
  timeout: 30000,
  // Playwright defaults to half the CPU cores. On a 32-thread machine that is 16
  // browsers against one static server, and about two thirds of the suite times out.
  // Four workers finish the suite in minutes. Override with PW_WORKERS=n.
  workers: Number(process.env.PW_WORKERS) || 4,
  // A heavy page (video maker, Quran) now and then stalls on its `load` event for the whole
  // 30 s while four browsers share one static server, then passes when run alone. One retry
  // absorbs that; a test that needed it is reported as "flaky", so it is not hidden.
  retries: 1,
  use: {
    headless: true,
    baseURL: 'http://localhost:8080',
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  webServer: {
    command: 'node tests/server.js',
    port: 8080,
    reuseExistingServer: !process.env.CI,
    timeout: 10000,
  },
});
