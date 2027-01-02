const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");

async function fakeAndroid(page, registerOnly = false) {
  await page.addInitScript(
    ({ registerOnly }) => {
      localStorage.setItem("zad_lang", "ar");
      const app = {
        addListener: async (name, handler) => {
          if (name === "backButton") {
            window.nativeBackRegistrations =
              (window.nativeBackRegistrations || 0) + 1;
            window.fireNativeBack = (canGoBack) => handler({ canGoBack });
          }
          return { remove: async () => {} };
        },
        exitApp: async () => {
          window.nativeExitCalls = (window.nativeExitCalls || 0) + 1;
        },
      };
      window.Capacitor = {
        getPlatform: () => "android",
        isNativePlatform: () => true,
        Plugins: registerOnly ? {} : { App: app },
        registerPlugin: (name) => (name === "App" ? app : {}),
      };
    },
    { registerOnly },
  );
}

test.describe("Capacitor hardware Back", () => {
  test.use({
    serviceWorkers: "block",
    viewport: { width: 412, height: 860 },
    hasTouch: true,
    isMobile: true,
  });
  test("all public app routes load the shared native-back bootstrap", () => {
    const root = path.resolve(__dirname, "..");
    const pages = fs
      .readdirSync(path.join(root, "pages"))
      .filter((f) => f.endsWith(".html"));
    for (const file of ["index.html", ...pages.map((f) => "pages/" + f)]) {
      expect(fs.readFileSync(path.join(root, file), "utf8"), file).toContain(
        "js/net-status.js",
      );
    }
  });

  for (const file of ["about.html", "books.html", "quran-text.html"]) {
    test(`direct ${file} has a Back listener and returns home without exiting`, async ({
      page,
    }) => {
      await fakeAndroid(page, file === "about.html");
      await page.goto("/pages/" + file, { waitUntil: "domcontentloaded" });
      await expect
        .poll(() => page.evaluate(() => window.nativeBackRegistrations || 0))
        .toBeGreaterThan(0);
      await page.evaluate(() => window.fireNativeBack(false));
      await expect(page).toHaveURL(/\/index\.html$/);
      expect(await page.evaluate(() => window.nativeExitCalls || 0)).toBe(0);
    });
  }

  for (const file of ["about.html", "tasmee-dashboard.html"]) {
    test(`in-app back arrow in direct ${file} returns home`, async ({
      page,
    }) => {
      await fakeAndroid(page);
      await page.goto("/pages/" + file, { waitUntil: "domcontentloaded" });
      await expect
        .poll(() => page.evaluate(() => window.nativeBackRegistrations || 0))
        .toBeGreaterThan(0);
      await page.locator(".back-btn").first().click();
      await expect(page).toHaveURL(/\/index\.html$/);
      expect(await page.evaluate(() => window.nativeExitCalls || 0)).toBe(0);
    });
  }

  test("Back still works after Capacitor drops the listeners while the page loads", async ({
    page,
  }) => {
    // Bridge.reset() runs on "page started", which can follow the page's own subscription.
    await page.addInitScript(() => {
      localStorage.setItem("zad_lang", "ar");
      const listeners = new Set();
      const app = {
        addListener: async (name, handler) => {
          if (name !== "backButton") return { remove: async () => {} };
          listeners.add(handler);
          window.nativeBackRegistrations =
            (window.nativeBackRegistrations || 0) + 1;
          return {
            remove: async () => {
              listeners.delete(handler);
            },
          };
        },
        exitApp: async () => {},
      };
      window.dropNativeListeners = () => listeners.clear();
      window.pressBack = () => {
        const live = [...listeners];
        live.forEach((run) => run({ canGoBack: false }));
        return live.length;
      };
      window.Capacitor = {
        getPlatform: () => "android",
        isNativePlatform: () => true,
        Plugins: { App: app },
        registerPlugin: () => app,
      };
    });
    await page.goto("/index.html", { waitUntil: "domcontentloaded" });
    await expect
      .poll(() => page.evaluate(() => window.nativeBackRegistrations || 0))
      .toBeGreaterThan(0);
    await page.evaluate(() => window.dropNativeListeners());
    await expect
      .poll(() => page.evaluate(() => window.nativeBackRegistrations), {
        timeout: 10000,
      })
      .toBe(3);
    // one live subscription, so one press acts once: it opens the exit question and leaves it open
    await expect.poll(() => page.evaluate(() => window.pressBack())).toBe(1);
    await expect(page.locator("#exitOverlay")).toHaveClass(/active/);
  });

  test("home closes sheets, Back cancels exit, explicit confirmation exits", async ({
    page,
  }) => {
    await fakeAndroid(page);
    await page.goto("/index.html", { waitUntil: "domcontentloaded" });
    await expect
      .poll(() => page.evaluate(() => window.nativeBackRegistrations || 0))
      .toBeGreaterThan(0);
    await page.evaluate(() => {
      window.closeAllSheets();
      window.openSettingsSheet();
    });
    await expect(page.locator("#settingsSheet")).toHaveClass(/active/);
    await page.evaluate(() => window.fireNativeBack(true));
    await expect(page.locator("#settingsSheet")).not.toHaveClass(/active/);
    await expect(page.locator("#exitOverlay")).not.toHaveClass(/active/);
    await page.evaluate(() => window.fireNativeBack(false));
    await expect(page.locator("#exitOverlay")).toHaveClass(/active/);
    await page.evaluate(() => window.fireNativeBack(false));
    await expect(page.locator("#exitOverlay")).not.toHaveClass(/active/);
    expect(await page.evaluate(() => window.nativeExitCalls || 0)).toBe(0);
    await page.evaluate(() => window.fireNativeBack(false));
    await page.evaluate(() => window.confirmExit());
    await expect
      .poll(() => page.evaluate(() => window.nativeExitCalls || 0))
      .toBe(1);
  });

  test("internal navigation returns to the previous page without leaving Zad", async ({
    page,
  }) => {
    await fakeAndroid(page);
    await page.goto("/index.html");
    await expect
      .poll(() => page.evaluate(() => window.nativeBackRegistrations || 0))
      .toBeGreaterThan(0);
    await page.evaluate(() => {
      location.href = "/pages/about.html";
    });
    await expect(page).toHaveURL(/\/about\.html$/);
    await expect
      .poll(() => page.evaluate(() => window.nativeBackRegistrations || 0))
      .toBeGreaterThan(0);
    await page.evaluate(() => window.fireNativeBack(true));
    await expect(page).toHaveURL(/\/index\.html$/);
    expect(await page.evaluate(() => window.nativeExitCalls || 0)).toBe(0);
  });

  test("a BackClose modal consumes its own history entry", async ({ page }) => {
    await fakeAndroid(page);
    await page.route("**/pages/native-back-fixture.html", (route) =>
      route.fulfill({
        contentType: "text/html; charset=utf-8",
        body: '<html><body><script src="../js/back-close.js"></script><script src="../js/net-status.js"></script></body></html>',
      }),
    );
    await page.goto("/pages/native-back-fixture.html");
    await expect
      .poll(() => page.evaluate(() => window.nativeBackRegistrations || 0))
      .toBeGreaterThan(0);
    await page.evaluate(() => {
      window.modalClosed = 0;
      window.BackClose.opened(() => window.modalClosed++);
    });
    await page.evaluate(() => window.fireNativeBack(true));
    await expect.poll(() => page.evaluate(() => window.modalClosed)).toBe(1);
    expect(page.url()).toContain("native-back-fixture");
    expect(await page.evaluate(() => window.nativeExitCalls || 0)).toBe(0);
  });

  test("Mushaf Back confirms exit, cancels safely and returns to home only on Yes", async ({
    page,
  }) => {
    await fakeAndroid(page);
    await page.addInitScript(() => {
      localStorage.setItem("lastPage", "7");
      localStorage.setItem("quranV3Variant", "mushaf-colored");
      localStorage.setItem("quranV3DlDone", "1");
      localStorage.setItem("zoom_hint_dismissed", "1");
      localStorage.setItem("locationAsked", "1");
    });
    await page.goto("/pages/quran.html", { waitUntil: "domcontentloaded" });
    await expect
      .poll(() =>
        page.evaluate(() => !!window.fireNativeBack && !!history.state?.quran),
      )
      .toBe(true);
    await page.evaluate(() => window.fireNativeBack(true));
    const dialog = page.getByRole("alertdialog", {
      name: "تقبل الله منا ومنكم",
    });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "لا", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/quran\.html$/);
    await page.evaluate(() => window.fireNativeBack(true));
    await expect(dialog).toBeVisible();
    await page.evaluate(() => window.fireNativeBack(true));
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/quran\.html$/);
    expect(await page.evaluate(() => window.nativeExitCalls || 0)).toBe(0);
    await page.evaluate(() => history.back());
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "نعم", exact: true }).click();
    await expect(page).toHaveURL(/\/index\.html$/);
  });

  test("normal browser does not install Android Back handler", async ({
    page,
  }) => {
    await page.goto("/pages/about.html");
    await expect(page.locator("#zadNativeBackScript")).toHaveCount(0);
    expect(await page.evaluate(() => Boolean(window.ZadNativeBack))).toBe(
      false,
    );
  });
});

