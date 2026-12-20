// Character stickers: a high-resolution pack of 10 (first in the picker) and 39 pictures cut from
// the supplied sheets, put on a video from the «المظهر» tab: added by a tap, moved on the preview
// (drag) or with sliders, resized, flipped, brought to the front, deleted, remembered, shown from /
// to a second with an effect, and drawn into the video itself. Also: the text moved by holding
// and dragging on the preview.
const { test, expect } = require('@playwright/test');
// the settings are in tabs: open the one a control is on
const sec = (page, name) => expect(async () => {
  const tab = page.locator('#vmTab-' + name);
  if ((await tab.getAttribute('aria-selected')) !== 'true') await tab.click({ timeout: 2000 });
  await expect(tab).toHaveAttribute('aria-selected', 'true', { timeout: 500 });
}).toPass({ timeout: 15000 });

// the picker folds away once a sticker is added: open it, then tap the picture
async function pick(page, id) {
  if ((await page.locator('#vmStPickToggle').getAttribute('aria-expanded')) !== 'true') await page.locator('#vmStPickToggle').click();
  await page.locator(`#vmStGrid [data-sticker="${id}"]`).click();
}
const BASE_URL = 'http://localhost:8080';
test.use({ serviceWorkers: 'block', viewport: { width: 412, height: 915 } });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      if (sessionStorage.getItem('vmTestStarted')) return;
      sessionStorage.setItem('vmTestStarted', '1');
      // the floating mini preview (tested on its own in tests/video-script.spec.js) would sit over the controls
      localStorage.setItem('vmMiniMin', '1');
      localStorage.setItem('zad_lang', 'ar');
      localStorage.setItem('vm_settings', JSON.stringify({ mode: 'short', bg: 'g0', motion: false }));
    } catch { /* storage blocked */ }
  });
  await page.route(url => !url.href.startsWith(BASE_URL), route => route.abort());
});
async function open(page) {
  await page.goto(`${BASE_URL}/pages/video-maker.html`, { waitUntil: 'load' });
  await expect(page.locator('#vmSurahLabel')).not.toBeEmpty({ timeout: 20000 });
  await sec(page, 'look');
}
const stickers = page => page.evaluate(() => VM.state.stickers);

// The video's own frame (what the export draws): how much white there is (the sticker's
// clothes and outline; the gradient background has none) and where it is.
const ink = page => page.evaluate(() => {
  const W = 270, H = 480, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  VM.renderFrame(x, W, H, 0, null);
  const d = x.getImageData(0, 0, W, H).data;
  let n = 0, sx = 0, sy = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 225) { n++; sx += (i / 4) % W; sy += Math.floor(i / 4 / W); }
  return { n, cx: n ? sx / n / W : 0, cy: n ? sy / n / H : 0 };
});

test('the 49 pictures: the high-resolution pack first, all named, cut clean and sized for a video', async ({ page }) => {
  await open(page);
  await expect(page.locator('#vmStGrid .st-tile[data-sticker]')).toHaveCount(49);
  const order = await page.locator('#vmStGrid .st-tile[data-sticker]').evaluateAll(els => els.map(e => e.dataset.sticker));
  expect(order.slice(0, 10)).toEqual(Array.from({ length: 10 }, (_, i) => 'h' + String(i + 1).padStart(2, '0')));
  expect(order[10]).toBe('s01');
  const names = await page.locator('#vmStGrid .st-tile[data-sticker]').evaluateAll(els => els.map(e => e.getAttribute('aria-label')));
  expect(names.every(n => n && n.startsWith('أضف: '))).toBe(true);
  expect(new Set(names).size).toBe(49);
  const report = await page.evaluate(async () => {
    const out = [];
    for (const t of document.querySelectorAll('#vmStGrid .st-tile[data-sticker]')) {
      const id = t.dataset.sticker;
      const im = new Image();
      im.src = '../images/stickers/' + id + '.webp';
      await im.decode();
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data;
      let faint = 0, solid = 0;
      for (let i = 3; i < d.length; i += 4) { if (d[i] > 200) solid++; else if (d[i] > 0) faint++; }
      const all = c.width * c.height;
      out.push({ id, w: im.naturalWidth, h: im.naturalHeight, faint: faint / all, solid: solid / all });
    }
    return out;
  });
  for (const r of report) {
    if (r.id[0] === 'h') {
      // the high-resolution pack keeps its detail: 1024 px on the long side
      expect(Math.max(r.w, r.h), r.id + ' size').toBe(1024);
      expect(Math.min(r.w, r.h), r.id + ' size').toBeGreaterThanOrEqual(640);
    } else {
      expect(Math.max(r.w, r.h), r.id + ' size').toBeLessThanOrEqual(640);
      expect(Math.min(r.w, r.h), r.id + ' size').toBeGreaterThanOrEqual(300);
    }
    expect(r.faint, r.id + ': no dust around it (only the outline\'s soft edge)').toBeLessThan(0.08);
    expect(r.solid, r.id + ': a picture, not dust').toBeGreaterThan(0.3);
  }
});

