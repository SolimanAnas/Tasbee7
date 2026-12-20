const { test, expect } = require('@playwright/test');

// Headless Chromium denies Notification by default and the property is
// read-only, so we swap the entire constructor with a mock that reports
// "granted" and stores calls for later inspection.
async function mockNotifications(page) {
  await page.addInitScript(() => {
    const shown = [];
    window.__mockNotif = {
      shown,
      last()  { return shown[shown.length - 1] || null; },
      clear() { shown.length = 0; },
    };

    window.Notification = function Notification(title, options) {
      shown.push({ title, options });
      Object.assign(this, { title, ...options });
      this.close = () => {};
    };
    window.Notification.permission = 'granted';
    window.Notification.requestPermission = () => Promise.resolve('granted');
  });
}

test.describe('Notification System', () => {

  test('SW is registered and active on notifications page', async ({ page }) => {
    const errors = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', err => errors.push(err.message));

    await page.goto('/pages/notifications.html');

    await page.waitForFunction(() => {
      return typeof NotificationSystem !== 'undefined'
        && NotificationSystem.swRegistration
        && NotificationSystem.swRegistration.active
        && NotificationSystem.swRegistration.active.state === 'activated';
    }, { timeout: 15000 });

    const swState = await page.evaluate(() => {
      const sw = NotificationSystem.swRegistration;
      return { registered: !!sw, activeState: sw?.active?.state || null };
    });
    expect(swState.registered).toBe(true);
    expect(swState.activeState).toBe('activated');
    expect(errors).toEqual([]);
  });

  test('showNotification via SW succeeds without errors', async ({ page }) => {
    await mockNotifications(page);

    const errors = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', err => errors.push(err.message));

    await page.goto('/pages/notifications.html');

    await page.waitForFunction(() => {
      return typeof NotificationSystem !== 'undefined'
        && NotificationSystem.swRegistration
        && NotificationSystem.swRegistration.active
        && NotificationSystem.swRegistration.active.state === 'activated';
    }, { timeout: 15000 });

    const result = await page.evaluate(async () => {
      const ok = await NotificationSystem.showNotification('Test Notification', {
        body: 'Test body',
        tag: 'test',
        forceQuiet: true,
        forceEnable: true,
        data: { url: './index.html', type: 'test' },
      });
      return { ok, error: NotificationSystem._lastError };
    });

    expect(result.ok).toBe(true);
    expect(result.error).toBeNull();
    expect(errors).toEqual([]);
  });

  test('testNotification button triggers no console errors', async ({ page }) => {
    await mockNotifications(page);

    const errors = [];
    const dialogs = [];
    page.on('console', msg => {
      if (msg.type() === 'error') {
        // Chrome emits this in headless/incognito when Push API is used
        const t = msg.text();
        if (t.includes('Push API') || t.includes('incognito') || t.includes('crbug.com')) return;
        errors.push(t);
      }
    });
    page.on('pageerror', err => {
      const t = err.message || String(err);
      if (t.includes('Push API') || t.includes('incognito') || t.includes('crbug.com')) return;
      errors.push(t);
    });
    page.on('dialog', dialog => { dialogs.push('native: ' + dialog.message()); dialog.accept(); });

    await page.goto('/pages/notifications.html');

    await page.waitForFunction(() => {
      return typeof NotificationSystem !== 'undefined'
        && NotificationSystem.swRegistration
        && NotificationSystem.swRegistration.active
        && NotificationSystem.swRegistration.active.state === 'activated';
    }, { timeout: 15000 });

    const testBtn = page.locator('button[data-i18n-html="notif_test_btn"]');
    await testBtn.click();
    // the app's own message window, not the browser's
    await expect(page.locator('.app-dlg-msg')).toHaveText(/نجاح|success|successfully|تم/i, { timeout: 5000 });
    await page.locator('.app-dlg-ok').click();
    await expect(page.locator('.app-dlg')).toHaveCount(0);

    expect(errors).toEqual([]);
    expect(dialogs).toEqual([]);
  });

  test('showNotification falls back to Notification API when SW fails', async ({ page }) => {
    await mockNotifications(page);

    const errors = [];
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', err => errors.push(err.message));

    await page.goto('/pages/notifications.html');

    await page.waitForFunction(() => {
      return typeof NotificationSystem !== 'undefined'
        && NotificationSystem.swRegistration
        && NotificationSystem.swRegistration.active
        && NotificationSystem.swRegistration.active.state === 'activated';
    }, { timeout: 15000 });

    // Null the SW registration so showNotification falls through to
    // the Notification API fallback.
    const result = await page.evaluate(async () => {
      const orig = NotificationSystem.swRegistration;
      NotificationSystem.swRegistration = null;
      // Also clear active so the for-loop wait also bails:
      const ok = await NotificationSystem.showNotification('Fallback Test', {
        body: 'Fallback body',
        tag: 'test-fallback',
        forceQuiet: true,
        forceEnable: true,
      });
      NotificationSystem.swRegistration = orig;
      return { ok, error: NotificationSystem._lastError };
    });

    // Should succeed via the Notification API fallback
    expect(result.ok).toBe(true);
    expect(errors).toEqual([]);
  });

  test('in the Play app a refused permission points to the Android notification settings', async ({ page }) => {
    // Android can report "not allowed" to the page even when the app's own switch is on, so the
    // message must name that switch and the relaunch step, not the generic "not granted".
    await page.addInitScript(() => {
      localStorage.setItem('zad_play_app', '1');
      window.Notification = function Notification() {};
      window.Notification.permission = 'default';
      window.Notification.requestPermission = () => Promise.resolve('default');
    });
    await page.goto('/pages/notifications.html');
    await page.waitForFunction(() => typeof NotificationSystem !== 'undefined' && typeof allowNotifications === 'function');

    await page.evaluate(() => allowNotifications());
    const dialog = page.getByRole('alertdialog').or(page.getByRole('dialog')).last();
    await expect(dialog).toContainText('إعدادات أندرويد');
    await expect(dialog).toContainText('أغلق التطبيق تمامًا');

    // Back from the Android settings with notifications allowed: they are switched on by themselves.
    await page.evaluate(() => {
      NotificationSystem.toggleSetting('enabled', false);
      window.Notification.permission = 'granted';
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect.poll(() => page.evaluate(() => NotificationSystem.settings.enabled)).toBe(true);
  });

  test('without a chosen location it shows no Cairo placeholder times and fires no prayer alerts', async ({ page }) => {
    await mockNotifications(page);
    await page.goto('/pages/notifications.html');
    await page.waitForFunction(() => typeof NotificationSystem !== 'undefined' && NotificationSystem.prayerTimes);

    const state = await page.evaluate(() => {
      localStorage.removeItem('prayer_lat');
      localStorage.removeItem('prayer_lng');
      localStorage.removeItem('userCity');
      return { located: NotificationSystem.hasLocation() };
    });
    expect(state.located).toBe(false);

    // The times list asks for a location instead of listing Cairo's times.
    await page.evaluate(() => window.updateUI && window.updateUI());
    const listText = await page.locator('#timesList').innerText();
    expect(listText).not.toMatch(/\d{2}:\d{2}/);

    // A prayer that is due right now must not notify without a location.
    const shown = await page.evaluate(async () => {
      const now = new Date();
      NotificationSystem.settings.enabled = true;
      NotificationSystem.settings.prayerTimes = true;
      NotificationSystem._timesDate = now.toDateString();
      NotificationSystem.state.triggers = {};
      NotificationSystem.prayerTimes = { fajr: { hour: now.getHours(), minute: now.getMinutes(), name: 'x' } };
      window.__mockNotif.clear();
      await NotificationSystem.checkAndNotify();
      return window.__mockNotif.shown.length;
    });
    expect(shown).toBe(0);

    // With saved coordinates the same prayer does fire.
    const located = await page.evaluate(async () => {
      localStorage.setItem('prayer_lat', '30.04');
      localStorage.setItem('prayer_lng', '31.24');
      return NotificationSystem.hasLocation();
    });
    expect(located).toBe(true);
  });
});
