/**
 * i18n - Internationalization Engine for Zad Al-Muslim
 * Languages: Arabic (ar), English (en), Kurdish Sorani (ckb), Turkish (tr), Urdu (ur),
 * Hindi (hi), Bengali (bn), Indonesian (id), French (fr), Spanish (es),
 * Malayalam (ml), Persian (fa). See docs/translation.md.
 */
const I18n = (() => {
  const STORAGE_KEY = 'zad_lang';
  const DEFAULT_LANG = 'ar';
  const RTL_LANGS = ['ar', 'ckb', 'ur', 'fa'];

  let currentLang = localStorage.getItem(STORAGE_KEY) || DEFAULT_LANG;
  let translations = {};

  // Resolve the i18n folder relative to THIS script so it works from the root
  // (index.html) and from sub-pages (pages/*.html) and any deploy base.
  const _SCRIPT_SRC = (() => {
    if (document.currentScript && document.currentScript.src)
      return document.currentScript.src;
    // Fallback: find the script tag by its src attribute (covers dev servers
    // that break document.currentScript)
    const s = document.querySelector('script[src*="i18n.js"]');
    return s ? s.src : '';
  })();
  const _I18N_BASE = _SCRIPT_SRC
    ? new URL(_SCRIPT_SRC.replace(/i18n\.js(?:\?.*)?$/, 'i18n/')).href
    : new URL('../js/i18n/', document.baseURI).href;

  async function loadLang(lang) {
    if (translations[lang]) return translations[lang];
    try {
      const mod = await import(`${_I18N_BASE}${lang}.js`);
      translations[lang] = mod.default || {};
      return translations[lang];
    } catch (e) {
      console.warn(`Failed to load lang: ${lang}`, e);
      if (lang !== DEFAULT_LANG) return loadLang(DEFAULT_LANG);
      return {};
    }
  }

  function t(key, params = {}) {
    const dict = translations[currentLang] || translations[DEFAULT_LANG] || {};
    let str = dict[key] || translations[DEFAULT_LANG]?.[key] || key;
    Object.keys(params).forEach((k) => {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), params[k]);
    });
    return str;
  }

  // Localized content name (surah / reciter / station) from window.I18N_NAMES. A language
  // without its own form of a name shows the Latin one; ar/ckb/ur/fa fall back to the Arabic
  // `fallback` supplied by the caller (those languages use Arabic script natively).
  function name(category, key, fallback) {
    const cat =
      (typeof window !== 'undefined' &&
        window.I18N_NAMES &&
        window.I18N_NAMES[category]) ||
      {};
    const e = cat[key];
    if (e && e[currentLang]) return e[currentLang];
    if (e && e.en && !isRTL()) return e.en;
    return fallback != null ? fallback : key;
  }

  async function setLang(lang) {
    currentLang = lang;
    localStorage.setItem(STORAGE_KEY, lang);
    updateFonts();
    // Load the dictionary BEFORE applying — otherwise applyTranslations()
    // reads an empty dict and the UI stays in the previous language.
    await loadLang(lang);
    applyTranslations();
    updateDir();
    document.documentElement.lang = lang;
    document.querySelectorAll('.lang-btn[data-lang]').forEach((btn) => {
      const active = btn.dataset.lang === lang;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    window.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
  }

  function getLang() {
    return currentLang;
  }

  function isRTL() {
    return RTL_LANGS.includes(currentLang);
  }

  function updateDir() {
    document.documentElement.dir = isRTL() ? 'rtl' : 'ltr';
  }

  // Tajawal has no پ چ ژ گ ی. While the app is in Persian, css/fonts-fa.css gives the Arabic
  // letters of that family to Vazirmatn; the other languages keep Tajawal and never fetch it.
  function updateFonts() {
    const id = 'i18nPersianFonts';
    const link = document.getElementById(id);
    if (currentLang !== 'fa') {
      if (link) link.remove();
      return;
    }
    if (link) return;
    const el = document.createElement('link');
    el.id = id;
    el.rel = 'stylesheet';
    el.href = new URL('../../css/fonts-fa.css', _I18N_BASE).href;
    document.head.appendChild(el);
  }

  function applyTranslations() {
    const dict = translations[currentLang] || {};

    // Text content
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key && dict[key]) el.innerHTML = dict[key];
    });

    // innerHTML (for elements with mixed content)
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      if (key && dict[key]) el.innerHTML = dict[key];
    });

    // Placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key && dict[key]) el.placeholder = dict[key];
    });

    // Title attributes
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      if (key && dict[key]) el.title = dict[key];
    });

    // Aria-label
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria');
      if (key && dict[key]) el.setAttribute('aria-label', dict[key]);
    });

    // Document title
    const titleKey = document.querySelector('meta[name="i18n-title"]')?.content;
    if (titleKey && dict[titleKey]) document.title = dict[titleKey];
  }

  async function init() {
    updateFonts();
    await loadLang(currentLang);
    updateDir();
    document.documentElement.lang = currentLang;
    applyTranslations();
  }

  // Shared language metadata: native labels and English names, independent of nationality.
  const LANGS = [
    { code: 'ar', label: 'العربية', en: 'Arabic' },
    { code: 'en', label: 'English', en: 'English' },
    { code: 'ckb', label: 'کوردی', en: 'Kurdish (Sorani)' },
    { code: 'tr', label: 'Türkçe', en: 'Turkish' },
    { code: 'ur', label: 'اردو', en: 'Urdu' },
    { code: 'hi', label: 'हिन्दी', en: 'Hindi' },
    { code: 'bn', label: 'বাংলা', en: 'Bengali' },
    { code: 'id', label: 'Indonesia', en: 'Indonesian' },
    { code: 'fr', label: 'Français', en: 'French' },
    { code: 'es', label: 'Español', en: 'Spanish' },
    { code: 'ml', label: 'മലയാളം', en: 'Malayalam' },
    { code: 'fa', label: 'فارسی', en: 'Persian' },
  ];

  const languageArt = (code, kind) =>
    new URL('../../icons/language/' + code + '-' + kind + '.webp', _I18N_BASE)
      .href;

  const GLOBE_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.2"/><path d="M2.8 12h18.4"/><path d="M12 2.8c2.6 2.85 4.1 6.1 4.1 9.2S14.6 18.35 12 21.2C9.4 18.35 7.9 15.1 7.9 12S9.4 5.65 12 2.8z"/></svg>';

  // Language switcher widget (inline button row — used in index settings)
  function createSwitcher(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    if (
      container.closest('#settingsLanguageDialog') &&
      window.ZadSettingsLanguage
    ) {
      window.ZadSettingsLanguage.mount(
        container,
        LANGS,
        languageArt,
        async (lang) => {
          await loadLang(lang);
          return Boolean(translations[lang]);
        },
      );
      return;
    }
    container.innerHTML = LANGS.map(
      (l) => `
      <button type="button" class="lang-btn ${l.code === currentLang ? 'active' : ''}"
              data-lang="${l.code}" title="${l.label}" aria-pressed="${l.code === currentLang}">
        <img class="lang-glyph" src="${languageArt(l.code, 'badge')}" alt="" width="32" height="32">
        <span class="lang-name" lang="${l.code}" dir="auto">${l.label}</span>
      </button>
    `,
    ).join('');
    container.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-lang]');
      if (!btn) return;
      container.querySelectorAll('.lang-btn').forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      setLang(btn.dataset.lang);
    });
  }

  // --- Bottom-sheet language picker (reusable + first-run prompt) ----------
  function _ensureSheetStyles() {
    if (document.getElementById('i18nSheetStyle')) return;
    const css = `
.i18n-ls-backdrop{position:fixed;inset:0;z-index:100000;display:flex;align-items:flex-end;justify-content:center;
  background:rgba(20,12,4,0);backdrop-filter:blur(0);-webkit-backdrop-filter:blur(0);
  transition:background .35s ease, backdrop-filter .35s ease;}
.i18n-ls-backdrop.open{background:rgba(20,12,4,.46);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);}
.i18n-ls-sheet{width:100%;max-width:460px;box-sizing:border-box;--ls-gold:#b48737;--ls-gold-edge:#b4873770;--ls-gold-glow:#c59b4f42;
  max-height:calc(100vh - var(--zad-status-top, 0px));max-height:calc(100dvh - var(--zad-status-top, 0px));overflow-y:auto;overscroll-behavior:contain;
  background:var(--sm-panel,linear-gradient(180deg, rgba(255,252,245,.985), rgba(247,241,229,.985)));
  border:1.5px solid var(--ls-gold-edge);border-bottom:none;border-radius:26px 26px 0 0;
  box-shadow:0 -20px 60px rgba(60,40,10,.30);padding:10px 16px calc(20px + var(--zad-safe-bottom, env(safe-area-inset-bottom)));
  transform:translateY(101%);transition:transform .42s cubic-bezier(.22,1,.36,1);}
.i18n-ls-backdrop.open .i18n-ls-sheet{transform:translateY(0);}
[data-theme="dark"] .i18n-ls-sheet,[data-theme="plain-dark"] .i18n-ls-sheet{--ls-gold:#e9bf70;--ls-gold-edge:#e1b86a62;--ls-gold-glow:#efc16d64;}
[data-theme="dark"] .i18n-ls-sheet{background:#101829f8;}
[data-theme="plain-dark"] .i18n-ls-sheet{background:#090909;}
[data-theme="light"] .i18n-ls-sheet{background:#f8fafcf9;}
[data-theme="sepia"] .i18n-ls-sheet{background:#f9f0dff9;}
.i18n-ls-handle{width:42px;height:5px;border-radius:99px;background:var(--sm-off,rgba(120,90,40,.25));margin:6px auto 12px;}
.i18n-ls-head{display:flex;align-items:center;justify-content:flex-start;gap:12px;padding:2px 3px 18px;}
.i18n-ls-globe{width:44px;height:44px;flex:0 0 44px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  background:radial-gradient(circle at 50% 32%,#d6a85822,#d6a85807);
  border:2px solid var(--ls-gold);color:var(--ls-gold);box-shadow:0 0 12px var(--ls-gold-glow);}
.i18n-ls-globe svg{width:23px;height:23px;}
.i18n-ls-title{font-family:'Tajawal',sans-serif;font-size:1.34rem;font-weight:800;color:var(--sm-text,#1A1208);line-height:1.1;}
.i18n-ls-sub{font-size:.88rem;color:var(--sm-muted,#7A6248);letter-spacing:.03em;margin-top:3px;font-family:'Tajawal',sans-serif;}
.i18n-ls-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px 10px;margin:0 auto;max-width:420px;}
.i18n-ls-row{position:relative;display:grid;place-items:center;width:100%;min-width:0;box-sizing:border-box;min-height:44px;
  padding:2px;border:0;border-radius:999px;background:transparent;cursor:pointer;
  text-align:center;font-family:'Tajawal',sans-serif;transition:transform .15s ease,border-color .2s ease,box-shadow .2s ease;
  opacity:0;transform:translateY(13px);animation:i18nRowIn .32s cubic-bezier(.22,1,.36,1) forwards;}
.i18n-ls-row:last-child:nth-child(odd){grid-column:1/-1;justify-self:center;width:calc((100% - 10px)/2);}
@keyframes i18nRowIn{to{opacity:1;transform:translateY(0);}}
.i18n-ls-row:active{transform:scale(.97);}
.i18n-ls-row[data-lang="ar"]{--ls-rim:#4e8384;}
.i18n-ls-row[data-lang="en"]{--ls-rim:#416f96;}
.i18n-ls-row[data-lang="ckb"]{--ls-rim:#7368a5;}
.i18n-ls-row[data-lang="tr"]{--ls-rim:#a34b52;}
.i18n-ls-row[data-lang="ur"]{--ls-rim:#4a8062;}
.i18n-ls-row[data-lang="hi"]{--ls-rim:#b06a34;}
.i18n-ls-row[data-lang="bn"]{--ls-rim:#5c8539;}
.i18n-ls-row[data-lang="id"]{--ls-rim:#a53f6b;}
.i18n-ls-row[data-lang="fr"]{--ls-rim:#8056a3;}
.i18n-ls-row[data-lang="es"]{--ls-rim:#a5823a;}
.i18n-ls-row[data-lang="ml"]{--ls-rim:#2f8a93;}
.i18n-ls-row[data-lang="fa"]{--ls-rim:#5a6fb0;}
.i18n-ls-row:not(.active)::after{content:"";position:absolute;inset:4px 6px;border:2.5px solid var(--ls-rim);border-radius:999px;pointer-events:none;opacity:.94;}
.i18n-ls-row.active .i18n-ls-glyph{filter:drop-shadow(0 0 6px var(--ls-gold-glow));}
.i18n-ls-row:focus-visible{outline:2px solid var(--ls-gold);outline-offset:3px;}
.i18n-ls-glyph{display:block;width:100%;height:auto;aspect-ratio:5/2;object-fit:contain;min-width:0;}
.i18n-ls-check{position:absolute;inset-block-start:-4px;inset-inline-end:7px;z-index:2;pointer-events:none;display:grid;place-items:center;width:25px;height:25px;
  border-radius:50%;background:linear-gradient(145deg,#fff0b7,#d0a249);color:#594318;border:1px solid #f4d88e;box-shadow:0 2px 5px #0005;
  font:800 17px/1 Tajawal,sans-serif;opacity:0;transform:scale(.5);transition:.2s;}
.i18n-ls-row.active .i18n-ls-check{opacity:1;transform:scale(1);}
@media(max-width:320px){.i18n-ls-list{gap:10px 5px;}.i18n-ls-row:last-child:nth-child(odd){width:calc((100% - 5px)/2);}}
@media (prefers-reduced-motion:reduce){.i18n-ls-row{animation:none;opacity:1;transform:none;}.i18n-ls-sheet,.i18n-ls-backdrop{transition:none;}}`;
    const s = document.createElement('style');
    s.id = 'i18nSheetStyle';
    s.textContent = css;
    document.head.appendChild(s);
  }

  function openLangSheet(opts) {
    opts = opts || {};
    _ensureSheetStyles();
    const existing = document.getElementById('i18nLangSheetWrap');
    if (existing) existing.remove();

    const wrap = document.createElement('div');
    wrap.id = 'i18nLangSheetWrap';
    wrap.className = 'i18n-ls-backdrop';
    wrap.dir = isRTL() ? 'rtl' : 'ltr';
    const rows = LANGS.map(
      (l, i) => `
      <button type="button" class="i18n-ls-row${l.code === currentLang ? ' active' : ''}" data-lang="${l.code}" aria-label="${l.label} (${l.en})" aria-pressed="${l.code === currentLang}" style="animation-delay:${(0.06 + i * 0.05).toFixed(2)}s">
        <img class="i18n-ls-glyph" src="${languageArt(l.code, 'pill')}" alt="" width="360" height="144">
        <span class="i18n-ls-check" aria-hidden="true">✓</span>
      </button>`,
    ).join('');
    wrap.innerHTML = `
      <div class="i18n-ls-sheet" role="dialog" aria-modal="true" aria-label="Choose language">
        <div class="i18n-ls-handle"></div>
        <div class="i18n-ls-head">
          <div class="i18n-ls-globe">${GLOBE_SVG}</div>
          <div>
            <div class="i18n-ls-title">${opts.firstRun ? 'اختر لغتك' : 'اختر اللغة'}</div>
            <div class="i18n-ls-sub">Choose your language</div>
          </div>
        </div>
        <div class="i18n-ls-list">${rows}</div>
      </div>`;
    document.body.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add('open'));

    let chosen = false;
    const close = (persistDefault) => {
      if (opts.firstRun && persistDefault && !chosen) {
        try {
          localStorage.setItem(STORAGE_KEY, currentLang);
        } catch (e) {}
      }
      wrap.classList.remove('open');
      setTimeout(() => wrap.remove(), 320);
      if (typeof opts.onClose === 'function') setTimeout(opts.onClose, 340);
    };
    wrap.addEventListener('click', (e) => {
      const row = e.target.closest('[data-lang]');
      if (row) {
        chosen = true;
        setLang(row.dataset.lang);
        close();
        return;
      }
      if (e.target === wrap) close(true); // tap backdrop to dismiss
    });
  }

  // Show the picker automatically the very first time (no language chosen yet).
  // onDone runs after the sheet closes (language chosen or sheet dismissed), so
  // the page can continue its first-run steps. Returns true when it was shown.
  function maybeFirstRun(onDone) {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) {
        openLangSheet({ firstRun: true, onClose: onDone });
        return true;
      }
    } catch (e) {}
    return false;
  }

  return {
    t,
    name,
    init,
    setLang,
    getLang,
    isRTL,
    applyTranslations,
    loadLang,
    createSwitcher,
    openLangSheet,
    maybeFirstRun,
  };
})();

// Global shorthand
window.I18n = I18n;
window.t = I18n.t;
