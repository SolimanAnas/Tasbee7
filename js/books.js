/* books.js — «تحميل كتب PDF» (pages/books.html): a library of PDF books to read or keep.
   Data: data/books/<library>.json (now: «رسالة الحرمين», risala.prh.gov.sa — titles,
   authors and descriptions as published there; each PDF checked: a valid PDF whose
   cover shows that title and author; pages and size measured).

   Languages: data/books/risala/<lang>.json holds published translated editions, including checked IslamHouse editions,
   keyed by the Arabic book. A reader sees the edition in the app's
   language, and the Arabic book where there is none. Editions come straight from
   the publisher (no mirror). Nothing in a book is translated by the app.

   «تحميل» downloads the PDF (CORS) with progress, keeps it in Cache Storage
   "quran-offline-books-v1" (kept across app updates, listed in the download
   center) and hands the file to the device's downloads. A saved book opens from
   the device, with or without a connection.
   Sources: the copy on Cloudflare R2 (`mirror`) first, the publisher's own URL
   (`pdf`) when that fails. A saved book is always keyed by `pdf`, so books saved
   before the mirror stay saved. To stop using the mirror, remove `mirror`. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const T = (k, f, p) => {
    let s = f;
    if (window.I18n) {
      const v = I18n.t(k, p || {});
      if (v && v !== k) return v;
    }
    if (p)
      Object.keys(p).forEach((x) => {
        s = String(s)
          .split("{" + x + "}")
          .join(p[x]);
      });
    return s;
  };
  const esc = (s) =>
    String(s == null ? "" : s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const num = (n) => Math.round(n).toLocaleString("en-US");
  const mb = (n) => (n / 1048576).toFixed(1);
  const size = (n) => "\u2066" + mb(n) + " MB\u2069"; // kept left-to-right inside Arabic text (else «MB 1.7»)
  const norm = (s) =>
    String(s || "")
      .replace(/[ً-ْٰـ]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/[ىی]/g, "ي")
      .replace(/ک/g, "ك")
      .replace(/ة/g, "ه")
      .toLowerCase()
      .replace(/ı/g, "i")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .normalize("NFC");

  if (window.ThemeManager) ThemeManager.init();
  window.setTheme = (t) => window.ThemeManager && ThemeManager.set(t);
  window.addEventListener("themechange", (e) => {
    document
      .querySelectorAll(".theme-dock .dot")
      .forEach((d) =>
        d.classList.toggle("active", d.dataset.set === e.detail.theme),
      );
  });

  const CACHE = "quran-offline-books-v1";
  const hasCaches = typeof caches !== "undefined";
  const RTL = ["ar", "ckb", "ur", "fa"];
  const EDITION_LANGS = [
    "en",
    "tr",
    "ckb",
    "ur",
    "hi",
    "bn",
    "id",
    "fr",
    "es",
    "ml",
    "fa",
  ];
  const LANG_NAME = {
    ar: "العربية",
    en: "English",
    tr: "Türkçe",
    ckb: "کوردی",
    ur: "اردو",
    hi: "हिन्दी",
    bn: "বাংলা",
    id: "Indonesia",
    fr: "Français",
    es: "Español",
    ml: "മലയാളം",
    fa: "فارسی",
  };
  const VIEW_KEY = "zad-books-arabic";
  let L = null; // the library
  let lang = "ar"; // the app's language
  let arabicOnly = false; // the reader asked for the Arabic originals
  let editions = {}; // Arabic book id → its edition in `lang`
  let others = []; // saved editions of other languages
  let books = []; // what the page lists now
  let cat = "all",
    query = "";
  const saved = new Set(); // PDF URLs kept on the device
  const saving = {}; // url → { pct, ctrl }
  let mirrorUp = false; // the mirror answered: unsaved books open from it
  const STALL_MS = 15000; // a silent mirror is given up for the publisher
  let allRunning = false;

  // ---------- languages ----------
  const fetchJson = async (url) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  };
  const loadEditions = (code) =>
    EDITION_LANGS.includes(code)
      ? fetchJson(`../data/books/risala/${code}.json`)
          .then((d) => d.books)
          .catch(() => ({}))
      : Promise.resolve({});
  const edition = (b, e, code) => ({
    ...e,
    id: "risala-" + e.id,
    cat: b.cat,
    lang: code,
    original: b,
  });
  const attrs = (b) =>
    `lang="${b.lang || "ar"}" dir="${RTL.includes(b.lang || "ar") ? "rtl" : "ltr"}"`;
  // Show the publisher-hosted edition cover; if unavailable, keep the bundled Arabic cover.
  const externalEdition = (b) =>
    /^https:\/\/islamhouse\.com\/ar\/books\/\d+\/$/.test(b.source || "") &&
    /^https:\/\/d1\.islamhouse\.com\/data\/[^?#]+\.pdf$/i.test(b.pdf || "");
  const SOURCE_LABEL = {
    ar: "المصدر",
    en: "Source",
    tr: "Kaynak",
    ckb: "سەرچاوە",
    ur: "ماخذ",
    hi: "स्रोत",
    bn: "উৎস",
    id: "Sumber",
    fr: "Source",
    es: "Fuente",
    ml: "ഉറവിടം",
    fa: "منبع",
  };
  const sourceLink = (url, label) =>
    `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
  const coverOf = (b) => {
    if (!b.original) return `src="../${esc(b.cover)}"`;
    const fallback = `../${b.original.cover}`;
    if (
      externalEdition(b) &&
      /^images\/books\/islamhouse\/\d+\.webp$/.test(b.cover)
    )
      return `src="../${esc(b.cover)}" data-fallback="${esc(fallback)}"`;
    const remote =
      navigator.onLine !== false &&
      !navigator.connection?.saveData &&
      /^https:\/\/risala\.prh\.gov\.sa\/storage\/contents\/[^?#]+\.(?:png|jpe?g|webp)$/i.test(
        b.cover,
      );
    return `src="${esc(remote ? b.cover : fallback)}" data-fallback="${esc(fallback)}" referrerpolicy="no-referrer"`;
  };
  const catName = (c) => (c.names && c.names[lang]) || c.name;
  const inLang = () =>
    L.books.map((b) => (editions[b.id] ? edition(b, editions[b.id], lang) : b));
  function pickBooks() {
    books = arabicOnly ? L.books : inLang();
  }
  // every book the page can name: both lists and the saved ones of other languages
  const known = () => [
    ...new Map(
      [...inLang(), ...L.books, ...others].map((b) => [b.id, b]),
    ).values(),
  ];
  const savedBooks = () => known().filter((b) => saved.has(b.pdf));
  // a book saved in another language stays in «المحفوظة», to read or to delete
  async function loadOthers() {
    const mine = Object.values(editions).map((e) => e.pdf);
    const missing = () =>
      [...saved].some(
        (u) =>
          !L.books.some((b) => b.pdf === u) &&
          !mine.includes(u) &&
          !others.some((b) => b.pdf === u),
      );
    for (const code of EDITION_LANGS) {
      if (!missing()) return;
      if (code === lang) continue;
      const found = await loadEditions(code);
      others.push(
        ...L.books
          .filter((b) => found[b.id] && saved.has(found[b.id].pdf))
          .map((b) => edition(b, found[b.id], code)),
      );
    }
  }
  function paintLangs() {
    const has = Object.keys(editions).length > 0;
    $("bkLangs").hidden = !has;
    if (!has) return;
    $("bkLangs").innerHTML = [lang, "ar"]
      .map(
        (c) =>
          `<button type="button" data-books-lang="${c}" lang="${c}" aria-pressed="${(c === "ar") === arabicOnly}">${esc(LANG_NAME[c])}</button>`,
      )
      .join("");
  }

  async function loadSaved() {
    if (!hasCaches) return;
    try {
      (await (await caches.open(CACHE)).keys()).forEach((r) =>
        saved.add(r.url),
      );
    } catch {
      /* no Cache Storage */
    }
  }
  async function savedBlob(url) {
    try {
      const r = await (await caches.open(CACHE)).match(url);
      return r ? await r.blob() : null;
    } catch {
      return null;
    }
  }
  // the PDF as a file in the device's downloads, under the publisher's own file name
  // (the name risala.prh.gov.sa gives it; browsers may refuse an Arabic download name)
  function giveFile(blob, b) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download =
      decodeURIComponent(b.pdf.split("/").pop()).replace(/\.pdf$/i, "") +
      ".pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  // One source, with progress. The mirror's copy must be exactly the checked file
  // (size and SHA-256); the publisher may revise its own, so there only the PDF
  // signature is required.
  async function fetchPdf(b, url, signal, exact) {
    const ctrl = new AbortController();
    const stop = () => ctrl.abort();
    signal.addEventListener("abort", stop);
    if (signal.aborted) stop();
    let timer;
    const alive = () => {
      if (exact) {
        clearTimeout(timer);
        timer = setTimeout(stop, STALL_MS);
      }
    };
    try {
      alive();
      const res = await fetch(url, { mode: "cors", signal: ctrl.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const total = Number(res.headers.get("content-length")) || b.size;
      const chunks = [];
      let got = 0;
      if (res.body && res.body.getReader) {
        const rd = res.body.getReader();
        for (;;) {
          alive();
          const { done, value } = await rd.read();
          if (done) break;
          chunks.push(value);
          got += value.length;
          saving[b.pdf].pct = Math.min(99, Math.floor((got / total) * 100));
          paintProgress(b);
        }
      } else chunks.push(new Uint8Array(await res.arrayBuffer()));
      const blob = new Blob(chunks, { type: "application/pdf" });
      const head = new Uint8Array(await blob.slice(0, 5).arrayBuffer());
      if (String.fromCharCode(...head) !== "%PDF-")
        throw new Error("not a PDF");
      if (exact && blob.size !== b.size) throw new Error("unexpected size");
      if (exact && b.sha256 && window.crypto && crypto.subtle) {
        const hash = new Uint8Array(
          await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()),
        );
        if (
          Array.from(hash, (x) => x.toString(16).padStart(2, "0")).join("") !==
          b.sha256
        )
          throw new Error("unexpected content");
      }
      return blob;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", stop);
    }
  }
  // A tap must open its window at once, so the mirror is tried ahead of time.
  async function probeMirror() {
    const b = books.find((x) => x.mirror);
    if (!b) return;
    try {
      mirrorUp = (
        await fetch(b.mirror, {
          method: "HEAD",
          mode: "cors",
          cache: "no-store",
        })
      ).ok;
    } catch {
      mirrorUp = false;
    }
  }
  async function save(b, { file = true, quiet = false } = {}) {
    if (saving[b.pdf] || !hasCaches) return false;
    if (saved.has(b.pdf)) {
      if (file) {
        const bl = await savedBlob(b.pdf);
        if (bl) giveFile(bl, b);
      }
      return true;
    }
    const ctrl = new AbortController();
    saving[b.pdf] = { pct: 0, ctrl };
    paintBook(b);
    try {
      if (navigator.storage && navigator.storage.persist)
        navigator.storage.persist().catch(() => {});
      let blob = null;
      if (b.mirror) {
        try {
          blob = await fetchPdf(b, b.mirror, ctrl.signal, true);
        } catch (e) {
          if (ctrl.signal.aborted) throw e; // the reader stopped it: no fallback
          saving[b.pdf].pct = 0;
          paintBook(b);
        }
      }
      if (!blob) blob = await fetchPdf(b, b.pdf, ctrl.signal, false);
      await (
        await caches.open(CACHE)
      ).put(
        b.pdf,
        new Response(blob, {
          headers: {
            "Content-Type": "application/pdf",
            "Content-Length": String(blob.size),
          },
        }),
      );
      saved.add(b.pdf);
      delete saving[b.pdf];
      paintBook(b);
      paintStats();
      if (file) giveFile(blob, b);
      if (!quiet)
        toast(T("bk_saved", "حُفظ الكتاب على الجهاز، ويُقرأ الآن دون اتصال."));
      return true;
    } catch (e) {
      delete saving[b.pdf];
      paintBook(b);
      if (!(e && e.name === "AbortError") && !quiet)
        toast(
          navigator.onLine === false
            ? T("bk_offline", "لا يوجد اتصال بالإنترنت.")
            : T(
                "bk_save_error",
                "تعذّر تحميل الكتاب. تحقق من الاتصال والمساحة المتاحة.",
              ),
        );
      return false;
    }
  }
  async function remove(b) {
    try {
      await (await caches.open(CACHE)).delete(b.pdf);
    } catch {
      /* nothing to delete */
    }
    saved.delete(b.pdf);
    paintBook(b);
    paintStats();
  }
  async function read(b) {
    if (saved.has(b.pdf)) {
      const bl = await savedBlob(b.pdf);
      if (bl) {
        await openReader(b, bl);
        return;
      }
      saved.delete(b.pdf);
    }
    if (navigator.onLine === false) {
      toast(
        T(
          "bk_need_save",
          "هذا الكتاب غير محفوظ على الجهاز؛ حمّله عند الاتصال لتقرأه دون اتصال.",
        ),
      );
      return;
    }
    window.open(mirrorUp && b.mirror ? b.mirror : b.pdf, "_blank", "noopener");
  }

  const openReader = (b, blob) =>
    window.ZadReader.open({
      key: b.id,
      title: b.title,
      blob,
      onFile: () => giveFile(blob, b),
    });

  // ---------- render ----------
  const ICON = {
    read: '<svg viewBox="0 0 24 24"><path d="M3 5.5C5.5 4.5 8.5 4.6 11 6.4V20c-2.5-1.6-5.5-1.8-8-.6zM21 5.5c-2.5-1-5.5-.9-8 .9V20c2.5-1.6 5.5-1.8 8-.6z"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>',
    ok: '<svg viewBox="0 0 24 24"><path d="M5 12.5 10 17 19 7"/></svg>',
    del: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
    pages:
      '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/></svg>',
    size: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>',
    lang: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/></svg>',
  };
  function actsHtml(b) {
    const s = saving[b.pdf];
    const readBtn = `<button class="bk-btn" data-act="read">${ICON.read}<span>${esc(T("bk_read", "قراءة"))}</span></button>`;
    if (s)
      return (
        readBtn +
        `<button class="bk-btn busy" data-act="cancel" style="--pct:${s.pct}%" aria-label="${esc(T("bk_cancel", "إيقاف التحميل"))}"><span>${num(s.pct)}%</span><span>${esc(T("bk_cancel", "إيقاف التحميل"))}</span></button>`
      );
    if (saved.has(b.pdf))
      return `<button class="bk-btn primary" data-act="read">${ICON.read}<span>${esc(T("bk_read", "قراءة"))}</span></button>
      <button class="bk-btn done" data-act="file" aria-label="${esc(T("bk_to_device", "حفظ الملف في تنزيلات الجهاز"))}"  title="${esc(T("bk_to_device", "حفظ الملف في تنزيلات الجهاز"))}">${ICON.ok}<span>${esc(T("bk_on_device", "محفوظ"))}</span></button>
      <button class="bk-del" data-act="del" aria-label="${esc(T("bk_delete", "حذف من الجهاز"))}" title="${esc(T("bk_delete", "حذف من الجهاز"))}">${ICON.del}</button>`;
    return (
      readBtn +
      `<button class="bk-btn primary" data-act="save" aria-label="${esc(T("bk_download", "تحميل") + " " + b.title)}" >${ICON.down}<span>${esc(T("bk_download", "تحميل"))} · ${size(b.size)}</span></button>`
    );
  }
  function bookHtml(b) {
    const isSaved = saved.has(b.pdf);
    return `<article class="bk${isSaved ? " is-saved" : ""}" data-id="${esc(b.id)}">
      <div class="bk-cover"><img ${coverOf(b)} alt="" loading="lazy" decoding="async" width="240" height="340">${isSaved ? `<span class="ok" title="${esc(T("bk_on_device", "محفوظ"))}">${ICON.ok}</span>` : ""}</div>
      <div class="bk-body">
        <h3 id="bookTitle" ${attrs(b)}>${esc(b.title)}</h3>
        ${b.original ? `<div class="bk-original" lang="ar" dir="rtl">${esc(b.original.title)}</div>` : ""}
        <div class="bk-author" ${attrs(b)}>${esc(b.author)}</div>
        <div class="bk-meta">
          <span>${ICON.pages}${esc(T("bk_pages", "{n} صفحة", { n: num(b.pages) }))}</span>
          <span>${ICON.size}${size(b.size)}</span>
          ${b.original ? `<span>${ICON.lang}${esc(LANG_NAME[b.lang])}</span>` : b.translations ? `<span>${ICON.lang}${esc(T("bk_translations", "مترجم إلى {n} لغة", { n: num(b.translations) }))}</span>` : ""}
        </div>
        ${b.desc ? `<p class="bk-desc" ${attrs(b)}>${esc(b.desc)}</p>` : ""}
        ${externalEdition(b) ? `<p class="bk-meta">${esc(SOURCE_LABEL[lang] || SOURCE_LABEL.ar)}: ${sourceLink(b.source, "IslamHouse")}</p>` : ""}
      </div>
      <div class="bk-acts">${actsHtml(b)}</div>
    </article>`;
  }
  const visible = () => {
    const q = norm(query.trim());
    return (
      cat === "saved"
        ? savedBooks()
        : books.filter((b) => cat === "all" || b.cat === cat)
    ).filter(
      (b) =>
        !q ||
        norm(
          [b.title, b.author, b.desc, b.original && b.original.title].join(" "),
        ).includes(q),
    );
  };
  // a book in another language than the list's says so on its cover
  const flag = (b) =>
    (b.lang || "ar") !== (arabicOnly ? "ar" : lang)
      ? `<span class="bk-lang" lang="${b.lang || "ar"}">${esc(LANG_NAME[b.lang || "ar"])}</span>`
      : "";
  function tile(b) {
    return `<article class="tile" id="${esc(b.id)}" data-id="${esc(b.id)}">
      <button class="inspect" data-act="info"><span class="bk-cover"><img ${coverOf(b)} alt="" loading="lazy">${flag(b)}</span><span class="title" ${attrs(b)}>${esc(b.title)}</span></button>
      <div class="bk-acts">${actsHtml(b)}</div></article>`;
  }
  function shelf(name, books) {
    const arrow = (d) =>
      `<button data-step="${d}" aria-label="${esc(d === 1 ? T("hb_next", "التالي") : T("hb_prev", "السابق"))}"><svg class="i" viewBox="0 0 24 24"><path d="${d === 1 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}"/></svg></button>`;
    return `<div class="shelf"><h2 class="bk-cat">${esc(name)}<small>${books.length}</small></h2>${arrow(-1)}${arrow(1)}</div><div class="bk-list">${books.map(tile).join("")}</div>`;
  }
  const shelfResize = new ResizeObserver((entries) => {
    for (const { target } of entries) target.onscroll();
  });
  function render() {
    shelfResize.disconnect();
    const list = visible();
    $("bkBody").innerHTML = !list.length
      ? `<div class="bk-empty">${esc(T("bk_none", "لا توجد كتب مطابقة."))}</div>`
      : cat === "all" && !query.trim()
        ? L.cats
            .filter((c) => list.some((b) => b.cat === c.id))
            .map((c) =>
              shelf(
                catName(c),
                list.filter((b) => b.cat === c.id),
              ),
            )
            .join("")
        : shelf(
            query.trim()
              ? query.trim()
              : cat === "saved"
                ? T("bk_saved_chip", "المحفوظة")
                : catName(L.cats.find((c) => c.id === cat)),
            list,
          );
    document.querySelectorAll(".bk-list").forEach((row) => {
      const [prev, next] =
        row.previousElementSibling.querySelectorAll("button");
      const update = () => {
        prev.disabled = Math.abs(row.scrollLeft) < 2;
        next.disabled =
          Math.abs(row.scrollLeft) + row.clientWidth >= row.scrollWidth - 2;
        prev.hidden = next.hidden = row.scrollWidth <= row.clientWidth;
      };
      row.onscroll = update;
      for (const btn of [prev, next])
        btn.onclick = () =>
          row.scrollBy({
            left:
              (getComputedStyle(row).direction === "rtl" ? -1 : 1) *
              btn.dataset.step *
              (row.firstElementChild.offsetWidth + 16),
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
          });
      shelfResize.observe(row);
      update();
    });
  }
  function paintChips() {
    const n = (id) =>
      id === "all"
        ? books.length
        : id === "saved"
          ? savedBooks().length
          : books.filter((b) => b.cat === id).length;
    const cs = [
      { id: "all", name: T("bk_all", "الكل") },
      ...L.cats.map((c) => ({ id: c.id, name: catName(c) })),
      { id: "saved", name: T("bk_saved_chip", "المحفوظة") },
    ];
    $("bkChips").innerHTML = cs
      .map(
        (c) =>
          `<button class="chip${c.id === cat ? " active" : ""}" role="tab" aria-selected="${c.id === cat}" data-cat="${esc(c.id)}">${esc(c.name)}<span class="n">${num(n(c.id))}</span></button>`,
      )
      .join("");
  }
  function paintStats() {
    const left = books.filter((b) => !saved.has(b.pdf));
    $("bkAll").hidden = !left.length && !allRunning;
    const lang = document.documentElement.lang.split("-")[0];
    const label = {
      ar: "تحميل الكل",
      en: "Save all",
      tr: "Tümünü kaydet",
      ur: "سب محفوظ کریں",
      ckb: "هەمووی پاشەکەوت بکە",
      hi: "सब सेव करें",
      bn: "সব সেভ করুন",
      id: "Simpan semua",
      fr: "Tout enregistrer",
      es: "Guardar todo",
      ml: "എല്ലാം സേവ് ചെയ്യുക",
      fa: "ذخیرهٔ همه",
    };
    $("bkAllLabel").textContent = allRunning
      ? T("bk_all_stop", "إيقاف حفظ الكل")
      : label[lang] || label.ar;
    if (!allRunning) {
      const remaining = document.createElement("small");
      remaining.dir = "ltr";
      remaining.textContent = size(left.reduce((a, b) => a + b.size, 0));
      $("bkAllLabel").append(remaining);
    }
    paintChips();
  }
  function paintBook(b) {
    const el = $(b.id);
    const detail = $("detail").firstElementChild;
    if (detail?.dataset.id === b.id)
      detail.querySelector(".bk-acts").innerHTML = actsHtml(b);
    if (cat === "saved" && !!el !== saved.has(b.pdf)) {
      render();
      return;
    }
    if (el) el.querySelector(".bk-acts").innerHTML = actsHtml(b);
  }
  function paintProgress(b) {
    for (const card of [$(b.id), $("detail").firstElementChild]) {
      if (card?.dataset.id !== b.id) continue;
      const btn = card.querySelector(".bk-btn.busy");
      if (!btn) continue;
      btn.style.setProperty("--pct", saving[b.pdf].pct + "%");
      btn.firstElementChild.textContent = num(saving[b.pdf].pct) + "%";
    }
  }
  async function saveAll() {
    if (allRunning) {
      allRunning = false;
      Object.values(saving).forEach((s) => s.ctrl.abort());
      paintStats();
      return;
    }
    allRunning = true;
    paintStats();
    let ok = 0,
      failed = 0;
    for (const b of [...books]) {
      if (!allRunning) break;
      if (saved.has(b.pdf)) continue;
      if (await save(b, { file: false, quiet: true })) ok++;
      else if (allRunning) failed++;
    }
    const stopped = !allRunning;
    allRunning = false;
    paintStats();
    if (!stopped)
      toast(
        failed
          ? T("bk_all_partial", "حُفظ {n}، وتعذّر {f}. أعد المحاولة لاحقًا.", {
              n: num(ok),
              f: num(failed),
            })
          : T("bk_all_done", "حُفظت الكتب كلها على الجهاز."),
      );
  }

  // ---------- events ----------
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    const card = btn.closest("[data-id]");
    const b = card && known().find((x) => x.id === card.dataset.id);
    if (!b) return;
    switch (btn.dataset.act) {
      case "info":
        $("detail").innerHTML = bookHtml(b);
        $("info").showModal();
        $("info").scrollTop = 0;
        break;
      case "read":
        read(b);
        break;
      case "save":
        save(b);
        break;
      case "file":
        save(b);
        break; // already saved: hand the file to the device again
      case "cancel":
        if (saving[b.pdf]) saving[b.pdf].ctrl.abort();
        break;
      case "del":
        $("info").close();
        AppDialog.confirm(
          T("bk_delete_confirm", "حذف «{t}» من الجهاز؟", { t: b.title }),
          { icon: "delete", danger: true },
        ).then((ok) => {
          if (ok) remove(b);
        });
        break;
    }
  });
  document.addEventListener(
    "error",
    (e) => {
      const img = e.target;
      if (img.dataset && img.dataset.fallback) {
        img.src = img.dataset.fallback;
        delete img.dataset.fallback;
      }
    },
    true,
  );
  $("bkChips").addEventListener("click", (e) => {
    const c = e.target.closest("[data-cat]");
    if (!c) return;
    cat = c.dataset.cat;
    paintChips();
    render();
  });
  $("bkLangs").addEventListener("click", (e) => {
    const c = e.target.closest("[data-books-lang]");
    if (!c || allRunning) return;
    arabicOnly = c.dataset.booksLang === "ar";
    try {
      localStorage.setItem(VIEW_KEY, arabicOnly ? "1" : "0");
    } catch {
      /* storage blocked */
    }
    pickBooks();
    paintLangs();
    paintStats();
    render();
  });
  $("bkSearch").addEventListener("input", () => {
    query = $("bkSearch").value;
    render();
  });
  $("bkAll").onclick = saveAll;

  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 3000);
  }

  async function start() {
    try {
      lang = document.documentElement.lang.split("-")[0] || "ar";
      const [lib, own] = await Promise.all([
        fetchJson("../data/books/risala.json"),
        loadEditions(lang),
        loadSaved(),
      ]);
      L = lib;
      editions = own;
      try {
        arabicOnly =
          localStorage.getItem(VIEW_KEY) === "1" && Object.keys(own).length > 0;
      } catch {
        /* storage blocked */
      }
      pickBooks();
      await loadOthers();
    } catch {
      $("bkBody").innerHTML =
        `<div class="bk-empty">${esc(T("bk_load_error", "تعذّر تحميل قائمة الكتب. تحقق من الاتصال وحاول مرة أخرى."))}</div>`;
      return;
    }
    if (lang === "ar")
      $("tagline").textContent =
        L.books.length.toLocaleString("ar-EG") +
        " كتيّبًا للقراءة والحفظ دون اتصال";
    else {
      $("tagline").lang = lang;
      $("tagline").textContent = T(
        "bk_sub",
        "اقرأ الكتب أو احفظها للقراءة دون اتصال",
      );
    }
    paintLangs();
    $("bkSrc").innerHTML =
      `${esc(SOURCE_LABEL[lang] || SOURCE_LABEL.ar)}: ${sourceLink(L.source, "رسالة الحرمين")} · ${sourceLink("https://islamhouse.com/", "IslamHouse")}`;
    paintStats();
    render();
    probeMirror();
  }
  const go = () => start();
  if (window.I18n) I18n.init().then(go, go);
  else go();
  window.addEventListener("langchange", () => location.reload());
  window.BooksPage = {
    get state() {
      return { cat, saved: [...saved], books: books.length };
    },
    save: (i) => save(books[i], { file: false }),
    remove: (i) => remove(books[i]),
  };
})();
