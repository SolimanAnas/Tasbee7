// «تحميل كتب PDF» (pages/books.html): the «رسالة الحرمين» library — list, search, save for
// offline reading, the device file, delete — and its row in the home download center.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:8080';
// A real, tiny two-page vector PDF; offsets are computed so PDF.js can parse it.
// No production book assets or network downloads are required in CI.
function fixturePdf() {
  const stream = '0 0 0 rg 20 20 180 180 re f';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 220 220] /Resources << >> /Contents 5 0 R >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 220 220] /Resources << >> /Contents 5 0 R >>',
    '<< /Length ' + Buffer.byteLength(stream) + ' >>\nstream\n' + stream + '\nendstream',
  ];
  let pdf = '%PDF-1.4\n', offsets = [0];
  objects.forEach((obj,i) => { offsets.push(Buffer.byteLength(pdf)); pdf += (i+1) + ' 0 obj\n' + obj + '\nendobj\n'; });
  const xref = Buffer.byteLength(pdf);
  pdf += 'xref\n0 ' + offsets.length + '\n0000000000 65535 f \n' + offsets.slice(1).map(n=>String(n).padStart(10,'0') + ' 00000 n \n').join('');
  return Buffer.from(pdf + 'trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
}
const FIXTURE_PDF = fixturePdf();

const LIB = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'books', 'risala.json'), 'utf8'));
test.use({ serviceWorkers: 'block', acceptDownloads: true });

test.beforeEach(async ({ page, context }) => {
  await context.addInitScript(() => { try { localStorage.setItem('zad_lang', 'ar'); } catch { /* storage blocked */ } });
  await page.route(url => !url.href.startsWith(BASE_URL), route => route.abort());
  // the publisher's PDFs: a small stand-in with CORS, as risala.prh.gov.sa sends it
  await page.route(/risala\.prh\.gov\.sa\/storage\/contents\/.+\.pdf$/, route => route.fulfill({
    status: 200, headers: { 'Content-Type': 'application/pdf', 'Access-Control-Allow-Origin': '*' }, body: FIXTURE_PDF,
  }));
});

test('the library: every book with its author, pages and size, in its category', async ({ page }) => {
  expect(LIB.books.length).toBeGreaterThanOrEqual(19);
  for (const b of LIB.books) {
    expect(b.title && b.author && b.desc && b.pages > 0 && b.size > 0).toBeTruthy();
    expect(b.pdf).toMatch(/^https:\/\/risala\.prh\.gov\.sa\/storage\/contents\/\d+\/.+\.pdf$/i);
    expect(fs.existsSync(path.join(__dirname, '..', b.cover))).toBe(true);
  }
  // the owner asked for these two to stay in the list
  expect(LIB.books.map(b => b.title)).toEqual(expect.arrayContaining(['حصن المسلم من أذكار الكتاب والسنة', 'الدعاء من الكتاب والسنة']));
  await page.goto(`${BASE_URL}/pages/books.html`, { waitUntil: 'load' });
  await expect(page.locator('.bk-list > .tile')).toHaveCount(LIB.books.length);
  await expect(page.locator('.bk-cat')).toHaveCount(LIB.cats.length);
  const card = page.locator('#risala-106');
  const book = LIB.books.find(b => b.id === 'risala-106');
  await card.locator('[data-act="info"]').click();
  const detail = page.getByRole('dialog');
  await expect(detail).toBeVisible();
  await expect(detail.locator('#bookTitle')).toHaveText(book.title);
  await expect(detail.locator('.bk-author')).toContainText('بن باز');
  await expect(detail.locator('.bk-desc')).toHaveText(book.desc);
  await expect(detail.locator('.bk-meta span').nth(0)).toContainText('صفحة');
  await expect(detail.locator('.bk-meta span').nth(1)).toHaveText(/\d/);
  await detail.locator('form button').click();
  await expect(detail).toBeHidden();
  // search ignores the vowel marks
  await page.fill('#bkSearch', 'العثيمين');
  await expect(page.locator('.bk-list > .tile')).toHaveCount(LIB.books.filter(b => b.author.includes('العثيمين')).length);
  await page.fill('#bkSearch', '');
  await page.click('#bkChips [data-cat="hajj"]');
  await expect(page.locator('.bk-list > .tile')).toHaveCount(LIB.books.filter(b => b.cat === 'hajj').length);
});

