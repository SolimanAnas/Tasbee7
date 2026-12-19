// «توقيت النصوص»: your own texts over «آيات» (a recitation) are timed to it, by tapping along as
// it plays, on the ayat (and the reciter's pauses), or spread evenly as before; the times are each
// text's own (kOpts a / b), so the timeline, undo and the script follow them.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:8080';
test.use({ serviceWorkers: 'block', viewport: { width: 412, height: 915 } });
const sec = (page, name) => expect(async () => {
  const tab = page.locator('#vmTab-' + name);
  if ((await tab.getAttribute('aria-selected')) !== 'true') await tab.click({ timeout: 2000 });
  await expect(tab).toHaveAttribute('aria-selected', 'true', { timeout: 500 });
}).toPass({ timeout: 15000 });

// al-Fatiha 1–5 (tests/fixtures/khatira): the clip starts at 0.7 s; the ayat start 3.7, 7.2, 9.4
// and 12.25 s into it
const AYAH_STARTS = [3.7, 7.2, 9.4, 12.25];
async function mockQuranCom(page) {
  const FIX = path.join(__dirname, 'fixtures', 'khatira');
  const META = fs.readFileSync(path.join(FIX, '1.json'), 'utf8'), file = fs.readFileSync(path.join(FIX, 'cbr.mp3'));
  await page.route(/api\.qurancdn\.com\/api\/qdc\/audio\/reciters\/\d+\/audio_files/, route => route.fulfill({ status: 200, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }, body: META }));
  await page.route(/download\.quranicaudio\.com\/qdc\/.+\.mp3$/, route => {
    const h = { 'Content-Type': 'audio/mpeg', 'Access-Control-Allow-Origin': '*', 'Access-Control-Expose-Headers': 'Content-Length, Content-Range', 'Accept-Ranges': 'bytes' };
    const m = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range || '');
    if (!m) return route.fulfill({ status: 200, headers: { ...h, 'Content-Length': String(file.length) }, body: file });
    const a = +m[1], b = Math.min(file.length - 1, m[2] ? +m[2] : file.length - 1);
    route.fulfill({ status: 206, headers: { ...h, 'Content-Range': `bytes ${a}-${b}/${file.length}`, 'Content-Length': String(b - a + 1) }, body: file.subarray(a, b + 1) });
  });
}
async function open(page, texts) {
  await page.addInitScript(texts => {
    if (sessionStorage.getItem('q')) return;
    sessionStorage.setItem('q', '1');
    localStorage.setItem('zad_lang', 'ar');
    localStorage.setItem('vm_settings', JSON.stringify({ mode: 'khatira', kContent: 'text', ktAudio: 'quran', bg: 'g0', motion: false, surah: 1, from: 1, to: 5, kReciter: 7, miniPreview: false, kTexts: texts }));
  }, texts);
  await page.route(url => !url.href.startsWith(BASE_URL), route => route.abort());
  await mockQuranCom(page);
  await page.goto(`${BASE_URL}/pages/video-maker.html`, { waitUntil: 'load' });
  await expect(page.locator('#vmSurahLabel')).not.toBeEmpty({ timeout: 20000 });
  await expect.poll(() => page.evaluate(() => VM.history.started)).toBe(true);
  await sec(page, 'audio');
}
// each text's start and end, in seconds of the recitation
const starts = page => page.evaluate(async () => {
  const tl = await VM.buildTimeline();
  const a = tl.audio[0].start;
  return { items: tl.items.map(it => [+(it.start - a).toFixed(2), +(it.end - a).toFixed(2)]), dur: tl.audio[0].dur };
});

test('«على الآيات»: each text starts with an ayah; «توزيع متساوٍ» and ↶ bring the even spread back', async ({ page }) => {
  await open(page, ['الحمد لله على نعمه', 'نسأله العون', 'ونرجو رحمته']);
  await expect(page.locator('#vmKqCard')).toBeVisible();
  await expect(page.locator('#vmKqState')).toHaveText('موزّعة بالتساوي على التلاوة');
  await expect(page.locator('#vmKqEven')).toBeHidden();
  const even = await starts(page);
  await page.locator('#vmKqAyat').click();
  await expect(page.locator('#vmStatus')).toContainText('بدأ كل نص مع آية');
  await expect(page.locator('#vmKqState')).toHaveText('موقّتة مع التلاوة');
  const r = await starts(page);
  expect(r.items[0][0]).toBeCloseTo(0, 1);
  for (const [a] of r.items.slice(1)) expect(AYAH_STARTS.some(s => Math.abs(s - a) < 0.05), 'starts on an ayah: ' + a).toBe(true);
  // one after the other, and the last ends with the recitation
  for (let i = 1; i < r.items.length; i++) expect(r.items[i][0]).toBeCloseTo(r.items[i - 1][1], 2);
  expect(r.items[2][1]).toBeCloseTo(r.dur, 1);
  // the times show on each text (in «المحتوى») and in the script
  expect(await page.evaluate(() => VM.currentScript())).toMatch(/\[0:0\d(\.\d+)? - 0:0\d(\.\d+)?\] الحمد لله على نعمه/);
  // undo, then «توزيع متساوٍ»
  await page.waitForTimeout(450);
  await page.locator('#vmUndo').click();
  expect((await starts(page)).items).toEqual(even.items);
  await page.locator('#vmRedo').click();
  await expect(page.locator('#vmKqEven')).toBeVisible();
  await page.locator('#vmKqEven').click();
  expect((await starts(page)).items).toEqual(even.items);
  await expect(page.locator('#vmKqState')).toHaveText('موزّعة بالتساوي على التلاوة');
});