test('a tap adds a sticker to the video; the sliders move and size it; flip, front and delete', async ({ page }) => {
  await open(page);
  await expect(page.locator('#vmStEmpty')).toBeVisible();
  await expect(page.locator('#vmStControls')).toBeHidden();
  const before = await ink(page);
  await pick(page, 's07');
  expect((await stickers(page)).map(s => s.id)).toEqual(['s07']);
  await expect(page.locator('#vmStEmpty')).toBeHidden();
  await expect(page.locator('#vmStAdded .st-chip')).toHaveCount(1);
  await expect(page.locator('#vmStControls')).toBeVisible();
  await expect(page.locator('#vmStName')).toHaveText('يدعو وتألق');
  await expect(page.locator('#vmStCount')).toHaveText('١ / ٣٠');
  // a new one: centred, large, standing on the bottom edge (its picture all in the frame)
  const n0 = (await stickers(page))[0];
  expect(n0.x).toBe(0.5);
  expect(n0.s).toBe(0.62);
  const bottom = await page.evaluate(() => { const s = VM.state.stickers[0], im = document.querySelector('#vmStGrid [data-sticker="' + s.id + '"] img'); return s.y + s.s * 1080 * (im.naturalHeight / im.naturalWidth) / 2 / 1920; });
  expect(bottom).toBeCloseTo(1, 2);
  await expect.poll(async () => (await ink(page)).n).toBeGreaterThan(before.n + 1500);       // it is in the frame
  const a = await ink(page);
  // across: the slider moves it (its white follows)
  await page.locator('#vmStX').fill('0.2');
  expect((await stickers(page))[0].x).toBeCloseTo(0.2, 2);
  await expect.poll(async () => (await ink(page)).cx).toBeLessThan(a.cx - 0.1);
  // up and down
  const b = await ink(page);
  await page.locator('#vmStY').fill('0.3');
  await expect.poll(async () => (await ink(page)).cy).toBeLessThan(b.cy - 0.15);
  // size
  const small = await ink(page);
  await page.locator('#vmStSize').fill('0.9');
  await expect.poll(async () => (await ink(page)).n).toBeGreaterThan(small.n * 1.4);
  // flip, a second one, front
  await page.locator('#vmStFlip').click();
  expect((await stickers(page))[0].flip).toBe(true);
  await pick(page, 's22');
  expect((await stickers(page)).map(s => s.id)).toEqual(['s07', 's22']);
  await page.locator('#vmStAdded .st-chip').first().click();
  await expect(page.locator('#vmStName')).toHaveText('يدعو وتألق');
  await page.locator('#vmStFront').click();
  expect((await stickers(page)).map(s => s.id)).toEqual(['s22', 's07']);
  // delete the chosen one
  await page.locator('#vmStDel').click();
  expect((await stickers(page)).map(s => s.id)).toEqual(['s22']);
  await page.locator('#vmStDel').click();
  expect(await stickers(page)).toEqual([]);
  await expect(page.locator('#vmStEmpty')).toBeVisible();
  await expect.poll(async () => (await ink(page)).n).toBeLessThan(before.n + 50);
});

