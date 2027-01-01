// temporary: phone screenshots and a text audit of every page in one language
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const L = process.argv[2], THEMES = (process.argv[3] || 'light,dark').split(','), OUT = path.join(process.cwd(), 'tmp-shots', L); fs.mkdirSync(OUT, { recursive: true });
const TR = { en: 'en.sahih', tr: 'tr.diyanet', hi: 'hi.farooq', bn: 'bn.hoque', id: 'id.indonesian', fr: 'fr.hamidullah', es: 'es.garcia' }[L];
const clickOf = s => `document.querySelector(${JSON.stringify(s)}).click()`;
const S = [
  ['home', '/index.html'], ['home2', '/index.html', 'scrollTo(0,700)'], ['home3', '/index.html', 'scrollTo(0,1500)'],
  ['settings', '/index.html', 'openSettingsSheet()'], ['settings2', '/index.html', 'openSettingsSheet();setTimeout(()=>document.querySelector("#settingsSheet .sheet-content").scrollTo(0,600),500)'],
  ['lang', '/index.html', 'I18n.openLangSheet()'], ['stats', '/index.html', 'openStatsSheet()'], ['downloads', '/index.html', 'openDownloadsSheet()'], ['offline', '/index.html', 'openOfflineModal()'],
  ['prayer', '/index.html', 'openPrayerModal()'], ['location', '/index.html', 'openLocationModal()'], ['qchoice', '/index.html', 'openQuranChoice()'], ['azsheet', '/index.html', 'openAzkarSheet()'], ['date', '/index.html', 'openDatePicker()'], ['exit', '/index.html', 'openExitModal()'],
  ['quran-text', '/pages/quran-text.html'], ['qt-settings', '/pages/quran-text.html', 'openSettingsModal()'], ['qt-ayah', '/pages/quran-text.html', 'openAyahMenu(0);setTimeout(()=>{try{fetchTranslation()}catch(e){console.log(e)}},600)'], ['qt-tasmee', '/pages/quran-text.html', 'openTasmeeSetup()'],
  ['quran', '/pages/quran.html'], ['audio', '/pages/audio.html'], ['audio-rec', '/pages/audio.html', 'openReciterSheet()'], ['audio-new', '/pages/audio-new.html'], ['audio-player', '/pages/audio-new.html', 'openPlayer()'], ['audio-dl', '/pages/audio-download.html'],
  ['radio', '/pages/radio.html'], ['radio-list', '/pages/radio.html', "document.querySelector('.sel-card').click()"], ['takrar', '/pages/takrar.html'], ['takrar2', '/pages/takrar.html', 'scrollTo(0,600)'], ['khatma', '/pages/khatma.html'],
  ['azkar', '/pages/azkar.html?type=morning'], ['azkar-set', '/pages/azkar.html?type=morning', 'openSettings()'], ['hisn', '/pages/hisn.html'], ['duaa', '/pages/duaa.html'], ['hadith', '/pages/hadith.html'], ['nawawi', '/pages/nawawi.html'], ['qudsi', '/pages/qudsi.html'],
  ['tajweed', '/pages/tajweed.html'], ['nahw', '/pages/nahw.html'], ['nahw-kids', '/pages/nahw-kids.html'], ['books', '/pages/books.html'], ['masbaha', '/pages/masbaha.html'], ['thabat', '/pages/thabat.html'], ['thabat2', '/pages/thabat.html', 'scrollTo(0,700)'],
  ['qibla', '/pages/qibla.html'], ['notifications', '/pages/notifications.html'], ['notif2', '/pages/notifications.html', 'scrollTo(0,700)'], ['tasmee', '/pages/tasmee-dashboard.html'], ['howto', '/pages/howto.html'], ['howto2', '/pages/howto.html', 'document.querySelectorAll("details").forEach(d=>d.open=true);scrollTo(0,500)'], ['about', '/pages/about.html'], ['privacy', '/pages/privacy.html'],
  ['vm-ayat', '/pages/video-maker.html'], ['vm-audio', '/pages/video-maker.html', clickOf('#vmTab-audio')], ['vm-look', '/pages/video-maker.html', clickOf('#vmTab-look')],
  ['vm-text', '/pages/video-maker.html', `${clickOf('#vmTab-text')};setTimeout(()=>document.querySelector('[data-trans="${TR}"]').click(),400)`],
  ['th-form', '/pages/thabat.html', 'openForm()'], ['th-weak', '/pages/thabat.html', 'openWeak()'], ['th-set', '/pages/thabat.html', 'openSettings()'], ['kh-run', '/pages/khatma.html', clickOf('[data-act=start]')],
  ['hisn-read', '/pages/hisn.html#1'], ['nawawi-read', '/pages/nawawi.html#1'], ['audio-set', '/pages/audio.html', "openSheet('settingsSheet',true)"], ['takrar-set', '/pages/takrar.html', "openSheet('settings')"], ['mas-dhikr', '/pages/masbaha.html', 'openDhikrSheet()'], ['mas-target', '/pages/masbaha.html', 'openTargetSheet()'],
  ['tj-set', '/pages/tajweed.html', clickOf('#tjSetBtn')], ['qibla-run', '/pages/qibla.html', clickOf('#start-btn')], ['first', '/index.html', "localStorage.removeItem('zad_lang');I18n.maybeFirstRun&&0;AppDialog.confirm(t('masbaha_reset_all_confirm'))"],
  ['card', '/pages/azkar.html?type=morning', `ShareCard.open({text:'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',title:t('azkar_morning'),source:t('app_name'),repeat:3})`],
];
const FULL = new Set(['about', 'howto2', 'thabat2', 'notif2', 'khatma', 'kh-run', 'takrar2', 'home2']);
const SEED = { zad_lang: L, prayer_lat: '25.2', prayer_lng: '55.27', current_location_name: 'Dubai', calcMethod: 'UAE', locationAsked: '1', zad_install_snooze: String(Date.now() + 3e10), takrarWelcomeSeen: '1', zoom_hint_dismissed: '1', qtZoomHintDone: '1', qtZoomHintCount: '3', tpv2_marker_hint: '1',
  vm_settings: JSON.stringify({ surah: 94, from: 5, to: 6, bg: 'i:20.webp' }) };