test("native Back cancels a pending Settings language before closing Settings", async ({
  page,
}) => {
  await fakeAndroid(page);
  await page.addInitScript(() => localStorage.setItem("locationAsked", "1"));
  await page.goto("/index.html", { waitUntil: "domcontentloaded" });
  await expect
    .poll(() => page.evaluate(() => window.nativeBackRegistrations || 0))
    .toBeGreaterThan(0);
  await page.evaluate(() => {
    window.closeAllSheets();
    window.openSettingsSheet();
  });
  await page.locator("#settingsLanguage").click();
  const picker = page.locator("#settingsLanguageDialog");
  await picker.locator("[data-lang=en]").click();
  await page.evaluate(() => window.fireNativeBack(true));
  await expect(picker).not.toBeVisible();
  await expect(page.locator("#settingsSheet")).toHaveClass(/active/);
  expect(await page.evaluate(() => localStorage.getItem("zad_lang"))).toBe(
    "ar",
  );
  await page.evaluate(() => window.fireNativeBack(true));
  await expect(page.locator("#settingsSheet")).not.toHaveClass(/active/);
  await expect(page.locator("#exitOverlay")).not.toHaveClass(/active/);
});

test("native Back dismisses the glass choice, prayer panel, and home settings in order", async ({
  page,
}) => {
  await fakeAndroid(page);
  await page.addInitScript(() => localStorage.setItem("locationAsked", "1"));
  await page.goto("/index.html", { waitUntil: "domcontentloaded" });
  await expect
    .poll(() => page.evaluate(() => window.nativeBackRegistrations || 0))
    .toBeGreaterThan(0);
  await page.evaluate(() => {
    window.closeAllSheets();
    window.openSettingsSheet();
  });
  await page.locator("#settingsPrayerRow").click();
  await page.locator('[data-glass-for="calcMethod"]').click();
  await expect(page.locator(".zad-glass-picker")).toBeVisible();
  await page.evaluate(() => window.fireNativeBack(true));
  await expect(page.locator(".zad-glass-picker")).toBeHidden();
  await expect
    .poll(() => page.evaluate(() => !!history.state?.zadGlassPicker))
    .toBe(false);
  await expect(page.locator("#settingsPrayerPanel")).toBeVisible();
  await page.evaluate(() => window.fireNativeBack(true));
  await expect(page.locator("#settingsPrayerPanel")).toBeHidden();
  await expect(page.locator("#settingsSheet")).toHaveClass(/active/);
  await page.evaluate(() => window.fireNativeBack(true));
  await expect(page.locator("#settingsSheet")).not.toHaveClass(/active/);
  await expect(page.locator("#exitOverlay")).not.toHaveClass(/active/);
});