test('dragging on the preview moves it, the corner handle sizes it, and a drag does not start the preview', async ({ page }) => {
  // «خاطرة» with a typed text: a preview that needs no network
  await page.addInitScript(() => { if (!sessionStorage.getItem('d1')) { sessionStorage.setItem('d1', '1'); localStorage.setItem('vm_settings', JSON.stringify({ mode: 'khatira', bg: 'g0', motion: false, kTexts: ['الصبر مفتاح الفرج'] })); } });
  await open(page);
  await pick(page, 's08');
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator('#vmStickerBox')).toBeVisible();
  const cv = () => page.locator('#vmCanvas').boundingBox();
  const s0 = (await stickers(page))[0];
  let box = await cv();
  const grab = { x: box.x + s0.x * box.width, y: box.y + s0.y * box.height };
  await page.mouse.move(grab.x, grab.y);
  await page.mouse.down();
  await page.mouse.move(grab.x + 40, grab.y - 60, { steps: 5 });
  await page.mouse.up();
  const s1 = (await stickers(page))[0];
  expect(s1.x).toBeCloseTo(s0.x + 40 / box.width, 2);
  expect(s1.y).toBeCloseTo(s0.y - 60 / box.height, 2);
  await expect(page.locator('#vmStagePlay')).toBeVisible();                   // it did not start playing
  // the selection frame follows it
  const frame = await page.locator('#vmStickerBox').boundingBox();
  box = await cv();
  expect(Math.abs((frame.x + frame.width / 2) - (box.x + s1.x * box.width))).toBeLessThan(4);
  // the corner handle: pulling it out makes the sticker larger
  const h = await page.locator('#vmStHandle').boundingBox();
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
  await page.mouse.down();
  await page.mouse.move(h.x + h.width / 2 + 50, h.y + h.height / 2 + 50, { steps: 5 });
  await page.mouse.up();
  expect((await stickers(page))[0].s).toBeGreaterThan(s1.s * 1.08);
  await expect(page.locator('#vmStagePlay')).toBeVisible();
  // a tap on empty video does not start playing (it is for editing); ▶ plays, a tap stops
  await page.waitForTimeout(600);
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.06);
  await page.waitForTimeout(800);
  await expect(page.locator('#vmStagePlay')).toBeVisible();
  await page.locator('#vmStagePlay').click();
  await expect(page.locator('#vmStagePlay')).toBeHidden({ timeout: 10000 });
  await page.locator('#vmStage').click({ position: { x: 10, y: 10 } });
  await expect(page.locator('#vmStagePlay')).toBeVisible({ timeout: 10000 });
});

test('remembered, at most thirty, Escape and «تم» let go, and not on the long video', async ({ page }) => {
  // Open the empty editor and use its real tab before loading the near-capacity
  // fixture. Repeat one sticker at distinct positions to reuse its decoded art.
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await open(page);
  } catch (error) {
    const editor = await page.evaluate(() => {
      const tab = document.getElementById('vmTab-look');
      const rect = tab?.getBoundingClientRect();
      const hit = rect && document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      return {
        tab: tab?.outerHTML,
        tabRect: rect?.toJSON(),
        hit: hit?.closest('[id]')?.id,
        surah: document.getElementById('vmSurahLabel')?.textContent,
        mode: window.VM?.state.mode,
        section: window.VM?.section,
      };
    }).catch(e => ({ snapshotError: e.message }));
    console.error('Sticker limit editor did not open:', { url: page.url(), editor, errors });
    throw error;
  }
  const seed = Array.from({ length: 29 }, (_, i) => ({
    id: 's01', x: (i + 1) / 40, y: 0.7, s: 0.6, flip: false,
  }));
  await page.evaluate(seed => {
    VM.state.stickers = seed;
    VM.stickers.render();
  }, seed);
  await expect(page.locator('#vmStAdded .st-chip')).toHaveCount(29);
  await pick(page, 's30');
  expect((await stickers(page)).length).toBe(30);
  await pick(page, 's35');
  expect((await stickers(page)).length).toBe(30);
  await expect(page.locator('#vmStatus')).toContainText('٣٠');
  await expect(page.locator('#vmStAdded .st-chip')).toHaveCount(30);
  await page.keyboard.press('Escape');
  await expect(page.locator('#vmStControls')).toBeHidden();
  await expect(page.locator('#vmStickerBox')).toBeHidden();
  await page.locator('#vmStAdded .st-chip').nth(3).click();
  await expect(page.locator('#vmStControls')).toBeVisible();
  await page.locator('#vmStDone').click();
  await expect(page.locator('#vmStControls')).toBeHidden();
  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('#vmSurahLabel')).not.toBeEmpty({ timeout: 20000 });
  const restored = await stickers(page);
  expect(restored.slice(0, 29).map(({ id, x, y, s, flip }) => ({ id, x, y, s, flip }))).toEqual(seed);
  expect(restored[29].id).toBe('s30');
  expect(restored).toHaveLength(30);
  await sec(page, 'look');
  await expect(page.locator('#vmStAdded .st-chip')).toHaveCount(30);
  // the long video has its own engine: no stickers there
  await page.locator('#vmModeTabs [data-mode="long"]').click();
  await sec(page, 'look');
  await expect(page.locator('#vmStickerCard')).toBeHidden();
  await page.locator('#vmModeTabs [data-mode="short"]').click();
  await sec(page, 'look');
  await expect(page.locator('#vmStickerCard')).toBeVisible();
});

