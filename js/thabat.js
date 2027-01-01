/* thabat.js — «ثبات»: private journeys of repentance and steadfastness.
   Everything lives in localStorage on this device (key thabat_v1); nothing is sent anywhere.
   A journey keeps every stretch it has had: renewing one's resolve after a slip closes the
   current stretch and opens a new one, so past days of steadfastness are never wiped.
   A Qur'an wird journey (kind 'quran') is a daily check-in instead: pages read per day,
   the place reached in the mushaf and the khatmas completed; its growth counts the days
   the wird was read, so a missed day never takes anything away. */
(function () {
  'use strict';
  const KEY = 'thabat_v1';
  const WirdCore = window.WirdCore;   // js/wird-core.js: the wird rules shared with the mushaf
  const MILES = [1, 3, 7, 14, 30, 60, 90, 180, 365];
  // Cover pictures by name (new artwork first). Journeys saved with a number (1–8) keep
  // the same picture: cN.
  const COVERS = ['ember', 'new-start', 'dawn', 'lutf', 'path', 'mushaf', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'];
  const DEF_COVER = { quit: 'ember', keep: 'path', quran: 'mushaf' };
  const coverKey = c => (typeof c === 'number' || /^\d+$/.test(c) ? 'c' + c : COVERS.includes(c) ? c : 'ember');
  const coverImg = (c, small) => `../images/thabat/covers/${coverKey(c)}${small ? '-s' : ''}.webp`;
  // Sprout stages as progress: the plant shown from these day counts on
  const STAGE_AT = [0, 3, 7, 30, 90, 180, 365];
  const stageOf = d => STAGE_AT.filter(x => d >= x).length - 1;
  const plantImg = i => `../images/thabat/growth/g${i + 1}.webp`;
  const PAGES = 604;
  const SURAHS = window.SURAH_MAP || (typeof SURAH_MAP !== 'undefined' ? SURAH_MAP : []);
  const DAY = 864e5;
  const C = window.THABAT_CONTENT || { ayat: [], hadith: [], dua: [], quran: [] };
  const $ = id => document.getElementById(id);

  // ---- language helpers (UI follows the app language; the texts stay Arabic) ----
  const lang = () => (window.I18n ? I18n.getLang() : 'ar');
  function T(k, f, p) {
    let s = f;
    if (window.I18n) { const v = I18n.t(k); if (v && v !== k) s = v; }
    if (p) Object.keys(p).forEach(x => { s = String(s).split('{' + x + '}').join(p[x]); });
    return s;
  }
  // Counters use Western digits, like the app's other counters (the Arabic zero «٠»
  // renders as a small diamond in Tajawal and read as a broken character).
  const num = n => Number(n).toLocaleString('en-US');
  const two = n => String(n).padStart(2, '0');
  // Arabic counted nouns: 1 / 2 / 3–10 / 11+
  function counted(n, ar, key1, keyN) {
    if (lang() === 'ar') return n === 1 ? ar[0] : n === 2 ? ar[1] : n <= 10 ? `${num(n)} ${ar[2]}` : `${num(n)} ${ar[3]}`;
    return T(n === 1 ? key1 : keyN, n === 1 ? ar[0] : `{n} ${ar[3]}`, { n: num(n) });
  }
  const daysLabel = n => counted(n, ['يوم واحد', 'يومان', 'أيام', 'يومًا'], 'th_day_one', 'th_day_many');
  const hoursLabel = n => counted(n, ['ساعة واحدة', 'ساعتان', 'ساعات', 'ساعة'], 'th_hour_one', 'th_hour_many');
  const minutesLabel = n => counted(n, ['دقيقة واحدة', 'دقيقتان', 'دقائق', 'دقيقة'], 'th_min_one', 'th_min_many');
  // a remaining time: whole days from two days on, otherwise hours, then minutes
  function leftLabel(ms) {
    if (ms >= 2 * DAY) return daysLabel(Math.floor(ms / DAY));
    if (ms >= 36e5) return hoursLabel(Math.ceil(ms / 36e5));
    return minutesLabel(Math.max(1, Math.ceil(ms / 6e4)));
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const loc = () => (lang() === 'ar' ? 'ar-EG-u-nu-latn' : ['bn', 'fa'].includes(lang()) ? lang() + '-u-nu-latn' : lang());
  const fmtDate = ms => new Date(ms).toLocaleDateString(loc(), { year: 'numeric', month: 'long', day: 'numeric' });
  const fmtDT = ms => new Date(ms).toLocaleString(loc(), { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const toLocalInput = ms => { const d = new Date(ms - new Date(ms).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
  const showEn = () => !['ar', 'ckb', 'ur', 'fa'].includes(lang());

  // ---- state ----
  let S = { journeys: [], settings: { seconds: false, hideNumbers: false, pin: null } };
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && Array.isArray(d.journeys)) S = Object.assign(S, d, { settings: Object.assign(S.settings, d.settings || {}) }); } catch (e) { /* private mode */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast(T('th_save_err', 'تعذّر الحفظ على هذا الجهاز')); } }
  const byId = id => S.journeys.find(j => j.id === id);
  const cur = j => j.streaks[j.streaks.length - 1];
  const now = () => Date.now();
  const elapsed = j => Math.max(0, now() - cur(j).start);
  const streakDays = s => Math.floor(Math.max(0, (s.end || now()) - s.start) / DAY);
  const totalDays = j => j.streaks.reduce((a, s) => a + streakDays(s), 0);
  const longest = j => Math.max(0, ...j.streaks.map(streakDays));
  const nextMile = d => MILES.find(m => m > d);
  const prevMile = d => [0, ...MILES].filter(m => m <= d).pop();

  // ---- the Qur'an wird ----
  const isQ = j => j.kind === 'quran';
  const dayKey = t => { const d = new Date(t == null ? now() : t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
  const noon = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d.getTime(); };
  const qDays = j => Object.keys(j.quran.log).length;
  function qStreak(j) {                     // consecutive days up to today (or yesterday while today is still open)
    let t = noon(), n = 0;
    if (!j.quran.log[dayKey(t)]) t -= DAY;
    while (j.quran.log[dayKey(t)]) { n++; t -= DAY; }
    return n;
  }
  function qLongest(j) {
    const ks = Object.keys(j.quran.log).sort(); let best = 0, run = 0, prev = null;
    ks.forEach(k => { const t = new Date(k + 'T12:00').getTime(); run = prev != null && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = t; });
    return best;
  }
  const surahName = s => (window.I18n ? I18n.name('surahs', s.number, s.name) : s.name);   // «Al-Mulk» outside the Arabic script
  function surahAt(p) {
    const starts = SURAHS.filter(x => x.page === p);
    const s = starts.length ? starts[0] : SURAHS.filter(x => x.page < p).pop() || SURAHS[0];
    return s ? { page: s.page, name: surahName(s) } : { name: '' };
  }
  // today's amount: the khatma goal's share when there is one (js/wird-core.js), else the set amount
  const dailyOf = j => WirdCore.dailyFor(j);
  const wirdEnd = j => WirdCore.today(j).to;
  const surahSpan = (a, b) => { const x = surahAt(a).name, y = surahAt(b).name; return x === y ? x : `${x} — ${y}`; };
  // a days count for growth and milestones: days of the current stretch, or days the wird was read
  const jDays = j => (isQ(j) ? qDays(j) : streakDays(cur(j)));
  const jTotal = j => (isQ(j) ? qDays(j) : totalDays(j));
  const jLongest = j => (isQ(j) ? qDays(j) : longest(j));
  // progress (0–1) from the last milestone to the next
  function mileProgress(j) {
    const d = jDays(j), nx = nextMile(d), pv = prevMile(d);
    if (!nx) return 1;
    const x = isQ(j) ? d : elapsed(j) / DAY;
    return Math.max(0, Math.min(1, (x - pv) / (nx - pv)));
  }
  // within-stage growth, so the plant visibly grows between stages too
  function plantScale(d) {
    const i = stageOf(d), a = STAGE_AT[i], b = STAGE_AT[i + 1];
    return b ? .74 + .26 * Math.min(1, (d - a) / (b - a)) : 1;
  }

  // ---- theme ----
  window.addEventListener('themechange', e => {
    document.querySelectorAll('.theme-dock .dot').forEach(d => d.classList.toggle('active', d.dataset.set === e.detail.theme));
  });
  ThemeManager.init();
  window.setTheme = t => ThemeManager.set(t);

  // ---- home ----
  function renderHome() {
    const days = S.journeys.reduce((a, j) => a + jTotal(j), 0);
    const miles = S.journeys.reduce((a, j) => a + MILES.filter(m => jLongest(j) >= m).length, 0);
    $('stJ').textContent = num(S.journeys.length);
    $('stD').textContent = num(days);
    $('stM').textContent = num(miles);
    const box = $('journeys');
    if (!S.journeys.length) {
      box.innerHTML = `<div class="card empty"><svg class="sprout"><use href="#sprout"/></svg>
        <b>${esc(T('th_empty', 'ابدأ رحلتك الأولى'))}</b>
        <p>${esc(T('th_empty_sub', 'كل رحلة تبدأ بخطوة ونيّة صادقة. اختر ما تريد تركه لله، أو طاعة تريد المداومة عليها.'))}</p>
        <button class="btn primary" onclick="openForm()">${esc(T('th_new', 'رحلة جديدة'))}</button></div>` + quranPromo();
      return;
    }
    const hasQ = S.journeys.some(isQ);
    box.innerHTML = (hasQ ? '' : quranPromo()) + S.journeys.map(j => isQ(j) ? quranCard(j) : timeCard(j)).join('');
  }
  // invitation to the Qur'an wird while there is none
  function quranPromo() {
    return `<button class="card q-promo" onclick="openForm(null, 'quran')">
      <img src="${coverImg('mushaf', true)}" alt="">
      <span><b>${esc(T('th_q_promo', 'اجعل لك وِردًا من القرآن'))}</b>
        <small>${esc(T('th_q_promo_sub', 'صفحاتٌ كل يوم، يفتح عليها المصحف، وتقترب بها من الختمة.'))}</small></span>
      <svg class="i" viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg></button>`;
  }
  function quranCard(j) {
    const Q = j.quran, done = WirdCore.today(j).done, d = qDays(j);
    const pct = Math.round((Q.pos - 1) / PAGES * 100);
    return `<button class="card j-card quran" data-id="${j.id}">
        <img class="j-cover" src="${coverImg(j.cover, true)}" alt="">
        <span class="j-body">
          <span class="j-name">${esc(j.name)}</span>
          <span class="j-kind ${done ? 'q-ok' : ''}">${done ? esc(T('th_q_done_today', 'أتممت ورد اليوم، تقبّل الله')) : esc(T('th_q_today_range', 'ورد اليوم: ص {a}–{b}', { a: num(Q.pos), b: num(Math.max(Q.pos, wirdEnd(j))) }))}</span>
          <span class="j-next"><span class="j-bar"><i style="width:${pct}%"></i></span>
            <small>${esc(T('th_q_khatma_pct', 'الختمة {k}: {p}%', { k: num(Q.khatmat + 1), p: num(pct) }))}</small></span>
        </span>
        <span class="j-days"><img class="j-plant" src="${plantImg(stageOf(d))}" alt="">${S.settings.hideNumbers ? '' : `<b>${num(d)}</b><span>${esc(T('th_u_days', 'يوم'))}</span>`}</span>
      </button>`;
  }
  function timeCard(j) {
    {
      const ms = elapsed(j), d = Math.floor(ms / DAY), nx = nextMile(d), pv = prevMile(d);
      const pct = nx ? Math.min(100, Math.round((ms / DAY - pv) / (nx - pv) * 100)) : 100;
      // a new journey counts its first hours and minutes instead of showing 0 days
      const badge = d >= 1 ? [num(d), T('th_u_days', 'يوم')]
        : ms >= 36e5 ? [num(Math.floor(ms / 36e5)), T('th_u_hours', 'ساعة')] : [num(Math.floor(ms / 6e4)), T('th_u_minutes', 'دقيقة')];
      return `<button class="card j-card" data-id="${j.id}">
        <img class="j-cover" src="${coverImg(j.cover, true)}" alt="">
        <span class="j-body">
          <span class="j-name">${esc(j.name)}</span>
          <span class="j-kind">${esc(kindLabel(j))}</span>
          <span class="j-next"><span class="j-bar"><i style="width:${pct}%"></i></span>
            <small>${nx ? esc(T('th_to_next', 'المحطة القادمة: {m}', { m: daysLabel(nx) })) : esc(T('th_all_miles', 'بلغت كل المحطات، الحمد لله'))}</small></span>
        </span>
        <span class="j-days"><img class="j-plant" src="${plantImg(stageOf(d))}" alt="">${S.settings.hideNumbers ? '' : `<b>${badge[0]}</b><span>${esc(badge[1])}</span>`}</span>
      </button>`;
    }
  }
  const kindLabel = j => isQ(j) ? T('th_kind_quran', 'ورد القرآن') : j.kind === 'keep' ? T('th_kind_keep', 'مداومة على طاعة') : T('th_kind_quit', 'ترك ما لا يرضي الله');
  $('journeys').addEventListener('click', e => { const c = e.target.closest('.j-card'); if (c) openView(c.dataset.id); });

  // ---- daily provision (same item for everyone on a given day) ----
  const ALL = [...C.ayat.map(x => ['ayat', x]), ...C.hadith.map(x => ['hadith', x]), ...C.dua.map(x => ['dua', x])];
  let dailyIdx = Math.floor((now() - new Date(new Date().getFullYear(), 0, 0)) / DAY) % ALL.length;
  const KIND = { ayat: ['th_k_ayah', 'آية'], hadith: ['th_k_hadith', 'حديث'], dua: ['th_k_dua', 'دعاء'] };
  function quoteHtml(x) {
    return `<div class="quote">${esc(x.ar)}</div><div class="quote-src">${esc(x.src)}</div>${showEn() && x.en ? `<div class="quote-en">${esc(x.en)}</div>` : ''}`;
  }
  function renderDaily() {
    const [k, x] = ALL[dailyIdx];
    $('daily').innerHTML = `<span class="kind"><svg style="width:12px;height:12px"><use href="#star8"/></svg>${esc(T(...KIND[k]))}</span>
      ${quoteHtml(x)}
      <div class="row">
        <button class="chip-btn" onclick="nextDaily()"><svg class="i" viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>${esc(T('th_another', 'غيرها'))}</button>
        <button class="chip-btn" onclick="copyQuote('${k}', ${C[k].indexOf(x)})"><svg class="i" viewBox="0 0 24 24"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>${esc(T('hb_copy', 'نسخ'))}</button>
      </div>`;
  }
  window.nextDaily = () => { dailyIdx = (dailyIdx + 1) % ALL.length; renderDaily(); };
  window.copyQuote = (k, i) => {
    const x = C[k][i]; if (!x) return;
    const text = `${x.ar}\n${x.src}`;
    const done = () => toast(T('hb_copied', 'تم النسخ'));
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, () => {});
  };

  // ---- library ----
  let libKind = 'ayat', libAll = false;
  const LIB_FIRST = 4;
  function renderLib() {
    document.querySelectorAll('#libTabs button').forEach(b => b.classList.toggle('on', b.dataset.k === libKind));
    const list = C[libKind], shown = libAll ? list : list.slice(0, LIB_FIRST);
    const more = list.length > LIB_FIRST ? `<div class="more"><button class="chip-btn" onclick="toggleLib()">${esc(libAll ? T('th_show_less', 'عرض أقل') : T('th_show_all', 'عرض الكل ({n})', { n: num(list.length) }))}</button></div>` : '';
    $('lib').innerHTML = shown.map((x, i) => `<article class="card item">${quoteHtml(x)}
      <div class="acts"><button class="icon-btn" onclick="copyQuote('${libKind}', ${i})" aria-label="${esc(T('hb_copy', 'نسخ'))}"><svg class="i" viewBox="0 0 24 24"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg></button></div></article>`).join('') + more;
  }
  window.toggleLib = () => {
    libAll = !libAll; renderLib();
    if (!libAll) $('libTabs').scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  $('libTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { libKind = b.dataset.k; libAll = false; renderLib(); } });

  // ---- journey view ----
  window.curId = null;
  function openView(id) {
    const j = byId(id); if (!j) return;
    window.curId = id; qAmount = 0;
    renderView();
    $('view').classList.add('open'); $('view').setAttribute('aria-hidden', 'false');
    $('view').scrollTop = 0;
    if (window.BackClose) BackClose.opened(closeViewUi);
    checkMilestones();
  }
  function closeViewUi() { window.curId = null; $('view').classList.remove('open'); $('view').setAttribute('aria-hidden', 'true'); renderHome(); }
  window.closeView = () => { if (window.BackClose) BackClose.closed(); closeViewUi(); };
  const CHECK = '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>';
  function renderView() {
    const j = byId(window.curId); if (!j) return;
    $('view').classList.toggle('qv', isQ(j));
    if (isQ(j)) return renderQuranView(j);
    const anchor = C.ayat[(j.id.charCodeAt(0) + j.streaks.length) % C.ayat.length];
    const past = j.streaks.slice(0, -1).reverse();
    $('vContent').innerHTML = `
      <div class="v-banner" style="background-image:url('${coverImg(j.cover)}')">
        <h2>${esc(j.name)}</h2><span class="pill">${esc(kindLabel(j))}</span>
      </div>
      <div class="v-body">
        <div class="card"><div id="timer"></div></div>
        <div class="since">${esc(T('th_since', 'منذ {d}', { d: fmtDT(cur(j).start) }))}</div>
        <div class="card grow" id="grow">${growthHtml(j)}</div>
        <div class="card box"><h3>${esc(T('th_f_why', 'نيّتي وسببي'))}</h3>
          ${j.why ? `<div class="why">${esc(j.why)}</div>` : `<div class="why empty-why">${esc(T('th_why_empty', 'لم تكتب سببًا بعد؛ اكتبه من زر التعديل ليذكّرك حين تضعف.'))}</div>`}</div>
        <div class="grid3 four">
          <div class="card mini"><b>${num(totalDays(j))}</b><span>${esc(T('th_total', 'مجموع أيام الثبات'))}</span></div>
          <div class="card mini"><b>${num(longest(j))}</b><span>${esc(T('th_longest', 'أطول ثبات (يوم)'))}</span></div>
          <div class="card mini"><b>${num(j.streaks.length - 1)}</b><span>${esc(T('th_renewals', 'مرات تجديد العزم'))}</span></div>
          <div class="card mini"><b>${num(j.overcome || 0)}</b><span>${esc(T('th_overcome_n', 'لحظات ضعفٍ تجاوزتها'))}</span></div>
        </div>
        <div class="card qcard">${quoteHtml(anchor)}</div>
        <div class="v-actions">
          <button class="btn weak" style="color:var(--warm)" onclick="openWeak()">${esc(T('th_weak', 'أشعر بضعف'))}</button>
          <button class="btn ghost" onclick="openRenew()">${esc(T('th_renew', 'جدّد العزم'))}</button>
        </div>
        ${past.length ? `<div class="card box"><h3>${esc(T('th_history', 'سجلّ الرحلة'))}</h3><div class="hist">${past.map(s => `<div class="h"><b>${esc(daysLabel(streakDays(s)))}</b><div>${esc(fmtDate(s.start))} — ${esc(fmtDate(s.end))}${s.note ? `<small>${esc(s.note)}</small>` : ''}</div></div>`).join('')}</div></div>` : ''}
      </div>`;
    tick();
    centerNext();
  }
  // bring the next milestone into the middle of the track, without scrolling the page itself
  function centerNext() {
    const n = document.querySelector('#vContent .ms.next') || [...document.querySelectorAll('#vContent .ms.done')].pop();
    if (!n) return;
    const v = $('view'), top = v.scrollTop;
    n.scrollIntoView({ inline: 'center', block: 'nearest' });
    v.scrollTop = top;
  }

  // The growth panel: the plant of today, a ring towards the next milestone, and
  // every milestone with the plant it brings (reached, next, still ahead).
  function growthHtml(j) {
    const d = jDays(j), nx = nextMile(d), st = stageOf(d), p = mileProgress(j), R = 2 * Math.PI * 54;
    const left = !nx ? '' : isQ(j) ? T('th_q_next_in', 'بقي {n} من أيام الورد', { n: daysLabel(nx - d) })
      : T('th_left', 'بقي {n}', { n: leftLabel(nx * DAY - elapsed(j)) });
    const tree = C.tree;
    return `
      <div class="grow-top">
        <div class="medal">
          <svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="gr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--gold)"/></linearGradient></defs>
            <circle cx="60" cy="60" r="54" class="g-bg"/><circle cx="60" cy="60" r="54" class="g-fg" style="stroke-dasharray:${R};stroke-dashoffset:${R * (1 - p)}"/></svg>
          <img src="${plantImg(st)}" alt="" style="transform:scale(${plantScale(d)})">
        </div>
        <div class="grow-info">
          ${nx ? `<small>${esc(T('th_next_mile', 'المحطة القادمة'))}</small>
          <b class="nx">${esc(daysLabel(nx))}</b>
          <div class="left">${esc(left)}</div>
          <div class="pbar"><i style="width:${Math.round(p * 100)}%"></i></div>
          <span class="pct">${num(Math.round(p * 100))}%</span>`
          : `<b class="nx">${esc(T('th_all_miles', 'بلغت كل المحطات، الحمد لله'))}</b>`}
        </div>
      </div>
      <div class="track">${MILES.map(m => {
        const cls = d >= m ? 'done' : m === nx ? 'next' : 'ahead';
        return `<div class="ms ${cls}"><i><img src="${plantImg(stageOf(m))}" alt="">${d >= m ? `<em>${CHECK}</em>` : ''}</i>
          <b>${num(m)}</b><span>${m === nx ? esc(T('th_next_short', 'التالية')) : esc(T('th_u_days', 'يوم'))}</span></div>`;
      }).join('')}</div>
      ${tree ? `<div class="tree-verse">${esc(tree.ar)}<small>${esc(tree.src)}</small></div>` : ''}`;
  }

  // ---- the Qur'an wird view: its own mushaf look ----
  let qAmount = 0;              // pages chosen for today in the wird card
  function renderQuranView(j) {
    const Q = j.quran, today = dayKey(), TD = WirdCore.today(j);
    const read = Q.log[today] || 0, done = TD.done ? read : 0;
    // what is left of today's wird (the whole of it before any reading)
    if (!qAmount) qAmount = Math.max(1, TD.left || TD.target);
    const a = Q.pos, b = Math.min(PAGES, a + qAmount - 1);
    const pct = (Q.pos - 1) / PAGES, R = 2 * Math.PI * 42;
    const leftPages = PAGES - Q.pos + 1;
    const eta = Q.goal ? new Date(Q.goal.end + 'T12:00').getTime() : now() + Math.ceil(leftPages / dailyOf(j)) * DAY;
    const yKey = dayKey(noon() - DAY);
    const missedYesterday = !Q.log[yKey] && qDays(j) > 0 && j.created < noon() - DAY / 2;
    const quote = C.quran.length ? C.quran[(Math.floor(noon() / DAY) + qDays(j)) % C.quran.length] : null;
    // the last four weeks, oldest first
    const days = []; for (let i = 27; i >= 0; i--) days.push(dayKey(noon() - i * DAY));
    $('vContent').innerHTML = `
      <div class="v-banner" style="background-image:url('${coverImg(j.cover)}')">
        <h2>${esc(j.name)}</h2><span class="pill">${esc(kindLabel(j))}</span>
      </div>
      <div class="v-body">
        <div class="mushaf">
          <div class="m-head"><span>${esc(T('th_q_wird_today', 'وِردُ اليوم'))}</span></div>
          ${done ? `
            <div class="m-done"><i>${CHECK}</i>
              <b>${esc(T('th_q_done_title', 'أتممت وردك اليوم'))}</b>
              <span>${esc(T('th_q_done_pages', 'قرأت {n}، تقبّل الله منك', { n: pagesLabel(done) }))}</span></div>
            <div class="m-range small">${esc(T('th_q_tomorrow', 'وردك القادم من صفحة {p}', { p: num(Q.pos) }))} · ${esc(surahAt(Q.pos).name)}</div>
            <div class="m-acts">
              <a class="btn gold" href="quran-text.html?page=${Q.pos}&wird=1">${esc(T('th_q_open', 'افتح المصحف'))}</a>
              ${Q.undo && Q.undo.k === today ? `<button class="btn ghost" onclick="undoWird()">${esc(T('th_q_undo', 'تراجع'))}</button>` : ''}
            </div>
            <button class="link-btn" onclick="markWird(true)">${esc(T('th_q_more', 'قرأت المزيد؟ سجّل {n} أخرى', { n: pagesLabel(dailyOf(j)) }))}</button>`
          : `
            ${read ? `<div class="m-range small">${esc(T('th_q_part', 'قرأت {n} من ورد اليوم، وبقي {m}', { n: pagesLabel(read), m: pagesLabel(TD.left) }))}</div>` : ''}
            <div class="m-range"><span>${esc(T('th_q_from', 'من صفحة'))}</span> <b>${num(a)}</b> <span>${esc(T('th_q_to', 'إلى'))}</span> <b>${num(b)}</b></div>
            <div class="m-surah">${esc(surahSpan(a, b))}</div>
            <div class="stepper m-step">
              <button type="button" onclick="qStep(-1)" aria-label="−">−</button>
              <span><b>${num(qAmount)}</b> <small>${esc(pagesWord(qAmount))}</small></span>
              <button type="button" onclick="qStep(1)" aria-label="+">+</button>
            </div>
            <div class="m-acts">
              <a class="btn ghost" href="quran-text.html?page=${a}&wird=1">${esc(T('th_q_open', 'افتح المصحف'))}</a>
              <button class="btn gold" onclick="markWird()">${CHECK.replace('<svg', '<svg class="i"')}${esc(T('th_q_mark', 'أتممت وردي'))}</button>
            </div>`}
        </div>
        ${missedYesterday && !done ? `<div class="card q-missed">
            <b>${esc(T('th_q_missed', 'فاتك وِرد الأمس؟'))}</b>
            <div class="quote">«من نام عن حزبه أو عن شيءٍ منه، فقرأه فيما بين صلاة الفجر وصلاة الظهر، كُتب له كأنما قرأه من الليل».</div>
            <div class="quote-src">رواه مسلم</div>
            <button class="btn ghost" onclick="markWird(false, true)">${esc(T('th_q_makeup', 'قرأتُه الآن قضاءً'))}</button>
          </div>` : ''}
        <div class="q-row">
          <div class="card q-khatma">
            <div class="kring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="g-bg"/><circle cx="50" cy="50" r="42" class="k-fg" style="stroke-dasharray:${R};stroke-dashoffset:${R * (1 - pct)}"/></svg>
              <b>${num(Math.round(pct * 100))}%</b></div>
            <div><b>${esc(T('th_q_khatma', 'الختمة {k}', { k: num(Q.khatmat + 1) }))}</b>
              <small>${esc(T('th_q_page_of', 'صفحة {p} من {t}', { p: num(Q.pos - 1), t: num(PAGES) }))}</small>
              <small>${esc(T('th_q_eta', 'تتمّها بإذن الله نحو {d}', { d: fmtDate(eta) }))}</small>
              ${Q.goal ? `<small class="${TD.overdue ? 'q-late' : 'q-ok'}">${esc(TD.overdue
                ? T('th_q_goal_late', 'مضى موعد الهدف — أكمل ما بقي، أو عدّل الهدف')
                : T('th_q_goal_left', 'هدفك: ختمة في {d} — بقي {l}، وورد اليوم {p}', { d: daysLabel(Q.goal.days), l: daysLabel(TD.daysLeft), p: pagesLabel(TD.target) }))}</small>
              <small>${esc(T('th_q_per_prayer', 'نحو {n} بعد كل صلاة', { n: pagesLabel(Math.max(1, Math.ceil(TD.target / 5))) }))}</small>` : ''}
              ${Q.khatmat ? `<small class="q-ok">${esc(T('th_q_khatmat', 'ختمات أتممتها: {n}', { n: num(Q.khatmat) }))}</small>` : ''}</div>
          </div>
          <div class="card q-streak">
            <b>${num(qStreak(j))}</b><span>${esc(T('th_q_streak', 'أيام متتالية'))}</span>
            <small>${esc(T('th_q_longest', 'أطولها: {n}', { n: daysLabel(qLongest(j)) }))}</small>
          </div>
        </div>
        <a class="card q-khatma-page" href="khatma.html">${esc(T('th_q_khatma_page', 'خطة الختمة وإحصاءاتها'))}<svg class="i" viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg></a>
        <div class="card q-cal">
          <h3>${esc(T('th_q_cal', 'آخر أربعة أسابيع'))}</h3>
          <div class="cal">${days.map(k => `<i class="${Q.log[k] ? 'r' : ''}${k === today ? ' t' : ''}" title="${k}"></i>`).join('')}</div>
        </div>
        <div class="card grow" id="grow">${growthHtml(j)}</div>
        ${j.why ? `<div class="card box"><h3>${esc(T('th_f_why', 'نيّتي وسببي'))}</h3><div class="why">${esc(j.why)}</div></div>` : ''}
        ${quote ? `<div class="card qcard">${quoteHtml(quote)}</div>` : ''}
      </div>`;
    centerNext();
  }
  // the unit after a number on the stepper: 1 صفحة, 2–10 صفحات, 11+ صفحة
  const pagesWord = n => (lang() === 'ar' ? (n === 1 || n > 10 ? 'صفحة' : 'صفحات') : T(n === 1 ? 'th_page' : 'th_pages', n === 1 ? 'صفحة' : 'صفحات'));
  const pagesLabel = n => counted(n, ['صفحة واحدة', 'صفحتين', 'صفحات', 'صفحة'], 'th_page_one', 'th_page_many');
  window.qStep = d => { const j = byId(window.curId); if (!j) return; qAmount = Math.max(1, Math.min(PAGES, (qAmount || dailyOf(j)) + d)); renderQuranView(j); };
  // record a reading: today's chosen amount, another portion (more), or yesterday's missed wird
  window.markWird = function (more, makeup) {
    const j = byId(window.curId); if (!j || !isQ(j)) return;
    const Q = j.quran, k = makeup ? dayKey(noon() - DAY) : dayKey();
    const n = more || makeup ? dailyOf(j) : (qAmount || dailyOf(j));
    const { khatma } = WirdCore.record(j, n, k);
    qAmount = 0;
    save(); renderQuranView(j);
    if (khatma) showWin({ pic: coverImg('mushaf'), title: T('th_q_khatma_done', 'ختمتَ القرآن، الحمد لله'), text: T('th_q_khatma_text', 'أتممت الختمة {n} بتوفيق الله، فابدأ الختمة التالية من سورة الفاتحة.', { n: num(Q.khatmat) }), quote: C.quran.find(x => x.ar.indexOf('شفيعًا') > 0) });
    else { toast(makeup ? T('th_q_makeup_ok', 'سُجّل وِرد الأمس، تقبّل الله') : T('th_q_marked', 'تقبّل الله منك')); checkMilestones(); }
  };
  window.undoWird = function () {
    const j = byId(window.curId); if (!j) return;
    if (!WirdCore.undo(j)) return;
    qAmount = 0;
    save(); renderQuranView(j);
  };

  function tick() {
    const el = $('timer'); if (!el || !window.curId) return;
    const j = byId(window.curId); if (!j) return;
    if (S.settings.hideNumbers) {
      el.className = 'timer hidden-num';
      el.textContent = T('th_hidden_msg', 'ماضٍ في رحلتك بتوفيق الله — اسأله الثبات');
      return;
    }
    const ms = elapsed(j);
    const d = Math.floor(ms / DAY), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
    el.className = 'timer';
    const u = (v, k, f, cls) => `<div class="u${cls ? ' ' + cls : ''}"><b>${v}</b><span>${esc(T(k, f))}</span></div>`;
    el.innerHTML = u(num(d), 'th_u_days', 'يوم', 'days') + u(two(h), 'th_u_hours', 'ساعة') + u(two(m), 'th_u_minutes', 'دقيقة') +
      (S.settings.seconds ? u(two(s), 'th_u_seconds', 'ثانية') : '');
  }
  setInterval(() => { if (document.hidden) return; tick(); }, 1000);
  let lastDay = -1;
  setInterval(() => {   // each minute: refresh the cards / next-milestone text and check milestones
    const d = Math.floor(now() / 6e4);
    if (d !== lastDay) {
      lastDay = d;
      if (!window.curId) renderHome();
      else { const g = $('grow'), j = byId(window.curId); if (g && j) g.innerHTML = growthHtml(j); }
      checkMilestones();
    }
  }, 30000);

  // ---- milestones: thank Allah once per milestone per stretch ----
  let mileQueue = [];
  function checkMilestones() {
    if (document.body.classList.contains('locked') || $('mileModal').classList.contains('open') || $('winModal').classList.contains('open')) return;
    S.journeys.forEach(j => {
      const s = cur(j), d = jDays(j);
      s.seen = s.seen || [];
      MILES.filter(m => d >= m && !s.seen.includes(m)).forEach(m => { s.seen.push(m); mileQueue.push([j, m]); });
    });
    // only the highest new milestone of each journey is shown
    const best = {};
    mileQueue.forEach(([j, m]) => { if (!best[j.id] || best[j.id][1] < m) best[j.id] = [j, m]; });
    mileQueue = Object.values(best);
    save();
    showNextMile();
  }
  function showNextMile() {
    const it = mileQueue.shift(); if (!it) return;
    const [j, m] = it;
    $('mileText').textContent = T(isQ(j) ? 'th_mile_text_q' : 'th_mile_text', isQ(j) ? 'بلغت {d} من الوِرد في «{n}»' : 'بلغت {d} في «{n}»', { d: daysLabel(m), n: j.name });
    $('milePlant').src = plantImg(stageOf(m));
    const pool = isQ(j) && C.quran.length ? C.quran : C.dua;
    const q = pool[(m + j.name.length) % pool.length];
    $('mileQuote').textContent = q.ar; $('mileSrc').textContent = q.src;
    $('mileModal').classList.add('open');
    if (navigator.vibrate) navigator.vibrate([20, 60, 20]);
  }
  window.closeMile = () => { $('mileModal').classList.remove('open'); setTimeout(showNextMile, 350); };

  // ---- sheets ----
  let openSheetId = null;
  function openSheet(id) {
    if (openSheetId) closeSheetUi();
    openSheetId = id;
    $('overlay').classList.add('open'); $(id).classList.add('open'); $(id).scrollTop = 0;
    if (window.BackClose) BackClose.opened(closeSheetUi);
  }
  function closeSheetUi() {
    if (!openSheetId) return;
    $(openSheetId).classList.remove('open'); $('overlay').classList.remove('open');
    if (openSheetId === 'weakSheet') stopPatience();
    openSheetId = null;
  }
  window.closeSheet = () => { if (!openSheetId) return; if (window.BackClose) BackClose.closed(); closeSheetUi(); };

  // new / edit
  let editId = null, fKind = 'quit', fCover = 'ember', coverPicked = false, fWird = 2, fGoal = 0;
  const GOALS = [0, 7, 10, 15, 30, 60];      // days for one khatma; 0: no goal, a daily amount instead
  const WIRD = [[1, 'th_w1', 'صفحة'], [2, 'th_w2', 'صفحتان'], [4, 'th_w4', '4 صفحات'], [10, 'th_w10', 'نصف جزء'], [20, 'th_w20', 'جزء']];
  $('fCovers').innerHTML = COVERS.map(k => `<button type="button" data-c="${k}"><img src="${coverImg(k, true)}" alt="" loading="lazy"></button>`).join('');
  $('fCovers').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { fCover = b.dataset.c; coverPicked = true; syncForm(); } });
  $('fKind').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    fKind = b.dataset.k;
    if (!coverPicked) fCover = DEF_COVER[fKind];
    syncForm();
  });
  $('fWirdChips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { fWird = +b.dataset.n; syncForm(); } });
  window.wirdStep = d => { fWird = Math.max(1, Math.min(PAGES, fWird + d)); fGoal = 0; syncForm(); };
  $('fGoalChips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { fGoal = +b.dataset.d; syncForm(); } });
  $('fGoalN').addEventListener('input', () => { const d = parseInt($('fGoalN').value, 10); fGoal = d >= 1 && d <= 3650 ? d : 0; syncForm(true); });
  $('fPage').addEventListener('input', () => { if (fGoal) syncForm(true); });
  const fillSurahs = () => {
    const at = $('fSurah').value;
    $('fSurah').innerHTML = SURAHS.map(x => `<option value="${x.page}">${x.number}. ${esc(surahName(x))}</option>`).join('');
    if (at) $('fSurah').value = at;
  };
  fillSurahs();
  $('fSurah').addEventListener('change', () => { $('fPage').value = $('fSurah').value; });
  $('fPage').addEventListener('input', () => { const p = +$('fPage').value; if (p >= 1 && p <= PAGES) $('fSurah').value = String(surahAt(p).page); });
  // how long a khatma takes at this pace
  function khatmaEvery(n) {
    const d = Math.ceil(PAGES / n);
    if (d <= 45) return T('th_khatma_days', 'ختمة كل {n}', { n: daysLabel(d) });
    const mo = Math.round(d / 30);
    return T('th_khatma_months', 'ختمة كل {n}', { n: counted(mo, ['شهر', 'شهرين', 'أشهر', 'شهرًا'], 'th_month_one', 'th_month_many') });
  }
  function syncForm(keepGoalInput) {
    const q = fKind === 'quran';
    document.querySelectorAll('#fCovers button').forEach(b => b.classList.toggle('on', b.dataset.c === fCover));
    document.querySelectorAll('#fKind button').forEach(b => b.classList.toggle('on', b.dataset.k === fKind));
    document.querySelectorAll('#formSheet .q-only').forEach(el => { el.hidden = !q; });
    document.querySelectorAll('#formSheet .t-only').forEach(el => { el.hidden = q; });
    $('formSheet').classList.toggle('q-mode', q);
    $('fWirdChips').innerHTML = WIRD.map(([n, k, f]) => `<button type="button" data-n="${n}" class="${n === fWird ? 'on' : ''}"><b>${esc(T(k, f))}</b><small>${esc(khatmaEvery(n))}</small></button>`).join('');
    $('fWirdN').textContent = num(fWird);
    $('fWirdU').textContent = pagesWord(fWird);
    $('fWirdHint').textContent = khatmaEvery(fWird);
    // khatma goal: chips + any number of days; the daily amount then follows the goal
    $('fGoalChips').innerHTML = GOALS.map(d => `<button type="button" data-d="${d}" class="${d === fGoal ? 'on' : ''}">${esc(d ? daysLabel(d) : T('th_goal_none', 'بلا هدف'))}</button>`).join('');
    if (!keepGoalInput) $('fGoalN').value = fGoal && !GOALS.includes(fGoal) ? fGoal : '';
    const start = Math.max(1, Math.min(PAGES, parseInt($('fPage').value, 10) || 1));
    const per = fGoal ? Math.ceil((PAGES - start + 1) / fGoal) : 0;
    $('fGoalHint').textContent = fGoal
      ? T('th_goal_hint', 'نحو {n} كل يوم ({p} بعد كل صلاة)، ويتعدّل الورد تلقائيًا إن تقدّمت أو تأخّرت', { n: pagesLabel(per), p: pagesLabel(Math.max(1, Math.ceil(per / 5))) })
      : T('th_goal_hint_none', 'اختر مدة الختمة، فيُحسب وردك اليومي منها');
    document.querySelector('#formSheet .wird-amount').classList.toggle('by-goal', !!fGoal);
    $('fWhy').placeholder = q ? T('th_f_why_ph_q', 'لماذا تريد هذا الورد؟ مثلًا: أن يكون القرآن ربيع قلبي…') : T('th_f_why_ph', 'لماذا بدأت؟ اكتب ما يذكّرك حين تضعف…');
  }
  window.openForm = function (id, kind) {
    const j = id ? byId(id) : null;
    editId = j ? j.id : null;
    $('formTitle').textContent = j ? T('th_edit', 'تعديل الرحلة') : T('th_new', 'رحلة جديدة');
    $('fSave').textContent = j ? T('th_f_update', 'حفظ التعديل') : T('th_f_save', 'ابدأ الرحلة بسم الله');
    fKind = j ? j.kind : (kind || 'quit');
    $('fName').value = j ? j.name : '';
    $('fName').placeholder = fKind === 'quran' && !j ? T('th_q_name_ph', 'مثال: وِردي اليومي') : T('th_f_name_ph', 'مثال: رحلة ١');
    $('fWhy').value = j ? j.why || '' : '';
    $('fStart').value = $('fStart').dataset.def = toLocalInput(j ? cur(j).start : now());
    $('fStart').max = toLocalInput(now());
    fCover = j ? coverKey(j.cover) : DEF_COVER[fKind];
    coverPicked = !!j;
    fWird = j && isQ(j) ? j.quran.daily : 2;
    fGoal = j && isQ(j) && j.quran.goal ? j.quran.goal.days : 0;
    const pos = j && isQ(j) ? j.quran.pos : 1;
    $('fPage').value = pos; $('fSurah').value = String(surahAt(pos).page);
    // a journey keeps its kind: the Qur'an wird and the timed journeys are kept differently
    document.querySelectorAll('#fKind button').forEach(b => { b.disabled = !!j && (b.dataset.k === 'quran') !== isQ(j); });
    syncForm();
    openSheet('formSheet');
  };
  window.saveForm = function () {
    const q = fKind === 'quran';
    const name = $('fName').value.trim() || (q ? T('th_q_default_name', 'وِردي من القرآن') : T('th_default_name', 'رحلة {n}', { n: num(S.journeys.length + 1) }));
    const page = Math.max(1, Math.min(PAGES, parseInt($('fPage').value, 10) || 1));
    const j0 = editId && byId(editId);
    let start = $('fStart').value === $('fStart').dataset.def ? (j0 ? cur(j0).start : now()) : new Date($('fStart').value).getTime();
    if (!isFinite(start) || start > now()) start = now();
    if (editId) {
      const j = byId(editId);
      Object.assign(j, { name, why: $('fWhy').value.trim(), cover: fCover });
      if (isQ(j)) {
        j.quran.daily = fWird; j.quran.pos = page;
        // a changed goal starts from today; an unchanged one keeps its end date
        if (!fGoal) delete j.quran.goal;
        else if (!j.quran.goal || j.quran.goal.days !== fGoal) WirdCore.setGoal(j, fGoal);
      }
      else {
        j.kind = fKind;
        if (cur(j).start !== start) { cur(j).start = start; cur(j).seen = MILES.filter(m => streakDays(cur(j)) >= m); }
      }
    } else if (q) {
      S.journeys.unshift({ id: 'j' + now().toString(36), name, why: $('fWhy').value.trim(), kind: 'quran', cover: fCover, created: now(),
        streaks: [{ start: now(), seen: [] }], quran: { daily: fWird, pos: page, start: page, khatmat: 0, log: {} } });
      if (fGoal) WirdCore.setGoal(S.journeys[0], fGoal);
    } else {
      const s = { start };
      s.seen = MILES.filter(m => streakDays(s) >= m);   // a back-dated start does not replay old milestones
      S.journeys.push({ id: 'j' + now().toString(36), name, why: $('fWhy').value.trim(), kind: fKind, cover: fCover, created: now(), streaks: [s] });
    }
    save(); closeSheet();
    if (window.curId) renderView();
    renderHome();
    toast(editId ? T('th_saved', 'حُفظت التعديلات') : q ? T('th_q_started', 'بارك الله في وردك، ونفعك بالقرآن') : T('th_started', 'بدأت رحلتك — أعانك الله وثبّتك'));
  };

  // renew resolve after a slip
  window.openRenew = function () {
    $('rWhen').value = $('rWhen').dataset.def = toLocalInput(now()); $('rWhen').max = toLocalInput(now());
    $('rNote').value = '';
    openSheet('renewSheet');
  };
  window.doRenew = function () {
    const j = byId(window.curId); if (!j) return;
    // an untouched field means "now" (the input itself only keeps minutes)
    let at = $('rWhen').value === $('rWhen').dataset.def ? now() : new Date($('rWhen').value).getTime();
    if (!isFinite(at) || at > now()) at = now();
    if (at < cur(j).start) at = cur(j).start;
    const c = cur(j);
    c.end = at; if ($('rNote').value.trim()) c.note = $('rNote').value.trim();
    j.streaks.push({ start: at, seen: [] });
    save(); closeSheet(); renderView();
    toast(T('th_renewed', 'جدّدت العزم — «التائب من الذنب كمن لا ذنب له»'));
  };

  // delete
  window.askDelete = async function () {
    const j = byId(window.curId); if (!j) return;
    if (!await AppDialog.confirm(T('th_del_confirm', 'حذف «{n}» وكل سجلّها نهائيًا؟', { n: j.name }), { icon: 'delete', danger: true })) return;
    S.journeys = S.journeys.filter(x => x.id !== j.id); save();
    closeView();
  };

  // ---- weak moment ----
  const DHIKR = ['سبحان الله', 'الحمد لله', 'لا إله إلا الله', 'الله أكبر', 'أستغفر الله', 'لا حول ولا قوة إلا بالله', 'حسبي الله ونعم الوكيل', 'يا مقلّب القلوب ثبّت قلبي على دينك'];
  const P_LEN = 600, RING = 2 * Math.PI * 72;
  let pLeft = P_LEN, pTimer = null;
  window.openWeak = function () {
    const ws = (window.curId ? [byId(window.curId)] : S.journeys).filter(j => j && j.why);
    $('weakWhy').innerHTML = ws.length ? ws.map(j => `<div class="w">${esc(j.why)}<small>${esc(j.name)}</small></div>`).join('')
      : `<div class="w">﴿وَٱصْبِرْ وَمَا صَبْرُكَ إِلَّا بِٱللَّهِ﴾<small>سورة النحل ١٢٧</small></div>`;
    document.querySelectorAll('#weakSheet .steps input').forEach(i => { i.checked = false; });
    resetPatience();
    openSheet('weakSheet');
  };
  function renderPatience() {
    $('pTime').textContent = `${two(Math.floor(pLeft / 60))}:${two(pLeft % 60)}`;
    $('pRing').style.strokeDasharray = RING; $('pRing').style.strokeDashoffset = RING * (1 - pLeft / P_LEN);
    $('pDhikr').textContent = DHIKR[Math.floor((P_LEN - pLeft) / 12) % DHIKR.length];
  }
  function resetPatience() { stopPatience(); pLeft = P_LEN; renderPatience(); $('pBtn').hidden = false; $('pDone').hidden = true; $('pBtn').textContent = T('th_p_start', 'اصبر عشر دقائق'); }
  function stopPatience() { clearInterval(pTimer); pTimer = null; }
  window.togglePatience = function () {
    if (pTimer) { stopPatience(); $('pBtn').textContent = T('th_p_resume', 'تابع'); return; }
    if (pLeft <= 0) { pLeft = P_LEN; renderPatience(); }
    $('pBtn').hidden = false; $('pDone').hidden = true;
    $('pBtn').textContent = T('th_p_pause', 'إيقاف مؤقت');
    pTimer = setInterval(() => {
      pLeft--; renderPatience();
      if (pLeft <= 0) {
        stopPatience(); patienceDone();
      }
    }, 1000);
  };

  function patienceDone() {
    $('pBtn').hidden = true; $('pDone').hidden = false;
    $('pDhikr').textContent = T('th_p_done_short', 'أحسنت');
    $('pDone').scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (navigator.vibrate) navigator.vibrate([40, 60, 40]);
  }
  window.overcome = function () {
    S.overcome = (S.overcome || 0) + 1;
    const j = window.curId && byId(window.curId);
    if (j) j.overcome = (j.overcome || 0) + 1;
    save(); closeSheet();
    if (j) renderView();
    setTimeout(() => showWin({
      pic: '../images/thabat/moment.webp',
      title: T('th_win_title', 'الحمد لله'),
      text: T('th_win_text', 'تجاوزت لحظة الضعف بفضل الله وعونه. هذه بذرةٌ من الصبر غرستها اليوم.'),
      quote: C.hadith.find(x => x.ar.indexOf('يتصبّر') > 0)
    }), 300);
  };
  function showWin(o) {
    $('winPic').style.backgroundImage = `url('${o.pic}')`;
    $('winTitle').textContent = o.title; $('winText').textContent = o.text;
    $('winQuote').textContent = o.quote ? o.quote.ar : ''; $('winSrc').textContent = o.quote ? o.quote.src : '';
    $('winQuote').parentElement.hidden = !o.quote;
    $('winModal').classList.add('open');
    if (navigator.vibrate) navigator.vibrate([20, 60, 20]);
  }
  window.closeWin = () => { $('winModal').classList.remove('open'); setTimeout(checkMilestones, 350); };

  // ---- settings ----
  function syncSettings() {
    $('swSec').classList.toggle('on', !!S.settings.seconds);
    $('swHide').classList.toggle('on', !!S.settings.hideNumbers);
    $('swPin').classList.toggle('on', !!S.settings.pin);
  }
  window.openSettings = () => { syncSettings(); openSheet('setSheet'); };
  window.toggleSet = k => { S.settings[k] = !S.settings[k]; save(); syncSettings(); renderHome(); tick(); };
  window.exportData = function () {
    const data = JSON.stringify({ app: 'zad-thabat', v: 1, exported: new Date().toISOString(), journeys: S.journeys }, null, 1);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = `thabat-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('importFile').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(async t => {
      const d = JSON.parse(t);
      if (!d || !Array.isArray(d.journeys)) throw new Error('bad');
      const ok = d.journeys.filter(j => j && j.id && j.name && Array.isArray(j.streaks) && j.streaks.length && isFinite(j.streaks[0].start)
        && (j.kind !== 'quran' || (j.quran && j.quran.log && typeof j.quran.log === 'object' && j.quran.pos >= 1 && j.quran.pos <= PAGES && j.quran.daily >= 1)));
      if (!await AppDialog.confirm(T('th_import_confirm', 'استبدال رحلاتك الحالية بـ {n} من النسخة؟', { n: num(ok.length) }), { icon: 'warn' })) return;
      S.journeys = ok; save(); renderHome(); closeSheet(); toast(T('th_imported', 'تم الاستيراد'));
    }).catch(() => toast(T('th_import_err', 'الملف غير صالح')));
    e.target.value = '';
  });
  window.wipeAll = async function () {
    if (!await AppDialog.confirm(T('th_wipe_confirm', 'حذف كل الرحلات والإعدادات من هذا الجهاز نهائيًا؟'), { icon: 'delete', danger: true })) return;
    S = { journeys: [], settings: { seconds: false, hideNumbers: false, pin: null } };
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    closeSheet(); renderHome(); toast(T('th_wiped', 'حُذفت البيانات'));
  };

  // ---- PIN lock (privacy from casual eyes on a shared phone; not encryption) ----
  async function hash(pin) {
    const salt = S.settings.salt || (S.settings.salt = Math.random().toString(36).slice(2));
    if (window.crypto && crypto.subtle) {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    }
    let h = 0; for (const c of salt + pin) h = (h * 31 + c.charCodeAt(0)) | 0; return 'h' + h;
  }
  let pinMode = null, pinBuf = '', pinFirst = '';
  function buildKeypad() {
    $('keypad').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'x', 0, '⌫'].map(k => k === 'x' ? '<span></span>'
      : `<button type="button" data-k="${k}">${k === '⌫' ? '<svg class="i" viewBox="0 0 24 24"><path d="M21 5H8l-6 7 6 7h13z"/><path d="m16 9-6 6M10 9l6 6"/></svg>' : k}</button>`).join('');
  }
  function pinUi(msg) {
    document.querySelectorAll('#pinDots i').forEach((d, i) => d.classList.toggle('f', i < pinBuf.length));
    if (msg != null) $('pinMsg').textContent = msg;
  }
  function lock(mode) {
    pinMode = mode; pinBuf = ''; pinFirst = '';
    document.querySelector('#lock h2').textContent = mode === 'unlock' ? T('th_lock_title', 'أدخل الرمز') : T('th_pin_new', 'اختر رمزًا من ٤ أرقام');
    buildKeypad(); pinUi('');
    document.body.classList.add('locked');
  }
  $('keypad').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    const k = b.dataset.k;
    if (k === '⌫') { pinBuf = pinBuf.slice(0, -1); pinUi(); return; }
    if (pinBuf.length >= 4) return;
    pinBuf += k; pinUi();
    if (pinBuf.length < 4) return;
    if (pinMode === 'unlock') {
      if (await hash(pinBuf) === S.settings.pin) { document.body.classList.remove('locked'); pinBuf = ''; checkMilestones(); }
      else { $('pinDots').classList.add('shake'); setTimeout(() => $('pinDots').classList.remove('shake'), 400); pinBuf = ''; pinUi(T('th_pin_wrong', 'رمز غير صحيح')); }
    } else if (!pinFirst) {
      pinFirst = pinBuf; pinBuf = ''; document.querySelector('#lock h2').textContent = T('th_pin_again', 'أعد إدخال الرمز'); pinUi('');
    } else if (pinFirst === pinBuf) {
      S.settings.pin = await hash(pinBuf); save(); document.body.classList.remove('locked'); syncSettings();
      toast(T('th_pin_set', 'تم ضبط الرمز. إن نسيته فلا سبيل لاسترجاعه إلا بحذف البيانات.'));
    } else {
      pinFirst = ''; pinBuf = ''; document.querySelector('#lock h2').textContent = T('th_pin_new', 'اختر رمزًا من ٤ أرقام'); pinUi(T('th_pin_mismatch', 'الرمزان غير متطابقين'));
    }
  });
  window.togglePin = function () {
    if (S.settings.pin) { S.settings.pin = null; save(); syncSettings(); toast(T('th_pin_off', 'أُلغي القفل')); return; }
    closeSheet(); setTimeout(() => lock('set'), 300);
  };
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = now();
    else if (S.settings.pin && hiddenAt && now() - hiddenAt > 60e3) lock('unlock');
  });

  function toast(msg) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2800);
  }

  // ---- start ----
  function renderAll() { renderHome(); renderDaily(); renderLib(); if (window.curId) renderView(); }
  if (S.settings.pin) lock('unlock');
  renderAll();
  // Opened for the Qur'an wird (home «الختمة», ?wird=1): its page, or the form to start one.
  try {
    if (new URLSearchParams(location.search).get('wird') === '1') {
      const w = S.journeys.find(isQ);
      if (w) openView(w.id); else window.openForm(null, 'quran');
    }
  } catch { /* no URL API */ }
  checkMilestones();
  function onLang() { document.documentElement.dir = 'rtl'; document.documentElement.classList.toggle('ui-ltr', !['ar', 'ckb', 'ur', 'fa'].includes(lang())); fillSurahs(); renderAll(); buildKeypad(); }
  window.addEventListener('langchange', onLang);
  if (window.I18n) I18n.init().then(onLang, onLang);
})();