test('download: kept on the device, handed to the downloads, listed, deleted', async ({ page }) => {
  await page.goto(`${BASE_URL}/pages/books.html`, { waitUntil: 'load' });
  const card = page.locator('#risala-106');
  const dl = page.waitForEvent('download');
  await card.locator('[data-act="save"]').click();
  expect((await dl).suggestedFilename()).toMatch(/\.pdf$/);
  await card.locator('[data-act="info"]').click();
  const detail = page.getByRole('dialog');
  await expect(detail.locator('[data-act="del"]')).toBeVisible();
  await detail.locator('form button').click();
  await expect(detail).toBeHidden();
  await expect(page.locator('#bkChips [data-cat="saved"] .n')).toHaveText('1');
  const keys = await page.evaluate(async () => (await (await caches.open('quran-offline-books-v1')).keys()).map(r => r.url));
  expect(keys).toEqual([LIB.books.find(b => b.id === 'risala-106').pdf]);
  // Cached bytes must render inside the page even when pop-ups are impossible.
  // All external requests are already blocked by the beforeEach routing.
  await page.evaluate(() => { window.open = () => { throw new Error('unexpected PDF popup'); }; });
  await card.locator('[data-act="read"]').first().click();
  await expect(page.locator('#bkReader')).toBeVisible();
  await expect(page.locator('#bkReaderScroll .rd-page.current canvas')).toBeVisible();
  await expect(page.locator('#bkReaderTotal')).toHaveText('/ 2');
  await page.locator('#bkReaderNext').click();
  await expect(page.locator('#bkReaderPage')).toHaveValue('2');
  await expect(page.locator('#bkReaderScroll .rd-page.current canvas')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#bkReader')).toBeHidden();
  await page.click('#bkChips [data-cat="saved"]');
  await expect(page.locator('.bk-list > .tile')).toHaveCount(1);
  // the download center counts it
  await page.goto(`${BASE_URL}/index.html`, { waitUntil: 'load' });
  await page.evaluate(() => openDownloadsSheet());
  await expect(page.locator('#dlBooksDesc')).toContainText('1');
  await expect(page.locator('#dlBooks')).toHaveAttribute('onclick', /pages\/books\.html/);
  // delete
  await page.goto(`${BASE_URL}/pages/books.html`, { waitUntil: 'load' });
  await card.locator('[data-act="info"]').click();
  await detail.locator('[data-act="del"]').click();
  await page.locator('.app-dlg-ok').click();   // the app's own question window
  await expect(page.locator('#risala-106 [data-act="save"]')).toBeVisible();
  await expect(page.locator('#bkChips [data-cat="saved"] .n')).toHaveText('0');
  expect(await page.evaluate(async () => (await (await caches.open('quran-offline-books-v1')).keys()).length)).toBe(0);
});

test('a reply that is not a PDF is never kept', async ({ page }) => {
  await page.route(/risala\.prh\.gov\.sa\/storage\/contents\/.+\.pdf$/, route => route.fulfill({ status: 200, headers: { 'Content-Type': 'text/html', 'Access-Control-Allow-Origin': '*' }, body: '<html>error</html>' }));
  await page.goto(`${BASE_URL}/pages/books.html`, { waitUntil: 'load' });
  await page.locator('#risala-63 [data-act="save"]').click();
  await expect(page.locator('#toast')).toHaveClass(/show/);
  await expect(page.locator('#risala-63 [data-act="save"]')).toBeVisible();
  expect(await page.evaluate(async () => (await (await caches.open('quran-offline-books-v1')).keys()).length)).toBe(0);
});

// ----- the R2 copy first, the publisher when it fails -----
const STUB = '%PDF-1.4\n% mirror\n%%EOF\n';
const PDF_HEADERS = { 'Content-Type': 'application/pdf', 'Access-Control-Allow-Origin': '*' };

test('every book has a mirror copy and its checksum, beside the publisher\'s URL', () => {
  for (const b of LIB.books) {
    expect(b.mirror).toBe('https://pub-bb3fdddd99e048e49879278c91d1faec.r2.dev/' + b.pdf.split('/storage/')[1]);
    expect(b.sha256).toMatch(/^[0-9a-f]{64}$/);
  }
});

async function openWithMirror(page, reply) {
  const hits = [];
  const sha256 = require('crypto').createHash('sha256').update(STUB).digest('hex');
  const lib = { ...LIB, books: LIB.books.map(b => ({ ...b, size: Buffer.byteLength(STUB), sha256 })) };
  await page.route('**/data/books/risala.json', r => r.fulfill({ json: lib }));
  await page.route(/r2\.dev\/contents\//, r => { hits.push('mirror'); return reply(r); });
  page.on('request', q => { if (q.url().includes('risala.prh.gov.sa/storage/')) hits.push('publisher'); });
  await page.goto(`${BASE_URL}/pages/books.html`, { waitUntil: 'load' });
  await expect.poll(() => hits.length).toBe(1);   // the probe
  hits.length = 0;
  return hits;
}
const savedKeys = page => page.evaluate(async () => (await (await caches.open('quran-offline-books-v1')).keys()).map(r => r.url));
const book106 = LIB.books.find(b => b.id === 'risala-106');

test('mirror: used first, and the book is kept under the publisher\'s URL', async ({ page }) => {
  const hits = await openWithMirror(page, r => r.fulfill({ headers: PDF_HEADERS, body: STUB }));
  await page.locator('#risala-106 [data-act="save"]').click();
  await expect.poll(() => savedKeys(page)).toEqual([book106.pdf]);
  expect(hits).toEqual(['mirror']);
});

for (const [name, reply] of [
  ['is down', r => r.abort()],
  ['answers 404', r => r.fulfill({ status: 404, headers: PDF_HEADERS, body: 'none' })],
  ['serves a page', r => r.fulfill({ headers: PDF_HEADERS, body: '<html></html>' })],
  ['serves another file', r => r.fulfill({ headers: PDF_HEADERS, body: STUB.replace('mirror', 'MIRROR') })],
]) {
  test(`mirror ${name}: the publisher is used`, async ({ page }) => {
    const hits = await openWithMirror(page, reply);
    await page.locator('#risala-106 [data-act="save"]').click();
    await expect.poll(() => savedKeys(page)).toEqual([book106.pdf]);
    expect(hits).toEqual(['mirror', 'publisher']);
  });
}

for (const [name, reply, want] of [
  ['mirror up', r => r.fulfill({ headers: PDF_HEADERS, body: STUB }), book106.mirror],
  ['mirror down', r => r.abort(), book106.pdf],
]) {
  test(`reading an unsaved book, ${name}`, async ({ page }) => {
    await openWithMirror(page, reply);
    await page.evaluate(() => { window.__opened = []; window.open = u => { window.__opened.push(String(u)); return {}; }; });
    await expect(async () => {
      await page.evaluate(() => { window.__opened.length = 0; });
      await page.locator('#risala-106 [data-act="read"]').first().click();
      expect(await page.evaluate(() => window.__opened)).toEqual([want]);
    }).toPass();
  });
}

test('a book saved before the mirror is still saved, with nothing downloaded again', async ({ page }) => {
  await page.goto(`${BASE_URL}/pages/books.html`, { waitUntil: 'load' });
  await page.evaluate(async url => (await caches.open('quran-offline-books-v1')).put(url, new Response('%PDF-1.4 old', { headers: { 'Content-Type': 'application/pdf' } })), book106.pdf);
  await page.reload({ waitUntil: 'load' });
  await expect(page.locator('#bkChips [data-cat="saved"] .n')).toHaveText('1');
  await expect(page.locator('#risala-106 [data-act="save"]')).toHaveCount(0);
});

test('the reader: scrolls, remembers the page, zooms, night pages, tap hides the bars', async ({ page }) => {
  await page.goto(`${BASE_URL}/pages/books.html`, { waitUntil: 'load' });
  await page.locator('#risala-106 [data-act="save"]').first().click();
  await expect(page.locator('#risala-106 [data-act="file"]')).toBeVisible();
  const read = () => page.locator('#risala-106 [data-act="read"]').first().click();
  const current = page.locator('#bkReaderScroll .rd-page.current');
  await read();
  await expect(page.locator('#bkReaderScroll .rd-page canvas')).toHaveCount(2);
  await expect(page.locator('#bkReaderNote')).toBeHidden();

  await page.locator('#bkReaderScroll').evaluate(el => { el.scrollTop = el.scrollHeight; });
  await expect(page.locator('#bkReaderPage')).toHaveValue('2');
  await page.locator('#bkReaderClose').click();
  await read();
  await expect(current).toHaveAttribute('data-page', '2');
  await expect(page.locator('#bkReaderNote')).toBeVisible();
  await page.locator('#bkReaderRestart').click();
  await expect(current).toHaveAttribute('data-page', '1');
  await page.locator('#bkReaderSlider').fill('2');
  await expect(page.locator('#bkReaderPage')).toHaveValue('2');

  const width = () => current.evaluate(el => el.offsetWidth);
  const before = await width();
  await page.locator('#bkReaderZoomIn').click();
  expect(await width()).toBeGreaterThan(before * 1.4);
  // read both in one go: the canvas is swapped while it redraws
  await expect.poll(() => page.evaluate(() => {
    const el = document.querySelector('#bkReaderScroll .rd-page.current'), c = el?.querySelector('canvas');
    return c ? c.width / el.offsetWidth : 0;
  })).toBeGreaterThanOrEqual(0.99);
  await page.locator('#bkReaderZoomOut').click();
  expect(await width()).toBe(before);
  await current.dblclick();
  expect(await width()).toBeGreaterThan(before * 2);
  await current.dblclick();
  expect(await width()).toBe(before);

  await page.locator('#bkReaderNight').click();
  await expect(page.locator('#bkReader')).toHaveClass(/night/);
  await current.click();
  await expect(page.locator('#bkReader')).toHaveClass(/immersive/);
  await current.click();
  await expect(page.locator('#bkReader')).not.toHaveClass(/immersive/);
});

test.describe('offline PDF rendering with the actual service worker', () => {
  test.use({ serviceWorkers: 'allow' });
  test('a previously saved book renders offline without opening a new window', async ({ page, context }) => {
    test.setTimeout(120000);
    await page.goto(`${BASE_URL}/pages/books.html`, { waitUntil: 'load' });
    await expect(page.locator('#risala-106')).toBeVisible();
    await page.evaluate(async ([url, bytes]) => {
      await (await caches.open('quran-offline-books-v1')).put(url, new Response(Uint8Array.from(bytes), { headers: { 'Content-Type': 'application/pdf' } }));
    }, [book106.pdf, Array.from(FIXTURE_PDF)]);
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated', null, { timeout: 90000 });
    // The newly bundled reader must be precached before we go offline.
    const cacheName = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8').match(/const CACHE_NAME = "(zad-muslim-v\d+)";/)[1];
    const cached = await page.evaluate(async name => {
      if (!await caches.has(name)) return [false,false];
      const cache = await caches.open(name);
      return Promise.all(['pdf.min.mjs','pdf.worker.min.mjs'].map(async name => !!await cache.match(new URL('../js/vendor/pdfjs/' + name, location.href))));
    }, cacheName);
    expect(cached).toEqual([true,true]);
    await page.reload({ waitUntil: 'load' });
    await expect(page.locator('#risala-106 [data-act="file"]')).toBeVisible();
    await context.setOffline(true);
    await page.evaluate(() => { window.open = () => { throw new Error('unexpected PDF popup'); }; });
    await page.locator('#risala-106 [data-act="read"]').first().click();
    await expect(page.locator('#bkReaderScroll .rd-page.current canvas')).toBeVisible();
    await expect(page.locator('#bkReaderTotal')).toHaveText('/ 2');
    await page.locator('#bkReaderNext').click();
    await expect(page.locator('#bkReaderPage')).toHaveValue('2');
    await expect(page.locator('#bkReaderScroll .rd-page.current canvas')).toBeVisible();
    await page.locator('#bkReaderClose').click();
    await expect(page.locator('#bkReader')).toBeHidden();
  });
});