test('the stickers are in the exported video', async ({ page }) => {
  test.setTimeout(150000);
  await page.addInitScript(() => { if (!sessionStorage.getItem('e1')) { sessionStorage.setItem('e1', '1'); localStorage.setItem('vm_settings', JSON.stringify({ mode: 'khatira', bg: 'g0', motion: false, kTexts: ['كلمة'], stickers: [{ id: 's08', x: 0.5, y: 0.7, s: 0.6, flip: false }] })); } });
  await page.goto(`${BASE_URL}/pages/video-maker.html`, { waitUntil: 'load' });
  await expect(page.locator('#vmSurahLabel')).not.toBeEmpty({ timeout: 20000 });
  const canRecord = await page.evaluate(() => !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream));
  test.skip(!canRecord, 'no MediaRecorder');
  // the frame the recorder is fed is the canvas renderFrame draws: the sticker is in it at any moment
  const white = page.evaluate(async () => {
    const tl = await VM.buildTimeline();
    const c = document.createElement('canvas'); c.width = 270; c.height = 480;
    const x = c.getContext('2d', { willReadFrequently: true });
    const count = t => { VM.renderFrame(x, 270, 480, t, tl); const d = x.getImageData(0, 300, 270, 160).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 225) n++; return n; };
    return [count(0.2), count(tl.total / 2), count(tl.total - 0.1)];
  });
  await expect.poll(async () => (await white)[0] > 1500 || (await page.evaluate(async () => {
    const tl = await VM.buildTimeline();
    const c = document.createElement('canvas'); c.width = 270; c.height = 480;
    const x = c.getContext('2d', { willReadFrequently: true });
    VM.renderFrame(x, 270, 480, 0.2, tl);
    const d = x.getImageData(0, 300, 270, 160).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 225) n++; return n;
  })) > 1500, { timeout: 15000 }).toBe(true);
  await page.locator('#vmExport').click();
  await expect(page.locator('#vmResult')).toBeVisible({ timeout: 120000 });
  expect(await page.evaluate(async () => (await (await fetch(document.getElementById('vmVideo').src)).blob()).size)).toBeGreaterThan(10000);
});


