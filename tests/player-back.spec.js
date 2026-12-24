// Android Back on the audio and radio players: the sound goes on, with the floating player over
// the page the user goes back to (js/native-back.js + js/continuous-player.js).
const { test, expect } = require('@playwright/test');

function wav(seconds) {
  const n = 8000 * seconds, b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28);
  b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}
const SOUND = wav(60);

test.use({ serviceWorkers: 'block', viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true,
  launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } });

const PLAYERS = [
  ['audio.html', '#mainPlayBtn', 'classic'],
  ['audio-new.html', '#surahs .row', 'new'],
  ['radio.html', '#playBtn', 'classic'],
];

async function openPlayer(page, [file, , ui], soundDelay = 0) {
  await page.addInitScript(audioUI => {
    localStorage.setItem('zad_lang', 'ar');
    localStorage.setItem('audioUI', audioUI);
    const app = {
      addListener: async (name, handler) => {
        if (name === 'backButton') window.fireNativeBack = () => handler({ canGoBack: history.length > 1 });
        return { remove: async () => {} };
      },
      exitApp: async () => { window.nativeExitCalls = (window.nativeExitCalls || 0) + 1; },
    };
    window.Capacitor = { getPlatform: () => 'android', isNativePlatform: () => true, Plugins: { App: app }, registerPlugin: name => name === 'App' ? app : {} };
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { window.testAudio = this; return play.apply(this, arguments); };
  }, ui);
  await page.route(url => url.origin !== 'http://localhost:8080', async route => {
    if (route.request().resourceType() !== 'media') return route.abort();
    if (soundDelay) await new Promise(resolve => setTimeout(resolve, soundDelay));
    return route.fulfill({ contentType: 'audio/wav', body: SOUND }).catch(() => {});
  });
  await page.goto('/index.html', { waitUntil: 'domcontentloaded' });
  await page.evaluate(f => { location.href = '/pages/' + f; }, file);
  await expect(page).toHaveURL(new RegExp(file.replace('.', '\\.')));
  await expect.poll(() => page.evaluate(() => !!window.fireNativeBack && !!window.ZadShell)).toBe(true);
  // the play button does nothing until the page has chosen its first surah
  if (file === 'audio.html') await expect.poll(() => page.evaluate(() => !!document.getElementById('audio').getAttribute('src')), { timeout: 15000 }).toBe(true);
}
const back = page => page.evaluate(() => window.fireNativeBack());
const sounding = page => page.evaluate(() => !!window.testAudio && !window.testAudio.paused);
async function expectFloating(page) {
  await expect(page.locator('#zadFrame')).toBeVisible();
  await expect(page.locator('#zadIsland')).toBeVisible();
  await page.waitForFunction(() => {
    const w = document.getElementById('zadFrame')?.contentWindow;
    return !!w?.__zadWired && typeof w.openExitModal === 'function';
  });
  expect(await sounding(page)).toBe(true);
}

for (const player of PLAYERS) {
  const [file, button] = player;
  test(`${file}: every Back keeps the sound, and home asks before exiting`, async ({ page }) => {
    await openPlayer(page, player);
    await page.locator(button).first().click();
    await expect.poll(() => page.evaluate(() => window.testAudio?.currentTime || 0)).toBeGreaterThan(0.2);
    await expect.poll(() => page.evaluate(() => history.state?.zad)).toBe(1);
    await back(page);
    await expectFloating(page);

    // Back at home asks, Back again cancels; the player keeps going.
    const exit = page.frameLocator('#zadFrame').locator('#exitOverlay');
    await back(page);
    await expect(exit).toHaveClass(/active/);
    await back(page);
    await expect(exit).not.toHaveClass(/active/);
    expect(await sounding(page)).toBe(true);

    // To the player through the floating player, and Back again: still playing.
    await page.locator('#zadIsland .zi-open').click();
    await expect(page.locator('#zadFrame')).toHaveCount(0);
    await back(page);
    await expectFloating(page);

    await back(page);
    await expect(exit).toHaveClass(/active/);
    await page.evaluate(() => document.getElementById('zadFrame').contentWindow.confirmExit());
    await expect.poll(() => page.evaluate(() => window.nativeExitCalls || 0)).toBe(1);
  });

  test(`${file}: Back while the sound is still loading does not cut it`, async ({ page }) => {
    await openPlayer(page, player, 1500);
    await page.locator(button).first().click();
    await expect.poll(() => sounding(page)).toBe(true);
    await back(page);
    await expectFloating(page);
    await expect.poll(() => page.evaluate(() => window.testAudio.currentTime)).toBeGreaterThan(0.2);
  });

  test(`${file}: Back leaves as before when nothing was played`, async ({ page }) => {
    await openPlayer(page, player);
    await back(page);
    await expect(page).toHaveURL(/\/index\.html$/);
  });
}
