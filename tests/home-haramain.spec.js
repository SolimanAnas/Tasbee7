const { test, expect } = require("@playwright/test");
const BASE_URL = "http://localhost:8080";
test.use({ serviceWorkers: "block" });

test("Haramain library shortcut matches Tasmee and stays under Hadith", async ({ page }) => {
  await page.route((url) => !url.href.startsWith(BASE_URL), (route) => route.abort());
  await page.addInitScript(() => {
    localStorage.setItem("zad_lang", "ar");
    localStorage.setItem("zad_lang_chosen", "1");
    localStorage.setItem("locationAsked", "1");
  });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(`${BASE_URL}/index.html`, { waitUntil: "load" });
  const shortcut = page.getByRole("link", {name: "ما لا يسع المسلم جهله", exact: true});
  await expect(shortcut).toHaveAttribute("href", "pages/books.html");
  await expect(page.locator(".wide-hadith > .haramain-wide:last-child")).toHaveCount(1);
  for (const viewport of [{width:320,height:740},{width:1440,height:900}]) {
    await page.setViewportSize(viewport);
    for (const theme of ["dark", "light", "sepia", "plain-dark"]) {
      await page.evaluate(t => document.documentElement.dataset.theme = t, theme);
      const info = await shortcut.evaluate(el => {
        const ref = document.querySelector(".wide-quran .feature-wide");
        const style = getComputedStyle(el), expected = getComputedStyle(ref);
        return {
          colors: style.backgroundImage === expected.backgroundImage && style.borderTopColor === expected.borderTopColor && style.boxShadow === expected.boxShadow,
          height: el.getBoundingClientRect().height,
          reference: ref.getBoundingClientRect().height,
          fits: document.documentElement.scrollWidth <= innerWidth,
          imgs: [...el.querySelectorAll("img")].every(i => i.complete && i.naturalWidth > 0),
        };
      });
      expect(info.colors).toBe(true);
      expect(info.height).toBeCloseTo(info.reference, 0);
      expect(info.fits).toBe(true);
      expect(info.imgs).toBe(true);
    }
  }
  await page.setViewportSize({ width: 320, height: 740 });
  await page.evaluate(() => toggleHomeView());
  await expect(shortcut).toBeVisible();
  await shortcut.focus();
  await shortcut.press("Enter");
  await expect(page).toHaveURL(/pages\/books\.html/);
});