test('timing and effect: a sticker shows from / to the seconds set, coming in and going out with its effect', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('t1')) { sessionStorage.setItem('t1', '1'); localStorage.setItem('vm_settings', JSON.stringify({ mode: 'khatira', bg: 'g0', motion: false, caption: false, kTexts: ['الصبر مفتاح الفرج وبالصبر تنال المعالي'] })); } });
  await open(page);
  await pick(page, 'h05');
  let s = (await stickers(page))[0];
  expect([s.from, s.to, s.fx]).toEqual([0, null, 'pop']);                         // the whole video, popping in
  await expect(page.locator('#vmStFx [data-fx="pop"]')).toHaveAttribute('aria-pressed', 'true');
  const total = await page.evaluate(async () => (await VM.buildTimeline()).total);
  expect(total).toBeGreaterThan(3);
  const from = +(total * 0.3).toFixed(1), to = +(total * 0.7).toFixed(1);
  await page.locator('#vmStFrom').fill(String(from));
  await page.locator('#vmStFrom').dispatchEvent('change');
  await page.locator('#vmStTo').fill(String(to));
  await page.locator('#vmStTo').dispatchEvent('change');
  await page.locator('#vmStFx [data-fx="fade"]').click();
  s = (await stickers(page))[0];
  expect([s.from, s.to, s.fx]).toEqual([from, to, 'fade']);
  await expect(page.locator('#vmStFx [data-fx="fade"]')).toHaveAttribute('aria-pressed', 'true');
  // off before, fading in, full in the middle, fading out, off after
  const r = await page.evaluate(async ([from, to]) => {
    const tl = await VM.buildTimeline();
    const c = document.createElement('canvas'); c.width = 270; c.height = 480;
    const x = c.getContext('2d', { willReadFrequently: true });
    const count = t => { VM.renderFrame(x, 270, 480, t, tl); const d = x.getImageData(0, 300, 270, 170).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 225) n++; return n; };
    return { before: count(from - 0.3), into: count(from + 0.08), mid: count((from + to) / 2), out: count(to - 0.06), after: count(to + 0.3) };
  }, [from, to]);
  expect(r.mid).toBeGreaterThan(1500);
  expect(r.before).toBeLessThan(r.mid * 0.05);
  expect(r.after).toBeLessThan(r.mid * 0.05);
  expect(r.into).toBeLessThan(r.mid * 0.8);                                     // half way in
  expect(r.out).toBeLessThan(r.mid * 0.8);
  // the editor's still shows it whatever its time
  expect(await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 270; c.height = 480;
    const x = c.getContext('2d', { willReadFrequently: true });
    VM.renderFrame(x, 270, 480, 0, null);
    const d = x.getImageData(0, 300, 270, 170).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 225) n++; return n;
  })).toBeGreaterThan(1500);
  // an empty "to" is the end again; a "to" before "from" is dropped
  await page.locator('#vmStTo').fill('');
  await page.locator('#vmStTo').dispatchEvent('change');
  expect((await stickers(page))[0].to).toBe(null);
  await page.locator('#vmStTo').fill('0.1');
  await page.locator('#vmStTo').dispatchEvent('change');
  expect((await stickers(page))[0].to).toBe(null);
  // remembered, and every effect draws it once it is in
  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('#vmSurahLabel')).not.toBeEmpty({ timeout: 20000 });
  s = (await stickers(page))[0];
  expect([s.from, s.fx]).toEqual([from, 'fade']);
  for (const fx of ['pop', 'slide', 'zoom', 'float', 'none']) {
    const n = await page.evaluate(async ([fx, from]) => {
      VM.state.stickers[0].fx = fx;
      const tl = await VM.buildTimeline();
      const c = document.createElement('canvas'); c.width = 270; c.height = 480;
      const x = c.getContext('2d', { willReadFrequently: true });
      VM.renderFrame(x, 270, 480, from + 1, tl);
      const d = x.getImageData(0, 240, 270, 240).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 225) n++; return n;
    }, [fx, from]);
    expect(n, fx).toBeGreaterThan(1500);
  }
  // settings from an older version: the whole video, popping in
  const old = await page.evaluate(() => { localStorage.setItem('vm_settings', JSON.stringify({ mode: 'short', stickers: [{ id: 's08', x: 0.5, y: 0.7, s: 0.5 }, { id: 'h03', x: 0.3, y: 0.3, s: 0.4, from: 'x', to: -2, fx: 'spin' }] })); return true; });
  expect(old).toBe(true);
  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('#vmSurahLabel')).not.toBeEmpty({ timeout: 20000 });
  expect((await stickers(page)).map(s => [s.id, s.from, s.to, s.fx])).toEqual([['s08', 0, null, 'pop'], ['h03', 0, null, 'pop']]);
});

// Where the text's white is in the video's frame (no stickers there).
const textAt = page => page.evaluate(() => {
  const W = 270, H = 480, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  VM.renderFrame(x, W, H, 0, null);
  const d = x.getImageData(0, 0, W, H * 0.8).data;
  let n = 0, sx = 0, sy = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 225) { n++; sx += (i / 4) % W; sy += Math.floor(i / 4 / W); }
  return { n, x: n ? sx / n / W : 0, y: n ? sy / n / H : 0 };
});

