const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LS = process.argv[2].split(','), OUT = path.join(process.cwd(), 'tmp-shots'); fs.mkdirSync(OUT, { recursive: true });
// [type, id]: the longest text, a mid one, a fallback, a close wording
const Z = [['sleeping', 1], ['morning', 6], ['ruqia', 79], ['morning', 23], ['ruqia', 65], ['morning', 26]];
(async () => { const b = await chromium.launch(); const rep = {};
 for (const L of LS) for (const th of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript(s => { localStorage.setItem('zad_lang', s[0]); localStorage.setItem('themeMode', s[1]); }, [L, th]);
  await ctx.route(u => u.hostname !== 'localhost', r => r.abort());
  for (const [type, id] of (th === 'light' ? Z : Z.slice(0, 2))) { const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
   await p.goto('http://localhost:8080/pages/azkar.html?type=' + type, { waitUntil: 'load' }); await p.waitForTimeout(500);
   await p.evaluate(i => { currentIndex = azkarData.findIndex(z => z.id === i); loadZikr(); }, id); await p.waitForTimeout(500);
   await p.evaluate(() => document.querySelector('#zikrSrc').classList.add('open'));
   await p.screenshot({ path: path.join(OUT, `${L}-${th}-${type}${id}-card.jpg`), type: 'jpeg', quality: 70 });
   await p.evaluate(() => { if (window.openPanel) openPanel('translationModal', 'translationBtn'); else document.getElementById('translationModal').classList.add('active'); }); await p.evaluate(() => document.fonts.ready.then(() => 1)); await p.waitForTimeout(600);
   rep[`${L}-${th}-${type}${id}`] = await p.evaluate(() => { const e = document.getElementById('englishText'), c = getComputedStyle(e), m = e.parentElement; return { dir: c.direction, al: c.textAlign, lang: e.lang, src: (x => x && { hidden: x.hidden, text: x.textContent, over: x.scrollWidth > x.clientWidth })(document.getElementById('translationSource')), label: document.getElementById('translationLanguage').textContent, sw: e.scrollWidth, cw: e.clientWidth, mh: m.scrollHeight, mc: m.clientHeight, ov: getComputedStyle(m).overflowY, page: document.documentElement.scrollWidth }; }); rep[`${L}-${th}-${type}${id}`].errs = errs;
   await p.screenshot({ path: path.join(OUT, `${L}-${th}-${type}${id}-tr.jpg`), type: 'jpeg', quality: 70 });
   await p.evaluate(() => { const e = document.getElementById('englishText'); let m = e; while (m && m.scrollHeight <= m.clientHeight + 1) m = m.parentElement; if (m) m.scrollTop = 1e6; }); await p.waitForTimeout(150);
   if (id === 1) await p.screenshot({ path: path.join(OUT, `${L}-${th}-${type}${id}-end.jpg`), type: 'jpeg', quality: 70 });
   if (id === 6 || id === 23) { await p.evaluate(() => { const m = document.getElementById('translationModal'); if (m.close) m.close(); else m.classList.remove('active'); shareZikrCard(); }); await p.waitForTimeout(700);
    await p.evaluate(() => { const c = [...document.querySelectorAll('.sc-chip')].find(x => x.textContent.trim() === t('sc_translation')); if (c && !c.classList.contains('active')) c.click(); }); await p.waitForTimeout(900);
    await p.screenshot({ path: path.join(OUT, `${L}-${th}-${type}${id}-share.jpg`), type: 'jpeg', quality: 75 }); }
   await p.close(); }
  await ctx.close(); }
 fs.writeFileSync(path.join(OUT, `report-${LS[0]}.json`), JSON.stringify(rep, null, 1)); await b.close(); })();
