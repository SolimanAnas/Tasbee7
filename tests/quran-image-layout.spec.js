// Geometry checks for the page-image reader linked from Home.
const { test, expect } = require('@playwright/test');

const SCREENS = [
  [280, 653], [320, 568], [360, 640], [375, 667], [390, 844], [430, 740], [540, 720],
  [667, 375], [699, 390], [700, 391], [768, 1024], [1024, 768], [1280, 720], [1440, 900],
  [1920, 1080], [412, 891], [412, 805], [891, 412], [891, 350],
];
const VARIANTS = [
  'mushaf-colored', 'mushaf-madina1441', 'mushaf-tajweed', 'mushaf-borderd', 'mushaf-green',
];

async function load(page, settings = {}, route = '/pages/quran.html') {
  await page.addInitScript((prefs) => {
    localStorage.setItem('lastPage', '100');
    for (const [key, value] of Object.entries(prefs)) localStorage.setItem(key, value);
  }, settings);
  await page.goto(route);
  await expect.poll(() => page.locator('#pageImg').evaluate((img) => img.naturalWidth))
    .toBeGreaterThan(0);
}

async function expectSeparate(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const geometry = await page.evaluate(() => {
    const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
    const image = rect('#pageImg');
    const frame = rect('#pageFrame');
    const label = rect('#pageLabel');
    const trim = (Number(getComputedStyle(document.querySelector('#pageImg')).getPropertyValue('--mushaf-scan-inset')) || 0) * image.height;
    const labelEl = document.querySelector('#pageLabel');
    const ornamentStyle = getComputedStyle(labelEl, '::before');
    const labelStyle = getComputedStyle(labelEl);
    return {
      labelText: labelEl.textContent,
      labelColor: labelStyle.color,
      labelVisibility: labelStyle.visibility,
      ornamentDisplay: ornamentStyle.display,
      ornamentOpacity: Number(ornamentStyle.opacity),
      imageBottom: image.bottom - trim, frameBottom: frame.bottom, labelTop: label.top,
      labelBottom: label.bottom, ornament: getComputedStyle(document.querySelector('#pageLabel'), '::before').backgroundImage,
      imageTop: image.top + trim, frameTop: frame.top, imageWidth: image.width,
      imageLeft: image.left, imageRight: image.right,
      freeWidth: frame.width - image.width, freeHeight: frame.height - (image.height - 2 * trim),
      overlay: rect('#highlightOverlay').toJSON(),
      image: image.toJSON(),
      height: innerHeight,
      scrollWidth: document.documentElement.scrollWidth, width: innerWidth,
    };
  });
  expect(geometry.imageBottom, JSON.stringify(geometry)).toBeLessThanOrEqual(geometry.frameBottom + 1);
  expect(geometry.frameBottom).toBeLessThan(geometry.labelTop);
  expect(geometry.imageTop - geometry.frameTop).toBeCloseTo(geometry.freeHeight / 2, 0);
  for (const edge of ['left', 'top', 'right', 'bottom']) {
    expect(Math.abs(geometry.overlay[edge] - geometry.image[edge])).toBeLessThan(1);
  }
  expect(geometry.labelBottom).toBeLessThanOrEqual(geometry.height);
  expect(geometry.labelText).toMatch(/\d/);
  expect(geometry.labelColor).not.toMatch(/^transparent$|^rgba\(.*, 0\)$/);
  expect(geometry.labelVisibility).toBe('visible');
  expect(geometry.ornamentDisplay).not.toBe('none');
  expect(geometry.ornamentOpacity).toBeGreaterThan(0);
  expect(geometry.ornament).toMatch(/text-container\.png/);
  expect(geometry.labelTop - 4).toBeGreaterThanOrEqual(geometry.imageBottom - 1);
  expect(geometry.imageTop).toBeGreaterThanOrEqual(geometry.frameTop - 1);
  expect(geometry.imageBottom).toBeLessThanOrEqual(geometry.frameBottom + 1);
  expect(geometry.imageLeft).toBeGreaterThanOrEqual(-1);
  expect(geometry.imageRight).toBeLessThanOrEqual(geometry.width + 1);
  expect(Math.min(geometry.freeWidth, geometry.freeHeight), JSON.stringify(geometry)).toBeLessThanOrEqual(2);
  expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.width + 1);
}