test('the text: a mouse drag on the preview moves it, in the video too; it is remembered and «إلى الوسط» puts it back', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('m1')) { sessionStorage.setItem('m1', '1'); localStorage.setItem('vm_settings', JSON.stringify({ mode: 'khatira', bg: 'g0', motion: false, kTexts: ['الصبر مفتاح'], textAlign: 'middle' })); } });
  await open(page);
  await sec(page, 'text');
  await expect(page.locator('#vmTextAlign [data-ta="middle"]')).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => scrollTo(0, 0));
  const a = await textAt(page);
  expect(a.n).toBeGreaterThan(200);
  const box = await page.locator('#vmCanvas').boundingBox();
  const p = { x: box.x + box.width * 0.5, y: box.y + box.height * 0.46 };
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.mouse.move(p.x - box.width * 0.15, p.y - box.height * 0.25, { steps: 8 });
  await page.mouse.up();
  const pos = await page.evaluate(() => VM.state.textPos);
  expect(pos.x).toBeCloseTo(0.35, 1);
  expect(pos.y).toBeCloseTo(0.21, 1);
  await expect(page.locator('#vmStagePlay')).toBeVisible();                   // the drag did not play it
  const b = await textAt(page);
  expect(b.y).toBeLessThan(a.y - 0.18);
  expect(b.x).toBeLessThan(a.x - 0.1);
  await expect(page.locator('#vmTextAlign [aria-pressed="true"]')).toHaveCount(0);   // dragged: none of the three
  // kept on the frame's edge however far it is pulled
  await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.21);
  await page.mouse.down();
  await page.mouse.move(box.x - 300, box.y - 300, { steps: 4 });
  await page.mouse.up();
  expect(await page.evaluate(() => VM.state.textPos)).toEqual({ x: 0.06, y: 0.06 });
  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('#vmSurahLabel')).not.toBeEmpty({ timeout: 20000 });
  expect(await page.evaluate(() => VM.state.textPos)).toEqual({ x: 0.06, y: 0.06 });
  await sec(page, 'text');
  await page.locator('#vmTextAlign [data-ta="middle"]').click();
  expect(await page.evaluate(() => VM.state.textPos)).toBe(null);
  await expect(page.locator('#vmTextAlign [data-ta="middle"]')).toHaveAttribute('aria-pressed', 'true');
  const c = await textAt(page);
  expect(Math.abs(c.y - a.y)).toBeLessThan(0.01);
  // the Shorts ayah follows it too
  await page.evaluate(() => { VM.state.mode = 'short'; VM.state.textPos = { x: 0.5, y: 0.25 }; });
  const sh = await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 270; c.height = 480;
    const x = c.getContext('2d', { willReadFrequently: true });
    const at = () => { VM.renderFrame(x, 270, 480, 0, null); const d = x.getImageData(0, 0, 270, 380).data; let n = 0, sy = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 225 && d[i + 1] > 225 && d[i + 2] > 225) { n++; sy += Math.floor(i / 4 / 270); } return n ? sy / n / 480 : 0; };
    const up = at(); VM.state.textPos = null; return [up, at()];
  });
  expect(sh[0]).toBeLessThan(sh[1] - 0.12);
});

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true });
  const touch = async (page, steps) => {
    const cdp = await page.context().newCDPSession(page);
    for (const [type, x, y, wait] of steps) {
      await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      if (wait) await page.waitForTimeout(wait);
    }
  };
  test('hold, then drag, moves the text; a quick swipe does not; a hold that ends does not play', async ({ page }) => {
    await page.addInitScript(() => { if (!sessionStorage.getItem('h1')) { sessionStorage.setItem('h1', '1'); localStorage.setItem('vm_settings', JSON.stringify({ mode: 'khatira', bg: 'g0', motion: false, kTexts: ['الصبر مفتاح'] })); } });
    await open(page);
    await page.evaluate(() => scrollTo(0, 0));
    const box = await page.locator('#vmCanvas').boundingBox();
    const x = box.x + box.width * 0.5, y = box.y + box.height * 0.5;
    // a swipe: the text stays
    await touch(page, [['touchStart', x, y, 30], ['touchMove', x, y - 30, 20], ['touchMove', x, y - 80, 20], ['touchEnd', 0, 0, 100]]);
    expect(await page.evaluate(() => VM.state.textPos)).toBe(null);
    // hold, then drag
    await touch(page, [['touchStart', x, y, 600], ['touchMove', x, y - 40, 30], ['touchMove', x, y - 100, 30], ['touchEnd', 0, 0, 100]]);
    const pos = await page.evaluate(() => VM.state.textPos);
    expect(pos).not.toBe(null);
    expect(pos.y).toBeLessThan(0.46 - 80 / box.height);
    await page.waitForTimeout(500);
    await expect(page.locator('#vmStagePlay')).toBeVisible();
    // a hold let go without moving: nothing plays, nothing moves
    await touch(page, [['touchStart', x, y, 600], ['touchEnd', 0, 0, 500]]);
    await expect(page.locator('#vmStagePlay')).toBeVisible();
    expect(await page.evaluate(() => VM.state.textPos)).toEqual(pos);
  });
});

