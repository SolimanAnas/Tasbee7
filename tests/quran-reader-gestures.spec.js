const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 412, height: 891 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });

async function openReader(page, edition) {
  await page.addInitScript((id) => {
    localStorage.setItem('lastPage', '462');
    localStorage.setItem('quranV3Variant', id);
    localStorage.setItem('quranV3DlDone', '1');
    localStorage.setItem('zoom_hint_dismissed', '1');
  }, edition);
  await page.goto('/pages/quran.html');
  await expect.poll(() => page.locator('#pageImg').evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
}

async function pinch(client, outward, y = 230) {
  const points = d => [{ x: 206 - d, y, id: 1 }, { x: 206 + d, y, id: 2 }];
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(outward ? 28 : 65) });
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(outward ? 65 : 28) });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

test('scanned page follows the finger and advances only on release; mute persists', async ({ page }) => {
  await openReader(page, 'mushaf-colored');
  const client = await page.context().newCDPSession(page);
  const point = x => [{ x, y: 380, id: 1 }];
  await pinch(client, true);
  expect(await page.evaluate(() => visualViewport.scale)).toBe(1);
  await expect(page.locator('body')).not.toHaveClass(/mushaf-border-zoom/);

  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(116) });
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(294) });
  await expect.poll(() => page.locator('#pageFrame').evaluate(el => el.style.getPropertyValue('--mushaf-drag-x'))).toBe('178px');
  await expect(page.locator('#pageLabel')).toHaveText('462');
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('#pageLabel')).toHaveText('463');
  await expect(page.locator('.mushaf-swipe-preview')).toHaveCount(0);

  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(150) });
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(181) });
  await client.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await expect(page.locator('.mushaf-swipe-preview')).toHaveCount(0);
  await expect(page.locator('#pageLabel')).toHaveText('463');

  await page.evaluate(() => window.openSettingsModal());
  const sound = page.getByRole('switch', { name: 'صوت تقليب الصفحات' });
  await expect(sound).toHaveAttribute('aria-checked', 'true');
  await sound.click();
  await expect(sound).toHaveAttribute('aria-checked', 'false');
  await page.reload();
  await page.evaluate(() => window.openSettingsModal());
  await expect(sound).toHaveAttribute('aria-checked', 'false');
});

// The incoming page shown while turning must sit exactly where the real page will be. These
// scans are taller than the frame, and the preview used to start at the top instead of being
// centred, so it showed lower and the page jumped up when the turn finished.
for (const edition of ['mushaf-colored', 'mushaf-madina1441', 'mushaf-tajweed']) {
  test(edition + ': the page being turned to sits where the real page does', async ({ page }) => {
    await openReader(page, edition);
    const client = await page.context().newCDPSession(page);
    const point = x => [{ x, y: 380, id: 1 }];
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(116) });
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point(250) });
    const preview = page.locator('.mushaf-swipe-preview img');
    await expect(preview).toHaveCount(1);
    await expect.poll(() => preview.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    const tops = await page.evaluate(() => ({
      real: document.getElementById('pageImg').getBoundingClientRect().top,
      next: document.querySelector('.mushaf-swipe-preview img').getBoundingClientRect().top
    }));
    expect(Math.abs(tops.next - tops.real)).toBeLessThan(1);
    await client.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  });
}

for (const edition of ['mushaf-borderd', 'mushaf-green']) {
  test(edition + ' has one border-removal zoom level', async ({ page }) => {
    await openReader(page, edition);
    const client = await page.context().newCDPSession(page);
    const image = page.locator('#pageImg');
    const normal = await image.boundingBox();
    await pinch(client, true);
    await expect(page.locator('body')).toHaveClass(/mushaf-border-zoom/);
    const zoomed = await image.boundingBox();
    expect(zoomed.width).toBeGreaterThan(normal.width);
    await pinch(client, true, 20);
    expect(await page.evaluate(() => visualViewport.scale)).toBe(1);
    await expect(page.locator('body')).toHaveClass(/mushaf-border-zoom/);
    await pinch(client, true);
    expect((await image.boundingBox()).width).toBeCloseTo(zoomed.width, 0);
    const overlay = await page.locator('#highlightOverlay').boundingBox();
    expect(overlay.width).toBeCloseTo(zoomed.width, 0);
    expect(overlay.y).toBeCloseTo(zoomed.y, 0);
    await pinch(client, false);
    await expect(page.locator('body')).not.toHaveClass(/mushaf-border-zoom/);
    expect((await image.boundingBox()).width).toBeCloseTo(normal.width, 0);
  });
}


for (const edition of ['mushaf-colored', 'mushaf-madina1441', 'mushaf-tajweed']) {
  test(edition + ' locks the enlarged page and viewport for both pinch directions', async ({ page }) => {
    await openReader(page, edition);
    const client = await page.context().newCDPSession(page);
    const image = page.locator('#pageImg');
    const initial = await image.boundingBox();
    for (const outward of [true, false]) {
      await pinch(client, outward);
      await pinch(client, outward, 20); // outside the page gesture handler
      await expect(page.locator('body')).not.toHaveClass(/mushaf-border-zoom/);
      expect(await page.evaluate(() => visualViewport.scale)).toBe(1);
      expect((await image.boundingBox()).width).toBeCloseTo(initial.width, 0);
      expect((await image.boundingBox()).height).toBeCloseTo(initial.height, 0);
      await expect(page.locator('#pageLabel')).toHaveText('462');
    }
    // No browser-wide zoom can bypass the edition's calibrated fit.
    await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /maximum-scale=1(?:\.0)?/);
  });
}

