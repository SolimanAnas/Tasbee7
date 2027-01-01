const { test, expect } = require("@playwright/test");

test.use({ serviceWorkers: "block", hasTouch: true, isMobile: true });

async function open(page, lang = "en", type = "morning") {
  await page.addInitScript((language) => {
    localStorage.zad_lang = language;
  }, lang);
  await page.goto("/pages/azkar.html?type=" + type);
  await expect(page.locator("#zikrIndexBtn")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", lang);
}

for (const lang of [
  "ar",
  "en",
  "ckb",
  "ur",
  "tr",
  "fr",
  "es",
  "id",
  "bn",
  "hi",
  "ml",
  "fa",
]) {
  test(`${lang} keeps the ornament clear and both dialogs within the viewport`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, lang);
    await expect(page.locator("html")).toHaveAttribute(
      "dir",
      ["ar", "ckb", "ur", "fa"].includes(lang) ? "rtl" : "ltr",
    );
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [768, 1024],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      const card = await page.locator(".zikr-container").boundingBox();
      const zoom = await page.locator(".zoom-btns").boundingBox();
      const pill = await page.locator("#translationBtn").boundingBox();
      const center = card.x + card.width / 2;
      expect(zoom.x + zoom.width).toBeLessThan(center - 10);
      expect(pill.x).toBeGreaterThan(center + 10);
      expect(pill.y + pill.height).toBeLessThanOrEqual(
        (await page.locator(".zikr-scroll-area").boundingBox()).y,
      );
      for (const name of ["translation", "settings"]) {
        const trigger = page.locator("#" + name + "Btn");
        const dialog = page.locator("#" + name + "Modal");
        await trigger.tap();
        await expect(dialog).toBeVisible();
        expect(
          await dialog
            .locator(".panel-surface")
            .evaluate((el) => el.getAnimations().length),
        ).toBe(0);
        const frame = await dialog.locator(".panel-content").boundingBox();
        expect(frame.y).toBeGreaterThanOrEqual(0);
        expect(frame.y + frame.height).toBeLessThanOrEqual(height);
        expect(
          await dialog.evaluate((el) =>
            [...el.querySelectorAll(".panel-body, button, .panel-header")]
              .filter((node) => node.scrollWidth > node.clientWidth + 1)
              .map((node) => node.innerText),
          ),
        ).toEqual([]);
        await dialog.locator(".panel-close").tap();
        await expect(trigger).toBeFocused();
      }
    }
  });
}

test("translation isolates gestures and audio, traps focus and handles interrupted dismissal", async ({
  page,
}) => {
  await open(page);
  const trigger = page.locator("#translationBtn");
  const dialog = page.locator("#translationModal");
  await page.evaluate(() => {
    toggleSwipeNav(true);
    toggleAudio();
  });
  await expect.poll(() => page.evaluate(() => audio.paused)).toBe(false);
  await trigger.evaluate((button) => {
    const touch = (screenX) =>
      new Touch({ identifier: 1, target: button, screenX });
    button.dispatchEvent(
      new TouchEvent("touchstart", {
        bubbles: true,
        touches: [touch(250)],
        changedTouches: [touch(250)],
      }),
    );
    button.dispatchEvent(
      new TouchEvent("touchend", {
        bubbles: true,
        changedTouches: [touch(10)],
      }),
    );
    button.click();
    button.click();
  });
  await expect(dialog.locator(".panel-close")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.locator(".panel-body")).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();
  await page.setViewportSize({ width: 740, height: 360 });
  await page.mouse.click(5, 5);
  await expect(dialog).toBeHidden();
  expect(
    await page.evaluate(() => [
      currentIndex,
      currentCount,
      audio.paused,
      BackClose.busy(),
    ]),
  ).toEqual([0, 0, false, false]);
});

test("missing translation is localized and has no English badge", async ({
  page,
}) => {
  await page.route("**/assets/azkar.json", async (route) => {
    const data = await (await route.fetch()).json();
    delete data.morning[0].english;
    await route.fulfill({ json: data });
  });
  await page.route("**/assets/azkar-tr/fr.json", async (route) => {
    const data = await (await route.fetch()).json();
    delete data.entries["morning:1"];
    await route.fulfill({ json: data });
  });
  await open(page, "fr");
  await page.locator("#translationBtn").tap();
  await expect(page.locator("#translationEmpty")).toContainText(
    "pas encore de traduction française",
  );
  await expect(page.locator("#translationLanguage")).toBeHidden();
  await expect(page.locator("#translationEnglish")).toBeHidden(); // no English to offer
});

