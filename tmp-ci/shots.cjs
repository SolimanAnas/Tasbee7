const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LS = ['tr','ckb','ur','hi','bn','id','fr','es','ml','fa','en']; const OUT = path.join(process.cwd(), 'tmp-shots');
const Z = [['hisn', 27], ['hisn', 1], ['nawawi', 35], ['qudsi', 7], ['qudsi', 2]];
(async () => { const b = await chromium.launch(); const rep = {};
 const one = async (L, th, W) => {
  const ctx = await b.newContext({ viewport: { width: W, height: 740 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(s => { localStorage.setItem('zad_lang', s[0]); localStorage.setItem('themeMode', s[1]); }, [L, th]);
  await ctx.route(u => u.hostname !== 'localhost', r => r.abort());
  for (const [bk, n] of (th === 'light' ? Z : Z.slice(1, 4))) { const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); const k = `${L}-${th}-${W}-${bk}${n}`;
   try { await p.goto(`http://localhost:8080/pages/${bk}.html#${n}`, { waitUntil: 'load' }); if (!(await p.locator('#tTrans.on').count())) await p.locator('#tTrans').click(); await p.evaluate(() => document.fonts.ready.then(() => 1)); await p.waitForTimeout(500);
   rep[k] = await p.evaluate(() => { const t = [...document.querySelectorAll('#rInner .trans')]; return { n: t.length, over: t.filter(e => e.scrollWidth > e.clientWidth + 1).length, page: document.documentElement.scrollWidth, credit: (document.querySelector('.tr-credit') || {}).textContent }; }); rep[k].errs = errs;
   if (th !== 'light' || W === 360) { await p.evaluate(() => document.querySelector('#rInner .trans').scrollIntoView({ block: 'center' })); await p.waitForTimeout(150); await p.screenshot({ path: path.join(OUT, k + '.jpg'), type: 'jpeg', quality: 60 });
    if (bk === 'qudsi' && n === 7 && L !== 'en') { await p.locator('.tr-show').click(); await p.waitForTimeout(150); await p.screenshot({ path: path.join(OUT, k + '-en.jpg'), type: 'jpeg', quality: 60 }); }
    if (n === 1 || n === 2) { await p.evaluate(() => { const c = document.querySelector('.tr-credit'); if (c) c.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(150); await p.screenshot({ path: path.join(OUT, k + '-credit.jpg'), type: 'jpeg', quality: 60 }); } } } catch (e) { rep[k] = { fail: e.message.slice(0, 300) }; }
   await p.close(); }
  if (L !== 'en') { const p = await ctx.newPage(); await p.goto('http://localhost:8080/pages/azkar.html?type=morning', { waitUntil: 'load' }); await p.waitForTimeout(600);
   await p.evaluate(() => { currentIndex = azkarData.findIndex(z => z.id === 28); loadZikr(); }); await p.waitForTimeout(500); await p.locator('#translationBtn').click(); await p.waitForTimeout(700);
   await p.screenshot({ path: path.join(OUT, `${L}-${th}-${W}-azkar28.jpg`), type: 'jpeg', quality: 60 }); await p.locator('#translationEnglish').click(); await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, `${L}-${th}-${W}-azkar28-en.jpg`), type: 'jpeg', quality: 60 }); await p.close(); }
  await ctx.close(); };
 const jobs = []; for (const L of LS) jobs.push([L, 'light', 360], [L, 'dark', 360], [L, 'sepia', 320]);
 await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) { const j = jobs.shift(); try { await one(...j); } catch (e) { rep[j.join()] = e.message; } } }));
 fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(rep, null, 1)); await b.close(); })();
