// «تحميل كتب PDF» (pages/books.html): the «رسالة الحرمين» library — list, search, save for
// offline reading, the device file, delete — and its row in the home download center.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:8080';
const LIB = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'books', 'risala.json'), 'utf8'));
test.use({ serviceWorkers: 'block', acceptDownloads: true });

test.beforeEach(async ({ page, context }) => {
  await context.addInitScript(() => { try { localStorage.setItem('zad_lang', 'ar'); } catch { /* storage blocked */ } });
  await page.route(url => !url.href.startsWith(BASE_URL), route => route.abort());
  // the publisher's PDFs: a small stand-in with CORS, as risala.prh.gov.sa sends it
  await page.route(/risala\.prh\.gov\.sa\/storage\/contents\/.+\.pdf$/, route => route.fulfill({
    status: 200, headers: { 'Content-Type': 'application/pdf', 'Access-Control-Allow-Origin': '*' }, body: '%PDF-1.4\n% test\n%%EOF\n',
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
  // offline, the saved book still opens (from the device)
  await page.context().setOffline(true);
  await page.evaluate(() => { window.__opened = []; window.open = u => { window.__opened.push(String(u)); return {}; }; });
  await card.locator('[data-act="read"]').first().click();
  await expect.poll(() => page.evaluate(() => window.__opened)).toEqual([expect.stringMatching(/^blob:/)]);
  await page.context().setOffline(false);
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