test('«مزامنة بالنقر»: the recitation plays, each tap starts the next text; − / + fine-tune; saved, the video follows', async ({ page }) => {
  await open(page, ['أولاً', 'ثانياً', 'ثالثاً']);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.locator('#vmKqOpen').click();
  const sheet = page.locator('#vmKqSyncSheet');
  await expect(sheet).toHaveClass(/active/);
  await expect(page.locator('#vmKqCount')).toHaveText('النص ١ من ٣');
  await expect(page.locator('#vmKqText')).toHaveText('أولاً');
  await expect(page.locator('#vmKqMarkLabel')).toHaveText('▶ ابدأ التلاوة');
  // the first press starts the recitation; then one press per text
  await page.locator('#vmKqMark').click();
  await expect(page.locator('#vmKqMarkLabel')).toHaveText('النص ٢ يبدأ هنا');
  await page.waitForTimeout(1500);
  // Dispatch the duplicate in the same browser task. Separate Playwright actions can
  // exceed the 300 ms guard under load and turn the duplicate into a valid mark.
  await page.locator('#vmKqMark').evaluate(button => { button.click(); button.click(); });
  await expect(page.locator('#vmKqText')).toHaveText('ثانياً');
  await expect(page.locator('#vmKqMarkLabel')).toHaveText('النص ٣ يبدأ هنا');
  await page.waitForTimeout(1500);
  await page.locator('#vmKqMark').click();
  await expect(page.locator('#vmKqMarkLabel')).toHaveText('كل النصوص موقّتة');
  await expect(page.locator('#vmKqMark')).toBeDisabled();
  await expect(page.locator('#vmKqStatus')).toHaveText('كل النصوص موقّتة. استمع للتأكد ثم احفظ.');
  await expect(page.locator('#vmKqMarks .kq-mark')).toHaveCount(3);
  // pause, fine-tune the third start by −0.1 twice
  await page.locator('#vmKqPlay').click();
  const t3 = +(await page.locator('#vmKqAt').inputValue());
  expect(t3).toBeGreaterThan(2.6);
  expect(t3).toBeLessThan(4.5);
  await page.locator('#vmKqMinus').click();
  await page.locator('#vmKqMinus').click();
  await expect(page.locator('#vmKqAt')).toHaveValue((t3 - 0.2).toFixed(1));
  // undo the last tap and tap again
  await page.locator('#vmKqUndo').click();
  await expect(page.locator('#vmKqMarkLabel')).toHaveText('▶ تابع التلاوة');      // paused: it goes on from a moment before
  await expect(page.locator('#vmKqMarks .kq-mark')).toHaveCount(2);
  await page.locator('#vmKqMark').click();                       // plays again (from a second before)
  await page.waitForTimeout(1400);
  await page.locator('#vmKqMark').click();
  await expect(page.locator('#vmKqMarks .kq-mark')).toHaveCount(3);
  const marks = await page.evaluate(() => [...document.querySelectorAll('#vmKqMarks .kq-mark')].map(m => parseFloat(m.style.insetInlineStart)));
  expect(marks[0]).toBe(0);
  expect(marks[1]).toBeGreaterThan(marks[0]);
  expect(marks[2]).toBeGreaterThan(marks[1]);
  // save: the video's texts start where they were tapped
  await page.locator('#vmKqSave').click();
  await expect(sheet).not.toHaveClass(/active/);
  await expect(page.locator('#vmStatus')).toContainText('حُفظ توقيت النصوص');
  await expect(page.locator('#vmKqState')).toHaveText('موقّتة مع التلاوة');
  const r = await starts(page);
  expect(r.items[0][0]).toBeCloseTo(0, 1);
  expect(r.items[1][0]).toBeGreaterThan(1.2);
  expect(r.items[1][0]).toBeLessThan(2.6);
  expect(r.items[2][0]).toBeGreaterThan(r.items[1][0] + 1);
  expect(r.items[2][1]).toBeCloseTo(r.dur, 1);
  // opened again: the saved starts, to listen to and change
  await page.locator('#vmKqOpen').click();
  await expect(page.locator('#vmKqMarks .kq-mark')).toHaveCount(3);
  await expect(page.locator('#vmKqMarkLabel')).toHaveText('كل النصوص موقّتة');
  // Escape closes it without changing anything
  await page.locator('#vmKqMinus').click();
  await page.keyboard.press('Escape');
  await expect(sheet).not.toHaveClass(/active/);
  expect((await starts(page)).items).toEqual(r.items);
  expect(errors).toEqual([]);
});

test('the texts not tapped share what is left of the recitation; the sheet needs a text', async ({ page }) => {
  await open(page, ['أ', 'ب', 'ج', 'د']);
  await page.locator('#vmKqOpen').click();
  await page.locator('#vmKqMark').click();
  await page.waitForTimeout(1200);
  await page.locator('#vmKqMark').click();
  await page.locator('#vmKqSave').click();
  const r = await starts(page);
  expect(r.items.length).toBe(4);
  const rest = (r.dur - r.items[1][0]) / 3;
  expect(r.items[2][0]).toBeCloseTo(r.items[1][0] + rest, 1);
  expect(r.items[3][0]).toBeCloseTo(r.items[1][0] + 2 * rest, 1);
  // no text: says so, no sheet
  await page.evaluate(() => { VM.state.kTexts = ['']; VM.state.kOpts = [null]; });
  await page.locator('#vmKqOpen').click();
  await expect(page.locator('#vmStatus')).toHaveText('اكتب نصاً أولاً');
  await expect(page.locator('#vmKqSyncSheet')).not.toHaveClass(/active/);
});
