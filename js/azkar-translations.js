/* =========================================================================
   azkar-translations.js: the meaning of each dhikr in the reader's language

   assets/azkar.json, salah.json and sleeping-zikr.json carry the Arabic and an
   English meaning. assets/azkar-tr/<lang>.json holds the same entries in one
   other language, keyed "<list>:<id>", each from a published translation
   (docs/translation.md, ATTRIBUTION.md). An entry without one shows a note, and its
   English when the reader asks for it.

   The page keeps reading `english` and `source` from its entries; attach() puts
   the reader's language in those two fields and remembers the originals. `english` is
   empty for an entry without a translation.

     AzkarTranslations.attach(list, 'morning', redraw)   // after the data loads
     AzkarTranslations.mark(entry)                       // language and direction of #englishText
     AzkarTranslations.missing(entry)                    // null, or { note, english }
   ========================================================================= */
(function () {
  "use strict";

  const SCRIPT_SRC =
    (document.currentScript && document.currentScript.src) ||
    (document.querySelector('script[src*="azkar-translations.js"]') || {})
      .src ||
    location.href;
  const DIR = new URL("../assets/azkar-tr/", SCRIPT_SRC).href;
  const ENGLISH = { lang: "en", dir: "ltr", name: "English" };

  const files = {}; // language -> promise of its file, or null when there is none
  const originals = new WeakMap(); // entry -> { english, source }
  const shown = new WeakMap(); // entry -> the language its meaning is in
  const notes = new WeakMap(); // entry -> why it has no meaning, as a dictionary key
  let current = null; // { list, collection, redraw }

  function load(lang) {
    if (!/^[a-z]{2,3}$/.test(lang || "") || lang === "ar")
      return Promise.resolve(null);
    if (!files[lang]) {
      files[lang] = fetch(DIR + lang + ".json")
        .then((res) => {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .catch((err) => {
          console.warn("Adhkar translation not loaded (" + lang + "):", err);
          delete files[lang]; // offline: try again next time
          return null;
        });
    }
    return files[lang];
  }

  function fill(list, collection, file, lang) {
    const english = lang === "ar" || lang === "en";
    for (const entry of list) {
      if (!originals.has(entry))
        originals.set(entry, { english: entry.english, source: entry.source });
      const original = originals.get(entry);
      const found =
        file && file.entries && file.entries[collection + ":" + entry.id];
      entry.english = found
        ? found.text + (found.near ? "\n" + file.near : "")
        : english
          ? original.english
          : "";
      notes.set(entry, found || english ? "" : file ? "tr_none" : "tr_failed");
      entry.source =
        (file && file.narrated[original.source]) || original.source;
      shown.set(
        entry,
        found
          ? {
              lang: file.lang,
              dir: file.dir,
              name: file.name,
              credit: file.sources[found.from] || "",
            }
          : ENGLISH,
      );
    }
  }

  async function refresh() {
    const job = current;
    if (!job) return;
    const lang = window.I18n ? I18n.getLang() : "ar";
    const file = await load(lang);
    // The list or the language can change while the file is on its way.
    if (job !== current || (window.I18n && I18n.getLang() !== lang)) return;
    fill(job.list, job.collection, file, lang);
    job.redraw();
  }

  function attach(list, collection, redraw) {
    current = { list, collection, redraw };
    return refresh();
  }

  function mark(entry) {
    const { lang, dir, name, credit } = shown.get(entry) || ENGLISH;
    const text = document.getElementById("englishText");
    if (text) {
      text.lang = lang;
      text.dir = dir;
    }
    const label = document.getElementById("translationLanguage");
    if (label) {
      label.lang = lang;
      label.dir = dir;
      label.textContent = name;
    }
    const source = document.getElementById("translationSource");
    if (source) {
      source.textContent = credit || "";
      source.hidden = !credit;
    }
  }

  function missing(entry) {
    const note = notes.get(entry);
    return note ? { note, english: originals.get(entry).english } : null;
  }

  window.addEventListener("langchange", refresh);
  window.AzkarTranslations = { attach, mark, missing };
})();
