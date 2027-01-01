// The in-app reader for saved PDFs (pages/books.html): continuous scrolling, pinch and
// double-tap zoom, a page slider, night pages, and it reopens where you stopped.
// Cached bytes are rendered inside the page (pop-ups and the platform PDF handler are not
// reliable in Android WebView). Only the pages around the screen are rastered.
(function () {
  const $ = id => document.getElementById(id);
  const dialog = $('bkReader'), scroller = $('bkReaderScroll'), pages = $('bkReaderPages');
  const input = $('bkReaderPage'), slider = $('bkReaderSlider');
  const POS_KEY = 'zad-reader-pos', NIGHT_KEY = 'zad-reader-night';
  const MAX_ZOOM = 4, GAP = 8;

  const TEXT = {
    ar: { loading: 'جارٍ التحميل…', error: 'تعذّر فتح الكتاب. يمكنك حفظ الملف وفتحه باستخدام قارئ PDF.', page: 'رقم الصفحة', out: 'تصغير', in: 'تكبير', night: 'صفحات ليلية', slider: 'التنقل بين الصفحات', resumed: 'تابعت من صفحة {n}', restart: 'من البداية' },
    en: { loading: 'Loading…', error: "Couldn't open the book. Save the file to open it in a PDF reader.", page: 'Page number', out: 'Zoom out', in: 'Zoom in', night: 'Night pages', slider: 'Move between pages', resumed: 'Resumed at page {n}', restart: 'Start over' },
    tr: { loading: 'Yükleniyor…', error: 'Kitap açılamadı. Dosyayı kaydedip PDF okuyucuda açabilirsiniz.', page: 'Sayfa numarası', out: 'Uzaklaştır', in: 'Yakınlaştır', night: 'Gece sayfaları', slider: 'Sayfalar arasında gezin', resumed: '{n}. sayfadan devam', restart: 'Baştan başla' },
    ur: { loading: 'لوڈ ہو رہا ہے…', error: 'کتاب نہیں کھل سکی۔ فائل محفوظ کر کے پی ڈی ایف ریڈر میں کھولیں۔', page: 'صفحہ نمبر', out: 'چھوٹا کریں', in: 'بڑا کریں', night: 'رات کے صفحات', slider: 'صفحات میں جائیں', resumed: 'صفحہ {n} سے جاری', restart: 'شروع سے' },
    ckb: { loading: 'باردەکرێت…', error: 'کتێبەکە نەکرایەوە. فایلەکە پاشەکەوت بکە و بە خوێنەری PDF بیکەرەوە.', page: 'ژمارەی لاپەڕە', out: 'بچووککردنەوە', in: 'گەورەکردنەوە', night: 'لاپەڕەی شەوانە', slider: 'گەڕان لە نێوان لاپەڕەکان', resumed: 'بەردەوامبوون لە لاپەڕە {n}', restart: 'لە سەرەتاوە' },
    hi: { loading: 'लोड हो रहा है…', error: 'किताब नहीं खुल सकी। फ़ाइल सेव करके उसे किसी PDF रीडर में खोलें।', page: 'पृष्ठ नंबर', out: 'छोटा करें', in: 'बड़ा करें', night: 'नाइट मोड', slider: 'पृष्ठ बदलें', resumed: 'पृष्ठ {n} से जारी', restart: 'शुरू से' },
    bn: { loading: 'লোড হচ্ছে…', error: 'বইটি খোলা যায়নি। ফাইলটি সেভ করে কোনো PDF রিডারে খুলুন।', page: 'পৃষ্ঠা নম্বর', out: 'জুম কমান', in: 'জুম বাড়ান', night: 'নাইট মোড', slider: 'অন্য পৃষ্ঠায় যান', resumed: 'পৃষ্ঠা {n} থেকে আবার শুরু হলো', restart: 'প্রথম থেকে' },
    id: { loading: 'Memuat…', error: 'Buku tidak dapat dibuka. Simpan filenya untuk dibuka di pembaca PDF.', page: 'Nomor halaman', out: 'Perkecil', in: 'Perbesar', night: 'Halaman gelap', slider: 'Berpindah halaman', resumed: 'Dilanjutkan dari halaman {n}', restart: 'Dari awal' },
    fr: { loading: 'Chargement…', error: 'Impossible d\'ouvrir le livre. Enregistrez le fichier pour l\'ouvrir dans un lecteur PDF.', page: 'Numéro de page', out: 'Zoom arrière', in: 'Zoom avant', night: 'Pages en mode nuit', slider: 'Parcourir les pages', resumed: 'Reprise à la page {n}', restart: 'Depuis le début' },
    es: { loading: 'Cargando…', error: 'No se pudo abrir el libro. Guarda el archivo y ábrelo con un lector de PDF.', page: 'Número de página', out: 'Alejar', in: 'Acercar', night: 'Modo nocturno', slider: 'Moverse entre páginas', resumed: 'Continúas en la página {n}', restart: 'Desde el principio' },
    ml: { loading: 'ലോഡ് ചെയ്യുന്നു…', error: 'പുസ്തകം തുറക്കാനായില്ല. PDF റീഡറിൽ തുറക്കാൻ ഫയൽ സേവ് ചെയ്യുക.', page: 'പേജ് നമ്പർ', out: 'ചെറുതാക്കുക', in: 'വലുതാക്കുക', night: 'രാത്രി പേജുകൾ', slider: 'പേജുകൾക്കിടയിൽ നീങ്ങുക', resumed: 'പേജ് {n} മുതൽ തുടർന്നു', restart: 'ആദ്യം മുതൽ' },
    fa: { loading: 'در حال بارگذاری…', error: 'کتاب باز نشد. فایل را ذخیره کنید تا در یک PDF‌خوان باز شود.', page: 'شمارهٔ صفحه', out: 'کوچک‌نمایی', in: 'بزرگ‌نمایی', night: 'صفحه‌های شب', slider: 'جابه‌جایی میان صفحه‌ها', resumed: 'ادامه از صفحهٔ {n}', restart: 'از آغاز' },
  };
  const text = () => TEXT[document.documentElement.lang.split('-')[0]] || TEXT.ar;

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } },
  };
  const positions = () => { try { return JSON.parse(store.get(POS_KEY)) || {}; } catch { return {}; } };

  let pdfModule, reading = null, serial = 0;

  // ---------- layout ----------
  // Width of a page at zoom 1; every page wrapper is this times the zoom.
  const fitWidth = () => Math.max(120, Math.min(900, scroller.clientWidth - 16));
  function sizePage(p) {
    const w = Math.floor(fitWidth() * reading.zoom);
    p.el.style.width = w + 'px';
    p.el.style.height = Math.floor(w * p.ratio) + 'px';
  }
  function layout() { reading.pages.forEach(sizePage); }

  // the page crossing a line 40% down the screen
  function pageAtScroll() {
    const list = reading.pages, line = scroller.scrollTop + scroller.clientHeight * 0.4;
    if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2 && scroller.scrollTop > 0) return list.length;
    let lo = 0, hi = list.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (list[mid].el.offsetTop <= line) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  }

  function showPage(n) {
    const r = reading;
    r.page = n;
    r.pages.forEach((p, i) => p.el.classList.toggle('current', i === n - 1));
    if (document.activeElement !== input) input.value = n;
    slider.value = n;
    slider.style.setProperty('--at', (r.pages.length > 1 ? (n - 1) / (r.pages.length - 1) * 100 : 100) + '%');
    $('bkReaderPrev').disabled = n <= 1;
    $('bkReaderNext').disabled = n >= r.pages.length;
    const pos = positions();
    pos[r.key] = n;
    store.set(POS_KEY, JSON.stringify(pos));
  }

  function goTo(n) {
    const r = reading;
    if (!r?.pdf || !Number.isFinite(n)) return;
    n = Math.min(r.pages.length, Math.max(1, Math.round(n)));
    scroller.scrollTop = r.pages[n - 1].el.offsetTop - headRoom();
    // near the end the last pages cannot reach the top: keep the one asked for
    r.hold = { page: n, top: scroller.scrollTop };
    showPage(n);
    render();
  }
  const headRoom = () => (dialog.classList.contains('immersive') ? GAP : $('bkReaderHead').offsetHeight + GAP);

  // ---------- rendering ----------
  // One page at a time, nearest to the reader first; pages far away give their memory back.
  async function render() {
    const r = reading;
    if (!r?.pdf || r.busy) return;
    const span = r.zoom > 1.5 ? 1 : 2;
    const near = [0, 1, -1, 2, -2].filter(d => Math.abs(d) <= span).map(d => r.page - 1 + d).filter(i => r.pages[i]);
    r.pages.forEach((p, i) => {
      if (p.canvas && !near.includes(i)) { p.canvas.width = p.canvas.height = 0; p.canvas.remove(); p.canvas = null; p.drawn = 0; }
    });
    const i = near.find(j => r.pages[j].drawn !== Math.floor(fitWidth() * r.zoom) && !r.pages[j].failed);
    if (i === undefined) return;
    const p = r.pages[i], cssWidth = Math.floor(fitWidth() * r.zoom);
    r.busy = true;
    try {
      const page = await r.pdf.getPage(i + 1);
      if (reading !== r) return;
      const natural = page.getViewport({ scale: 1 });
      const ratio = natural.height / natural.width;
      if (Math.abs(ratio - p.ratio) > 0.001) {
        const before = p.el.offsetHeight;
        p.ratio = ratio; sizePage(p);
        if (i < r.page - 1) scroller.scrollTop += p.el.offsetHeight - before;
      }
      const viewport = page.getViewport({ scale: cssWidth / natural.width });
      const dpr = Math.min(window.devicePixelRatio || 1, 2, 4096 / Math.max(viewport.width, viewport.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width * dpr));
      canvas.height = Math.max(1, Math.floor(viewport.height * dpr));
      r.render = page.render({ canvas, canvasContext: canvas.getContext('2d', { alpha: false }), viewport, transform: [dpr, 0, 0, dpr, 0, 0], background: '#fff' });
      await r.render.promise;
      if (reading !== r) return;
      // swap only once drawn, so zooming never blanks the page
      if (p.canvas) { p.canvas.width = p.canvas.height = 0; p.canvas.remove(); }
      p.el.appendChild(canvas);
      p.canvas = canvas; p.drawn = cssWidth;
    } catch {
      if (reading === r) { p.failed = true; status(text().error); }
    } finally {
      r.busy = false;
      if (reading === r) render();
    }
  }

  // ---------- zoom ----------
  // (x, y) is the point on screen that should stay under the finger.
  function setZoom(z, x = scroller.clientWidth / 2, y = scroller.clientHeight / 2) {
    const r = reading;
    if (!r?.pdf) return;
    z = Math.min(MAX_ZOOM, Math.max(1, z));
    if (z !== r.zoom) {
      const box = scroller.getBoundingClientRect();
      const n = pageAtScroll();
      const el = r.pages[n - 1].el, was = el.getBoundingClientRect();
      const fx = (box.left + x - was.left) / was.width, fy = (box.top + y - was.top) / was.height;
      r.zoom = z; r.hold = null;
      layout();
      const now = el.getBoundingClientRect();
      scroller.scrollLeft += now.left + fx * now.width - box.left - x;
      scroller.scrollTop += now.top + fy * now.height - box.top - y;
    }
    $('bkReaderZoomOut').disabled = z <= 1;
    $('bkReaderZoomIn').disabled = z >= MAX_ZOOM;
  }

  let pinch = null, tap = null, lastTap = 0, tapTimer;
  const spread = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  scroller.addEventListener('touchstart', e => {
    if (e.touches.length === 2 && reading?.pdf) { pinch = { gap: spread(e.touches), zoom: reading.zoom }; tap = null; clearTimeout(tapTimer); }
  }, { passive: true });
  scroller.addEventListener('touchmove', e => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    const box = scroller.getBoundingClientRect(), [a, b] = e.touches;
    setZoom(pinch.zoom * spread(e.touches) / pinch.gap, (a.clientX + b.clientX) / 2 - box.left, (a.clientY + b.clientY) / 2 - box.top);
  }, { passive: false });
  const endPinch = e => { if (pinch && e.touches.length < 2) { pinch = null; render(); } };
  scroller.addEventListener('touchend', endPinch);
  scroller.addEventListener('touchcancel', endPinch);

  // one tap hides or shows the bars; two taps zoom in on that spot and back
  scroller.addEventListener('pointerdown', e => { tap = e.isPrimary ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; });
  scroller.addEventListener('pointerup', e => {
    if (!tap || !e.isPrimary || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 10 || e.timeStamp - tap.t > 350) return;
    clearTimeout(tapTimer);
    if (e.timeStamp - lastTap < 300) {
      lastTap = 0;
      const box = scroller.getBoundingClientRect();
      setZoom(reading?.zoom > 1 ? 1 : 2.2, e.clientX - box.left, e.clientY - box.top);
      render();
    } else {
      lastTap = e.timeStamp;
      tapTimer = setTimeout(() => dialog.classList.toggle('immersive'), 300);
    }
  });

  let frame = 0;
  scroller.addEventListener('scroll', () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const r = reading;
      if (!r?.pdf || pinch) return;
      if (r.hold && Math.abs(scroller.scrollTop - r.hold.top) < 2) return;
      r.hold = null;
      const n = pageAtScroll();
      if (n !== r.page) { showPage(n); render(); }
    });
  }, { passive: true });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!reading?.pdf) return;
      const n = reading.page;
      layout(); goTo(n);
    }, 150);
  });

  // ---------- open / close ----------
  function status(msg) { $('bkReaderStatus').textContent = msg; }
  let noteTimer;
  function note(n) {
    const el = $('bkReaderNote');
    el.querySelector('span').textContent = text().resumed.replace('{n}', n);
    $('bkReaderRestart').textContent = text().restart;
    el.hidden = false;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { el.hidden = true; }, 5000);
  }
  function setNight(on) {
    dialog.classList.toggle('night', on);
    $('bkReaderNight').setAttribute('aria-pressed', String(on));
  }
  function ready(on) {
    [input, slider, $('bkReaderPrev'), $('bkReaderNext'), $('bkReaderZoomOut'), $('bkReaderZoomIn')].forEach(el => { el.disabled = !on; });
  }

  function close(fromBack = false) {
    if (!dialog.open && !reading) return;
    if (!fromBack && window.BackClose) window.BackClose.closed();
    ++serial;
    clearTimeout(resizeTimer); clearTimeout(tapTimer); clearTimeout(noteTimer);
    const old = reading; reading = null; pinch = tap = null;
    old?.render?.cancel();
    old?.task?.destroy().catch(() => {});
    old?.pages.forEach(p => { if (p.canvas) p.canvas.width = p.canvas.height = 0; });
    pages.textContent = '';
    if (dialog.open) dialog.close();
  }

  async function open({ key, title, blob, onFile }) {
    if (dialog.open) close();
    const token = ++serial;
    const r = reading = { key, blob, onFile, page: 1, zoom: 1, task: null, pdf: null, render: null, busy: false, hold: null, pages: [] };
    const t = text();
    $('bkReaderTitle').textContent = title;
    input.setAttribute('aria-label', t.page);
    slider.setAttribute('aria-label', t.slider);
    for (const [id, label] of [['bkReaderZoomOut', t.out], ['bkReaderZoomIn', t.in], ['bkReaderNight', t.night]]) {
      $(id).setAttribute('aria-label', label); $(id).title = label;
    }
    slider.dir = document.documentElement.dir || 'rtl';
    dialog.classList.remove('immersive');
    setNight(store.get(NIGHT_KEY) === '1');
    $('bkReaderNote').hidden = true;
    $('bkReaderTotal').textContent = '/ 0';
    input.value = 1; slider.max = 1; slider.value = 1;
    ready(false);
    status(t.loading);
    dialog.showModal();
    if (window.BackClose) window.BackClose.opened(() => close(true));
    const stale = () => reading !== r || token !== serial;
    try {
      if (!pdfModule) pdfModule = import('../js/vendor/pdfjs/pdf.min.mjs').catch(e => { pdfModule = null; throw e; });
      const lib = await pdfModule;
      if (stale()) return;
      lib.GlobalWorkerOptions.workerSrc = new URL('../js/vendor/pdfjs/pdf.worker.min.mjs', location.href).href;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (stale()) return;
      r.task = lib.getDocument({ data: bytes, isEvalSupported: false, useWasm: false, enableXfa: false });
      const pdf = await r.task.promise;
      const first = (await pdf.getPage(1)).getViewport({ scale: 1 });
      if (stale()) return;
      r.pdf = pdf;
      for (let i = 0; i < pdf.numPages; i++) {
        const el = document.createElement('div');
        el.className = 'rd-page';
        el.dataset.page = i + 1;
        pages.appendChild(el);
        r.pages.push({ el, ratio: first.height / first.width, canvas: null, drawn: 0 });
      }
      status('');
      input.max = slider.max = pdf.numPages;
      $('bkReaderTotal').textContent = '/ ' + pdf.numPages;
      ready(true);
      layout();
      setZoom(1);
      const saved = Math.min(pdf.numPages, positions()[key] || 1);
      goTo(saved);
      if (saved > 1) note(saved);
    } catch {
      if (!stale()) status(t.error);
    }
  }

  $('bkReaderClose').onclick = () => close();
  dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
  $('bkReaderFile').onclick = () => { if (reading?.onFile) reading.onFile(); };
  $('bkReaderNight').onclick = () => { const on = !dialog.classList.contains('night'); setNight(on); store.set(NIGHT_KEY, on ? '1' : '0'); };
  $('bkReaderPrev').onclick = () => goTo(reading.page - 1);
  $('bkReaderNext').onclick = () => goTo(reading.page + 1);
  input.onchange = () => goTo(Number(input.value));
  input.onfocus = () => input.select();
  input.onkeydown = e => { if (e.key === 'Enter') input.blur(); };
  slider.oninput = () => goTo(Number(slider.value));
  $('bkReaderZoomOut').onclick = () => { setZoom(reading.zoom - .5); render(); };
  $('bkReaderZoomIn').onclick = () => { setZoom(reading.zoom + .5); render(); };
  $('bkReaderRestart').onclick = () => { $('bkReaderNote').hidden = true; goTo(1); };

  window.ZadReader = { open, close };
})();