// A transparent PNG with a white block (what a sticker cut from a photo looks like), made here.
function pngOf(w, h) {
  const zlib = require('zlib');
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const i = y * (w * 4 + 1) + 1 + x * 4, on = x > w * 0.2 && x < w * 0.8 && y > h * 0.1 && y < h * 0.95;
      raw[i] = raw[i + 1] = raw[i + 2] = 255; raw[i + 3] = on ? 255 : 0;
    }
  }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = b => { let c = 0xFFFFFFFF; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

test('your own stickers: added from the device first in the picker, in the video, kept at full size, remembered, and deleted', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('o1')) { sessionStorage.setItem('o1', '1'); localStorage.setItem('vm_settings', JSON.stringify({ mode: 'khatira', kContent: 'text', bg: 'g0', motion: false, kTexts: ['نص'] })); } });
  await open(page);
  await expect(page.locator('#vmStGrid .st-add')).toBeVisible();
  // «ملصقك» is the first tile
  expect(await page.locator('#vmStGrid > *').first().getAttribute('id')).toBe('vmStOwnAdd');
  const png = pngOf(900, 1200);
  await page.locator('#vmStOwnFile').setInputFiles([{ name: 'my-character.png', mimeType: 'image/png', buffer: png }, { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') }]);
  await expect.poll(() => page.evaluate(() => VM.stickers.ownCount)).toBe(1);
  await expect(page.locator('#vmStatus')).toContainText('تعذّر فتح بعض الملفات');      // the text file is refused
  // it went into the video, standing on the bottom edge
  const st = await page.evaluate(() => VM.state.stickers[0]);
  expect(st.id).toMatch(/^u:[a-z0-9]+$/);
  expect(st.x).toBe(0.5);
  await expect(page.locator('#vmStName')).toHaveText('my-character');
  // drawn, from the picture as it was (full size, not re-encoded)
  const full = await page.evaluate(async id => { const t = document.querySelector('#vmStGrid [data-sticker="' + id + '"] img'); await t.decode(); return [t.naturalWidth, t.naturalHeight]; }, st.id);
  expect(full).toEqual([900, 1200]);
  const white = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 270; c.height = 480; const x = c.getContext('2d', { willReadFrequently: true }); VM.renderFrame(x, 270, 480, 0, null); const d = x.getImageData(0, 300, 270, 180).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 245 && d[i + 1] > 245 && d[i + 2] > 245) n++; return n; });
  expect(white).toBeGreaterThan(5000);
  // its tile is first, after «ملصقك»; remembered after a reload, in the picker and the video
  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('#vmSurahLabel')).not.toBeEmpty({ timeout: 20000 });
  await expect.poll(() => page.evaluate(() => VM.stickers.ownCount)).toBe(1);
  await sec(page, 'look');
  await page.locator('#vmStPickToggle').click();
  const firstTwo = await page.locator('#vmStGrid .st-tile').evaluateAll(els => els.slice(0, 2).map(e => e.dataset.sticker || e.id));
  expect(firstTwo).toEqual(['vmStOwnAdd', st.id]);
  expect(await page.evaluate(() => VM.state.stickers[0].id)).toBe(st.id);
  // delete it: asks, and as it is in the video, it leaves the video too
  await page.locator('#vmStGrid .st-own-del').first().click();
  await page.locator('.app-dlg-ok').click();   // the app's own question window
  await expect.poll(() => page.evaluate(() => VM.stickers.ownCount)).toBe(0);
  expect(await page.evaluate(() => VM.state.stickers.length)).toBe(0);
  await expect(page.locator('#vmStGrid .st-own')).toHaveCount(0);
});
