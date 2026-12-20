const { defineConfig } = require('@playwright/test');
const fs = require('fs');

// Use pre-installed browser if the default revision isn't available
const CHROME_1194 = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const executablePath = fs.existsSync(CHROME_1194) ? CHROME_1194
  : process.env.PW_CHROMIUM && fs.existsSync(process.env.PW_CHROMIUM) ? process.env.PW_CHROMIUM : undefined;

module.exports = defineConfig({
  testDir: './tests',
  testIgnore: '**/node/**',        // plain Node unit tests: npm run test:unit
  // warms the heaviest pages once so the first tests of each worker do not stall
  globalSetup: require.resolve('./tests/global-setup.js'),
  timeout: 30000,
  // Playwright defaults to half the CPU cores. On a 32-thread machine that is 16
  // browsers against one static server, and about two thirds of the suite times out.
  // Four workers finish the suite in minutes. Override with PW_WORKERS=n.
  workers: Number(process.env.PW_WORKERS) || 4,
  // Retry an intermittent failure once; Playwright still reports a recovered test as flaky.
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