// The compact audio player must not rescale OR translate a locked scan.
for (const edition of ['mushaf-colored','mushaf-madina1441','mushaf-tajweed']) {
  for (const viewport of [{width:360,height:805},{width:412,height:923},{width:820,height:460}]) {
    test(edition+' stable position with player at '+viewport.width+'×'+viewport.height, async ({page})=>{
      await page.setViewportSize(viewport);
      await page.addInitScript(id=>{
        localStorage.setItem('lastPage','7');
        localStorage.setItem('quranV3Variant',id);
        localStorage.setItem('quranV3DlDone','1');
        localStorage.setItem('zoom_hint_dismissed','1');
      },edition);
      await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'||new URL(r.request().url()).hostname==='localhost'?r.continue():r.abort());
      await page.goto('/pages/quran.html');
      const image=page.locator('#pageImg'), area=page.locator('#swipeArea'), footer=page.locator('#pageLabel');
      await expect.poll(()=>image.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
      // Exercise the native wrapper's top and bottom safe-area insets.
      await page.evaluate(()=>{document.body.style.setProperty('--zad-status-top','32px');document.body.style.setProperty('--zad-safe-bottom','16px')});
      const before=await image.boundingBox();
      await expect(page.locator('.ayah-highlight[data-surah="2"][data-ayah="48"]').first()).toBeAttached();
      await page.evaluate(()=>showMiniPlayerForAyah(2,48,false));
      await expect(page.locator('#audioMiniPlayer')).toHaveClass(/visible/);
      const after=await image.boundingBox();
      expect(after.width).toBeCloseTo(before.width,1);
      expect(after.height).toBeCloseTo(before.height,1);
      expect(after.x).toBeCloseTo(before.x,1);
      expect(after.y).toBeCloseTo(before.y,1);
      expect(await area.evaluate(el=>el.scrollTop)).toBe(0);
      // Playback highlights at either end of the page never move the scan.
      await page.evaluate(()=>{highlightAyah(2,38);highlightAyah(2,48)});
      expect((await image.boundingBox()).y).toBeCloseTo(before.y,1);
      expect(await area.evaluate(el=>el.scrollTop)).toBe(0);
      const overlay=await page.locator('#highlightOverlay').boundingBox();
      expect(overlay.width).toBeCloseTo(after.width,1);
      expect(overlay.height).toBeCloseTo(after.height,1);
      expect(overlay.y).toBeCloseTo(after.y,1);
      await area.evaluate(el=>el.scrollTop=0);
      await area.evaluate(el=>el.scrollTop=el.scrollHeight);
      const geometry=await page.evaluate(()=>{
        const a=document.getElementById('swipeArea'),f=document.getElementById('pageLabel').getBoundingClientRect(),b=a.getBoundingClientRect();
        const player=document.getElementById('audioMiniPlayer').getBoundingClientRect();
        return {scrollTop:a.scrollTop,scrollHeight:a.scrollHeight,clientHeight:a.clientHeight,footerBottom:f.bottom,areaBottom:b.bottom,playerTop:player.top};
      });
      expect(geometry.scrollTop).toBeGreaterThan(0);
      expect(geometry.footerBottom).toBeLessThanOrEqual(geometry.playerTop+1);
      await page.evaluate(()=>highlightAyah(2,38));
      expect(await area.evaluate(el=>el.scrollTop)).toBe(geometry.scrollTop);
      // The next page starts at the top after scrolling down to the footer.
      await page.evaluate(()=>goToPage(4));
      await expect(page.locator('#pageLabel')).toHaveText('4');
      await expect.poll(()=>area.evaluate(el=>el.scrollTop)).toBe(0);
      await page.evaluate(()=>goToPage(7));
      await expect.poll(()=>image.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
      await page.evaluate(()=>document.getElementById('audioMiniPlayer').classList.remove('visible'));
      await expect.poll(async()=> (await image.boundingBox()).width).toBeCloseTo(before.width,1);
      expect((await image.boundingBox()).height).toBeCloseTo(before.height,1);
      expect((await image.boundingBox()).y).toBeCloseTo(before.y,1);
      if(viewport.width<700){
        // Header/reading mode keeps both scale and vertical anchor.
        await page.waitForTimeout(1600);
        await page.evaluate(()=>setHeaderVisible(false));
        await expect(page.locator('#appHeader')).toHaveClass(/hidden-ui/);
        expect((await image.boundingBox()).width).toBeCloseTo(before.width,1);
        expect((await image.boundingBox()).height).toBeCloseTo(before.height,1);
        expect((await image.boundingBox()).y).toBeCloseTo(before.y,1);
        await page.evaluate(()=>showMiniPlayerForAyah(2,48,false));
        await expect(page.locator('#appHeader')).not.toHaveClass(/hidden-ui/);
        expect((await image.boundingBox()).y).toBeCloseTo(before.y,1);
      }
      expect(await page.evaluate(()=>visualViewport.scale)).toBe(1);
    });
  }
}