for (const variant of VARIANTS) {
  test(`keeps the page number outside the ${variant} image at all sampled sizes`, async ({ page }) => {
    await load(page, { quranV3Variant: variant });
    for (const [width, height] of SCREENS) {
      await test.step(`${width}×${height}`, async () => {
        await page.setViewportSize({ width, height });
        await expectSeparate(page);
        if (width === 412 && height === 891 && ['mushaf-madina1441', 'mushaf-tajweed'].includes(variant)) {
          const scan = await page.locator('#pageImg').boundingBox();
          expect(scan.width).toBeGreaterThan(395);
        }
      });
    }
    await page.setViewportSize({ width: 375, height: 667 });
    const label = page.locator('#pageLabel');
    await expect(label).toHaveText('100');
    await label.press('Enter');
    await expect(page.locator('#pageSelectorModal')).toHaveClass(/active/);
  });
}

test('fit-width scrolls the page, not the page number, and spread labels sit below the images', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await load(page);
  await page.locator('#fitWidthBtn').click();
  const frame = page.locator('#pageFrame');
  const label = page.locator('#pageLabel');
  const labelBefore = await label.boundingBox();
  expect(await frame.evaluate((el) => el.scrollHeight)).toBeGreaterThan(await frame.evaluate((el) => el.clientHeight));
  await frame.evaluate((el) => { el.scrollTop = el.scrollHeight; });
  expect(await frame.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  expect((await label.boundingBox()).y).toBe(labelBefore.y);
  await page.locator('#dualPageBtn').click();
  // Spread starts at an odd page and the boundary pages are also available in the fixture.
  await page.evaluate(() => window.goToPage(3));
  await expect(label).toBeHidden();
  for (const i of [1, 2]) {
    const img = page.locator(i === 1 ? '#pageImg' : '#pageImg2');
    await expect.poll(() => img.evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);
    const number = page.locator(`#dualPageLabel${i}`);
    await expect(number).toHaveText(String(i + 2));
    const imageBox = await img.boundingBox();
    expect(imageBox.y + imageBox.height).toBeLessThanOrEqual((await number.boundingBox()).y + 1);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(label).toBeVisible();
  await expectSeparate(page);
});

test('legacy image reader shares the separated layout', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await load(page, {}, '/pages/quran_v2.html');
  await expectSeparate(page);
});

test.describe('phone reading mode', () => {
  test.use({ isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  test('hiding the phone toolbar keeps the enlarged reading scale and decoration', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 889 });
    await load(page);
    await page.evaluate(() => window.goToPage(462));
    await expect(page.locator('#pageImg')).toHaveAttribute('src', /462\.(webp|png)$/);
    await expect.poll(() => page.locator('#pageImg').evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    const frame = page.locator('#pageFrame');
    const withToolbar = await frame.boundingBox();
    const imageWithToolbar = await page.locator('#pageImg').boundingBox();
    const viewportWithToolbar = await page.locator('#swipeArea').boundingBox();
    await expectSeparate(page);
    // The reader deliberately ignores taps during the first 1.5s.
    await page.waitForTimeout(1600);
    await page.evaluate(() => window.setHeaderVisible(false));
    await expect(page.locator('#appHeader')).toHaveClass(/hidden-ui/);
    const reading = await frame.boundingBox();
    const surah = await page.locator('#surahLabel').boundingBox();
    expect(surah.y + surah.height + 4).toBeLessThanOrEqual(reading.y);
    expect(reading.y).toBeCloseTo(withToolbar.y, 1);
    expect(reading.height).toBeCloseTo(withToolbar.height, 1);
    const imageReading = await page.locator('#pageImg').boundingBox();
    expect(imageReading.width).toBeCloseTo(imageWithToolbar.width, 1);
    expect(imageReading.height).toBeCloseTo(imageWithToolbar.height, 1);
    expect(imageReading.y).toBeCloseTo(imageWithToolbar.y, 1);
    expect((await page.locator('#swipeArea').boundingBox()).height).toBeGreaterThan(viewportWithToolbar.height);
    await expect(page.locator('#pageLabel')).toHaveText('462');
    await expectSeparate(page);
  });
});