const audit = () => { const X = document.createElement('canvas').getContext('2d'); const W = document.documentElement.clientWidth, H = innerHeight, r = { over: document.documentElement.scrollWidth - W, texts: [], clip: [] };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; const seen = new Set();
  while ((n = w.nextNode())) { const s = n.data.trim(); if (!s) continue; const e = n.parentElement; if (!e || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(e.tagName)) continue;
    if (e.checkVisibility && !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const ar = !!e.closest('[lang="ar"],[dir="rtl"]'); const k = s + ar; if (!seen.has(k)) { seen.add(k); r.texts.push([s.slice(0, 160), ar ? 1 : 0, (e.id ? '#' + e.id : '') + '.' + String(e.className && e.className.baseVal === undefined ? e.className : '').split(' ')[0]]); }
    const g = document.createRange(); g.selectNodeContents(n); const b = g.getBoundingClientRect(); if (!b.width) continue;
    const id = (e.id ? '#' + e.id : '') + '.' + String(e.className || '').split(' ')[0] + ' <' + e.tagName + '>';
    if (b.right > W + 1 || b.left < -1) { let p = e, sc = false; while ((p = p.parentElement)) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll') { sc = true; break; } } if (!sc) r.clip.push(['offscreen', s.slice(0, 80), id]); }
    for (let p = e, i = 0; p && i < 4; p = p.parentElement, i++) { const c = getComputedStyle(p), q = p.getBoundingClientRect(); if (/hidden|clip/.test(c.overflowX + c.overflowY)) { const dx = Math.max(b.right - q.right, q.left - b.left), dy = Math.max(b.bottom - q.bottom, q.top - b.top); const fs = parseFloat(c.fontSize), ind = /[\u0900-\u09FF]/.test(s); if (ind && c.overflowY !== 'visible') { const ec = getComputedStyle(e); X.font = `${ec.fontWeight} ${ec.fontSize} ${ec.fontFamily}`; const m = X.measureText(s), ink = b.top + m.fontBoundingBoxAscent - m.actualBoundingBoxAscent, inkB = b.bottom - m.fontBoundingBoxDescent + m.actualBoundingBoxDescent; if (q.top - ink > .9) r.clip.push(['marks', s.slice(0, 50), id, +(q.top - ink).toFixed(1), ec.fontSize, ec.lineHeight]); else if (b.height < 1.3 * parseFloat(ec.fontSize) + 2 && inkB - q.bottom > 1.5) r.clip.push(['under', s.slice(0, 50), id, +(inkB - q.bottom).toFixed(1), ec.fontSize, ec.lineHeight]); } if (dx > 2 || dy > 4) r.clip.push([c.textOverflow === 'ellipsis' ? 'ellipsis' : 'cut', s.slice(0, 80), id, Math.round(dx), Math.round(dy)]); break; } }
    const btn = e.closest('button,[role=tab],.btn'); if (btn) { const q = btn.getBoundingClientRect(); if (b.right > q.right + 2 || b.left < q.left - 2 || b.bottom > q.bottom + 3) r.clip.push(['spills', s.slice(0, 80), id]); } }
  return r; };
(async () => {
  const b = await chromium.launch(), res = {};
  for (const th of THEMES) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: th === THEMES[0] ? 1.5 : 1, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block', locale: L, timezoneId: 'Asia/Dubai', colorScheme: th === 'light' ? 'light' : 'dark', geolocation: { latitude: 25.2, longitude: 55.27 }, permissions: ['geolocation'] });
    await ctx.addInitScript(s => { for (const k in s) if (localStorage.getItem(k) === null) localStorage.setItem(k, s[k]); }, { ...SEED, themeMode: th });
    await ctx.route(u => u.hostname !== 'localhost', r => r.abort());
    const q = S.slice(); await Promise.all([0, 1, 2, 3].map(async () => { let s; while ((s = q.shift())) { const [name, url, act] = s, p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200)));
      try { await p.goto('http://localhost:8080' + url, { waitUntil: 'load', timeout: 30000 }); await p.evaluate(() => document.fonts.ready.then(() => 1)); await p.waitForTimeout(1500);
        if (act) { await p.evaluate(a => { (0, eval)(a); }, act); await p.waitForTimeout(1700); }
        await p.screenshot({ path: path.join(OUT, `${name}-${th}.jpg`), type: 'jpeg', quality: 72, fullPage: FULL.has(name) }); res[name + '-' + th] = { ...(th === THEMES[0] ? await p.evaluate(audit) : {}), errs };
      } catch (e) { res[name + '-' + th] = { fail: e.message.slice(0, 300), errs }; } await p.close(); } }));
    await ctx.close(); }
  fs.writeFileSync(path.join(OUT, 'audit.json'), JSON.stringify(res, null, 0)); console.log(Object.entries(res).filter(([, v]) => v.fail).map(([k, v]) => k + ' ' + v.fail).join('\n')); await b.close(); })();
