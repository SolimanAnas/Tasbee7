const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LS = process.argv[2].split(','), OUT = path.join(process.cwd(), 'tmp-shots'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch(); const rep = {};
 for (const L of LS) for (const th of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(s => { localStorage.setItem('zad_lang', s[0]); localStorage.setItem('themeMode', s[1]); }, [L, th]);
  const live = th === 'light' && ['en', 'ur', 'ml'].includes(L);
  await ctx.route(u => u.hostname !== 'localhost' && !(live && u.hostname === 'risala.prh.gov.sa'), r => r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  const shot = n => p.screenshot({ path: path.join(OUT, `${L}-${th}-${n}.jpg`), type: 'jpeg', quality: 72 });
  await p.goto('http://localhost:8080/pages/books.html', { waitUntil: 'load' });
  await p.waitForSelector('.tile'); await p.evaluate(() => document.fonts.ready.then(() => 1)); await p.waitForTimeout(600);
  await shot('1top');
  if (th === 'light') { await p.evaluate(() => scrollTo(0, 620)); await p.waitForTimeout(400); await shot('2mid'); }
  const q = fs.existsSync(`data/books/risala/${L}.json`) ? JSON.parse(fs.readFileSync(`data/books/risala/${L}.json`)).books : {};
  const id = (q['risala-251'] || q['risala-57'] || { id: 251 }).id;
  await p.evaluate(i => document.querySelector(`#risala-${i} .inspect`).click(), id); await p.waitForTimeout(500); await shot('3info');
  rep[`${L}-${th}`] = await p.evaluate(() => ({ page: document.documentElement.scrollWidth, small: [...document.querySelectorAll('#bkLangs button, .tile .title')].filter(e => e.scrollWidth > e.clientWidth + 1).length, title: document.getElementById('bookTitle').textContent }));
  if (live) { await p.evaluate(() => document.querySelector('#detail [data-act="save"]').click());
   try { await p.waitForSelector('#detail [data-act="file"]', { timeout: 60000 }); await p.evaluate(() => document.querySelector('#detail [data-act="read"]').click());
    await p.waitForSelector('#bkReaderScroll .rd-page.current canvas', { timeout: 30000 }); await p.fill('#bkReaderPage', '9'); await p.press('#bkReaderPage', 'Enter'); await p.waitForTimeout(2500);
    rep[`${L}-${th}`].reader = await p.textContent('#bkReaderTotal'); await shot('4reader'); } catch (e) { rep[`${L}-${th}`].reader = 'FAILED ' + e.message.slice(0, 200); await shot('4fail'); } }
  rep[`${L}-${th}`].errs = errs; await ctx.close(); }
 fs.writeFileSync(path.join(OUT, `report-${LS[0]}.json`), JSON.stringify(rep, null, 1)); await b.close(); })();
