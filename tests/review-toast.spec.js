const { test, expect } = require("@playwright/test");
test.use({ serviceWorkers: "block" });
const key = "zad.review-invitation.v1";
const base = {
  days: ["2026-12-29", "2026-12-30", "2026-12-31"],
  sessions: 3,
  lastSession: 1,
  lastShown: 0,
  optedOut: false,
};
async function open(page, lang = "ar", state = base) {
  await page.addInitScript(
    ({ key, lang, state }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(state));
      localStorage.setItem("zad_lang", lang);
      localStorage.setItem("themeMode", "dark");
      localStorage.setItem("prayer_lat", "25.2048");
      localStorage.setItem("prayer_lng", "55.2708");
      localStorage.setItem("locationAsked", "1");
    },
    { key, lang, state },
  );
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "play.google.com")
      return route.fulfill({ body: "Play Store test stub" });
    if (url.hostname !== "localhost" && url.hostname !== "127.0.0.1")
      return route.abort();
    if (route.request().resourceType() === "media") return route.abort();
    return route.continue();
  });
  await page.clock.install();
  await page.goto("/index.html", { waitUntil: "domcontentloaded" });
  await page.locator("#bottomNav").waitFor();
  await page.keyboard.press("Tab");
}
async function waitQualified(page) {
  await page.clock.runFor(47000);
}
test("Arabic: optional review region fits above navigation; later cooldown", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await waitQualified(page);
  const toast = page.locator(".zad-review-toast");
  await expect(toast).toBeVisible();
  await expect(toast.locator("#review-title")).toHaveText("قيّم زاد المسلم");
  await expect(toast.locator(".review-stars")).toHaveAttribute(
    "aria-hidden",
    "true",
  );
  await expect(toast.locator(".review-star")).toHaveCount(5);
  await expect(toast.locator(".review-primary")).toHaveAttribute(
    "href",
    "https://play.google.com/store/apps/details?id=io.github.solimananas.twa",
  );
  const box = await toast.boundingBox();
  const nav = await page.locator("#bottomNav").boundingBox();
  expect(box.y + box.height).toBeLessThan(nav.y);
  await toast.locator(".review-secondary").click();
  await page.clock.runFor(200);
  await expect(toast).toHaveCount(0);
  const state = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)),
    key,
  );
  expect(state.lastShown).toBeGreaterThan(0);
  expect(state.optedOut).toBe(false);
  await page.reload();
  await page.keyboard.press("Tab");
  await waitQualified(page);
  await expect(toast).toHaveCount(0);
});
test("English rate click uses official external link, permanently suppresses invitation; reduced motion", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await context.route("https://play.google.com/**", (route) =>
    route.fulfill({ body: "Play Store test stub" }),
  );
  await open(page, "en");
  await waitQualified(page);
  const toast = page.locator(".zad-review-toast");
  await expect(toast.locator("#review-title")).toHaveText("Rate Zad Al-Muslim");
  expect(await toast.evaluate((el) => getComputedStyle(el).animationName)).toBe(
    "none",
  );
  const popup = page.waitForEvent("popup");
  await toast.locator(".review-primary").click();
  const external = await popup;
  await expect(external).toHaveURL(
    "https://play.google.com/store/apps/details?id=io.github.solimananas.twa",
  );
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)).optedOut,
      key,
    ),
  ).toBe(true);
  await external.close();
});
test("settings, update notices, audio and first-day usage interlock the review invitation", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() =>
    document.getElementById("settingsSheet").classList.add("active"),
  );
  await waitQualified(page);
  await expect(page.locator(".zad-review-toast")).toHaveCount(0);
  await page.evaluate(() => {
    document.getElementById("settingsSheet").classList.remove("active");
    let banner = document.createElement("div");
    banner.id = "sw-update-banner";
    document.body.append(banner);
  });
  await waitQualified(page);
  await expect(page.locator(".zad-review-toast")).toHaveCount(0);
  await page.evaluate(() =>
    document.getElementById("sw-update-banner").remove(),
  );
  await waitQualified(page);
  await expect(page.locator(".zad-review-toast")).toBeVisible();
  await page.evaluate(() =>
    document.dispatchEvent(new Event("play", { bubbles: true })),
  );
  await expect(page.locator(".zad-review-toast")).toHaveCount(0);
});
test("no early prompt for first-day usage", async ({ page }) => {
  await open(page, "en", {
    days: [],
    sessions: 0,
    lastSession: 0,
    lastShown: 0,
    optedOut: false,
  });
  await waitQualified(page);
  await expect(page.locator(".zad-review-toast")).toHaveCount(0);
});

test("Malayalam on a small mobile display, close is a cooldown not a review", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "ml");
  await waitQualified(page);
  const toast = page.locator(".zad-review-toast");
  await expect(toast.locator("#review-title")).toHaveText(
    "സാദ് അൽ മുസ്‌ലിമിനെ വിലയിരുത്തുക",
  );
  expect(await toast.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(
    true,
  );
  const box = await toast.boundingBox();
  const nav = await page.locator("#bottomNav").boundingBox();
  expect(box.y + box.height).toBeLessThan(nav.y);
  await toast.locator(".review-close").click();
  await page.clock.runFor(200);
  await expect(toast).toHaveCount(0);
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)).optedOut,
      key,
    ),
  ).toBe(false);
});