test("settings persist, support Back and keep the sleeping link conditional", async ({
  page,
}) => {
  await open(page, "en", "sleeping");
  await page.locator("#settingsBtn").tap();
  await expect(page.locator("#sleepingLinkRow")).toBeVisible();
  await page.locator("#fontSizeSlider").press("End");
  await expect(page.locator("#fontValue")).toHaveText("40 px");
  await page.locator("label:has(#swipeNavToggle)").tap();
  for (const mode of ["light", "dark", "warm"]) {
    await page.locator("[data-mode=" + mode + "]").tap();
    await expect(page.locator("html")).toHaveAttribute("data-theme", mode);
  }
  await page.locator("#settNight").tap();
  await expect(page.locator("#settNight")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.evaluate(() => history.back());
  await expect(page.locator("#settingsBtn")).toBeFocused();
  await page.reload();
  await page.locator("#settingsBtn").tap();
  await expect(page.locator("#swipeNavToggle")).toBeChecked();
  await expect(page.locator("#fontSizeSlider")).toHaveValue("40");
  await expect(page.locator("[data-mode=warm]")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("both surfaces start at their trigger and can reverse during entry", async ({
  page,
}) => {
  await open(page);
  for (const name of ["translation", "settings"]) {
    const trigger = page.locator("#" + name + "Btn");
    const delta = await trigger.evaluate((button) => {
      button.click();
      const dialog = document.getElementById(
        button.getAttribute("aria-controls"),
      );
      const surface = dialog.querySelector(".panel-surface");
      const animation = surface.getAnimations()[0];
      animation.pause();
      animation.currentTime = 0;
      const start = surface.getBoundingClientRect();
      const origin = button.getBoundingClientRect();
      animation.currentTime = 120;
      dialog.querySelector(".panel-close").click();
      return ["x", "y", "width", "height"].map((key) =>
        Math.abs(start[key] - origin[key]),
      );
    });
    expect(Math.max(...delta)).toBeLessThan(1);
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect.poll(() => page.evaluate(() => BackClose.busy())).toBe(false);
  }
});

test("Azkar dialogs and menus use theme-aware glass without changing the reading surface", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "ar");
  await page.locator("#settingsBtn").tap();
  const surface = page.locator("#settingsModal .panel-surface");
  const colors = [];
  for (const mode of ["dark", "light", "warm"]) {
    await page.locator("[data-mode=" + mode + "]").tap();
    colors.push(
      await surface.evaluate((el) => getComputedStyle(el).backgroundColor),
    );
    await expect(surface).toHaveCSS("border-radius", "28px");
    expect(
      await surface.evaluate((el) => getComputedStyle(el).backgroundImage),
    ).toContain("radial-gradient");
    await expect(page.locator("[data-mode=" + mode + "]")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }
  expect(new Set(colors).size).toBe(3);
  await page.locator("#settingsModal .panel-close").tap();
  await page.locator("#translationBtn").tap();
  const translation = page.locator("#translationModal .panel-surface");
  await expect(translation).toHaveCSS("border-radius", "28px");
  await expect(translation).toHaveCSS("background-color", colors[2]);
  expect(
    await translation.evaluate((el) => getComputedStyle(el).backgroundImage),
  ).toContain("radial-gradient");
  await page.locator("#translationModal .panel-close").tap();
  await expect(page.locator("#translationBtn")).toBeFocused();
  await page.locator("#zikrIndexBtn").tap();
  await expect(page.locator("#jumpModal .modal-content")).toHaveCSS(
    "background-color",
    colors[2],
  );
  await page.locator("#jumpModal .close").tap();
  await expect(page.locator("#jumpModal")).not.toHaveClass(/\bactive\b/);
  await expect.poll(() => page.evaluate(() => BackClose.busy())).toBe(false);
  await page.evaluate(() => openSoundOptions());
  await expect(page.locator("#soundOptions .sound-options-content")).toHaveCSS(
    "background-color",
    colors[2],
  );
  await page.evaluate(() => closeSoundOptions());
  await expect(page.locator("#soundOptions")).not.toHaveClass(/\bactive\b/);
  await expect.poll(() => page.evaluate(() => BackClose.busy())).toBe(false);
  const card = page.locator(".zikr-container");
  expect(
    await card.evaluate((el) => getComputedStyle(el).backgroundImage),
  ).not.toContain("radial-gradient");
  expect(await page.evaluate(() => [currentIndex, currentCount])).toEqual([
    0, 0,
  ]);
});
