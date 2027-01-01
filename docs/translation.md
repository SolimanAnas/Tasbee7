# Translation Guide — زاد المسلم (Zad Al-Muslim)

How the app speaks its languages, what is and isn't translated, and everything a new language needs.

## Languages

| Code  | Language               | Direction | Quran translation                                                         |
| ----- | ---------------------- | --------- | ------------------------------------------------------------------------- |
| `ar`  | العربية (default)      | RTL       | `ar.muyassar`, al-Tafsir al-Muyassar                                      |
| `en`  | English                | LTR       | `en.sahih`, Saheeh International                                          |
| `tr`  | Türkçe                 | LTR       | `tr.diyanet`, Diyanet İşleri                                              |
| `ckb` | کوردی (Kurdish Sorani) | RTL       | `ku.asan`, Burhan Muhammad-Amin                                           |
| `ur`  | اردو                   | RTL       | `ur.junagarhi`, Muhammad Junagarhi                                        |
| `hi`  | हिन्दी                  | LTR       | `hi.farooq`, Muhammad Farooq Khan and Muhammad Ahmed                      |
| `bn`  | বাংলা                  | LTR       | `bn.hoque`, Zohurul Hoque                                                 |
| `id`  | Indonesia              | LTR       | `id.indonesian`, Indonesian Ministry of Religious Affairs                 |
| `fr`  | Français               | LTR       | `fr.hamidullah`, Muhammad Hamidullah                                      |
| `es`  | Español                | LTR       | `es.garcia`, Muhammad Isa García                                          |
| `ml`  | മലയാളം                 | LTR       | `ml.abdulhameed`, Cheriyamundam Abdul Hameed and Kunhi Mohammed Parappoor |
| `fa`  | فارسی                  | RTL       | `fa.rowwad`, Rowwad Translation Center (QuranEnc.com)                     |

Every dictionary holds the same 2,282 keys. `node scripts/check-i18n.cjs` prints the current number and
fails when a language misses a key, loses a `{placeholder}` or a tag, is empty, or has letters of another
script. CI runs it.

Bengali uses `bn.hoque` and not Tanzil's `bn.bengali` (Muhiuddin Khan) because 44 verses of that file have
broken characters in the published text (3:125, 5:9 and 51:34, for example).

Malayalam uses `ml.abdulhameed` and not `ml.karakunnu` for the same reason: 34 verses of the latter have
broken vowel signs.

Persian uses `fa.rowwad` from QuranEnc.com, the only translation here that is not from Tanzil. In the verse of
ablution (5:6) it has the feet washed, as in the hadith collections of the app; twelve of Tanzil's thirteen
Persian translations have them wiped, and the other one, `fa.khorramdel`, carries long word notes inside the
verses. QuranEnc asks that its text stays unchanged, that the source and the version are shown, and that the
app follows new versions: `node scripts/build-translations.cjs fa.rowwad` downloads the current one, and the
version in `ATTRIBUTION.md` has to follow.

### Persian

- Letters: ی and ک, never the Arabic ي and ك, and a half-space (U+200C) where the spelling has one (می‌شود,
  آیه‌ها). `scripts/check-i18n.cjs` fails on the Arabic letters.
- Font: Tajawal has no پ چ ژ گ ی. While the app is in Persian, `js/i18n.js` adds `css/fonts-fa.css`, which
  gives the Arabic letters of 'Tajawal' to Vazirmatn. The other languages never load it.
- Digits are Western, as in the rest of the app. Dates are in the Iranian calendar, which is the browser's
  own for `fa`; the monthly chart in `js/achievements.js` counts Gregorian months and says so to the formatter.
- Surah and station names have their Persian forms in `js/i18n/names.js`; reciters' names stay in Arabic script.

## What is translated

| Translated                                                                                    | Stays as it is                                                                                                                                           |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The interface: labels, buttons, headings, toasts, dialogs, settings, guides                   | The Quran text, in Arabic in every language                                                                                                              |
| Surah names, Islamic months, and the radio stations that are not one reciter's                | The adhkar, duas, hadith and mutun, in Arabic; the adhkar of the azkar page, Hisn al-Muslim and the two Forties have a published translation (see below) |
| The meaning of the Quran, only ever from a published translation (`data/translations/*.json`) | Reciters' names, in Latin letters outside the languages written in Arabic script                                                                         |
|                                                                                               | Notification texts and the page-image mushaf's own controls (`pages/quran.html`), Arabic for every language today                                        |

Never translate a verse or a hadith yourself, in any file. A label that alludes to one is written in the
app's own voice, without quotation marks.

### The meaning of the adhkar and ruqyah

`pages/azkar.html` shows the meaning of each dhikr in the reader's language. The Arabic and the English are
in `assets/azkar.json`, `assets/salah.json` and `assets/sleeping-zikr.json`; every other language has
`assets/azkar-tr/<code>.json`, which `js/azkar-translations.js` loads for the language in use.

| Field      | Holds                                                                                                 |
| ---------- | ----------------------------------------------------------------------------------------------------- |
| `entries`  | `"<list>:<id>"` → `text`, `from` (a key of `sources`) and `near` when it renders a very close wording |
| `sources`  | the published translation behind each key                                                             |
| `near`     | the note shown after a text marked `near`                                                             |
| `narrated` | the Arabic narrator lines («رواه مسلم»), as a source line in that language                            |

Each text is a published translation (`ATTRIBUTION.md`), and the Quran passages are the ones in
`data/translations/`. An entry that is left out shows a note in the reader's language (`tr_none`) and a
button for the English, which is right when no published translation of that wording was found or its
redistribution terms could not be verified. Arabic and English readers get the English as before. The
translation dialog displays the source and version of a translation when available. The virtues (`fadl`) are Arabic in every language. For a new
language, add its file; `node scripts/check-azkar-translations.cjs` checks it and lists what has none.

### Hisn al-Muslim, the Forty Nawawi and the Forty Qudsi

`pages/hisn.html`, `pages/nawawi.html` and `pages/qudsi.html` share one reader, `js/hadith-book.js`. The
Arabic and the English are in `assets/hisn-matn.json` and `assets/hadith/*40-matn.json`; every other language
has `assets/book-tr/<book>/<code>.json`, which the reader loads for the language in use only.

| Field     | Holds                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------- |
| `entries` | number of the text → `text`, `from` (keys of `sources`) and `near` when it renders a close wording |
| `sources` | the published work behind each key, shown under the translations of the page                       |
| `near`    | the note shown after a text marked `near`                                                          |

- In Hisn al-Muslim the number is that of the supplication (1 to 267), not of the chapter.
- The same rules hold as for the adhkar: published translations only, compared with the Arabic phrase by
  phrase, and a note with the English on request where none was found. Some Qudsi hadith have none in any
  language.
- The transliteration in Hisn al-Muslim belongs to the English edition. Other languages show it only where
  it has no English words in it, and never above a translation written in Arabic script.
- Offline: these files are in `OPTIONAL_ASSETS` in `sw.js`, so a reader stores one language and not ten. The
  home page stores the reader's Hisn al-Muslim file, because that book opens offline before it was visited.
- For a new language, add its three files and its code in `scripts/check-book-translations.cjs`, which checks
  the sources and the Quran passages and prints how many texts each language has.

Pages without the i18n engine, Arabic only: `quran.html`, `hadith-viewer.html`, `tasmee-review.html`,
`sleeping.html`, `salah.html`, `transfer.html` (which has its own text for every language, see below) and
the retired `quran_v2.html` and `video.html`.

## How it works

`js/i18n.js` reads the language from `localStorage.zad_lang`, imports `js/i18n/<code>.js`, sets `lang` and
`dir` on `<html>` and fills the elements marked in the page. A missing key falls back to Arabic.

| Attribute               | Fills                |
| ----------------------- | -------------------- |
| `data-i18n`             | text                 |
| `data-i18n-html`        | HTML                 |
| `data-i18n-placeholder` | an input placeholder |
| `data-i18n-title`       | `title`              |
| `data-i18n-aria`        | `aria-label`         |

In scripts:

```javascript
t("loaded_count", { n: 42 }); // {n} in the text is replaced
I18n.name("surahs", 36, "يس"); // a name from js/i18n/names.js, or the fallback
I18n.isRTL();
window.addEventListener("langchange", redraw); // text a script wrote itself
```

To add a key, add it to every dictionary. To translate a page, load `../js/i18n.js`, mark its elements and
set `<meta name="i18n-title" content="page_title">`.

## Adding a language

The dictionary is most of the work, but not all of it: these places hold text, names or a list of languages
of their own.

1. **Dictionary** — `js/i18n/<code>.js`, every key of `en.js`. Translate from the Arabic and the English
   together. Keep `{placeholders}`, tags, `<img>` icons and the `locale_*` values' form. Digits are Western
   (`-u-nu-latn` where the locale would use others).
2. **Engine** — `LANGS` and the `--ls-rim` colour in `js/i18n.js`; `RTL_LANGS` if it is right-to-left, with
   the inline copies of that list (`grep -rnE "'ckb', ?'ur'" js pages index.html`; in `js/hadith-book.js`
   and `index.html` the same list also picks Arabic digits and the Arabic clock, which Persian does not use).
3. **Badges** — `icons/language/<code>-badge.webp` (160×160) and `<code>-pill.webp` (360×144).
4. **Names** — surahs and stations in `js/i18n/names.js`; Islamic months in `index.html`
   (`ISLAMIC_MONTHS`).
5. **Scripts that speak before the dictionary loads** — `js/app-dialog.js`, `js/net-status.js`,
   `js/data-transfer-text.js`, `js/pdf-reader.js`, `js/quran/init.js`, `js/reader-saved-ayahs.js`.
6. **Language labels and date locales** — `index.html` (`PRAYER_WIDGET_STALE`, the prayer-time and date
   locales, `inLanguage`), `pages/takrar.html`, `pages/audio.html`, `pages/audio-new.html`,
   `js/video-maker.js`, `js/khatma.js`, `js/achievements.js`, `js/dhikr-stats.js`, `js/thabat.js`.
7. **Quran translation** — an entry in `scripts/build-translations.cjs`, its file in `data/translations/`,
   and the lists in `pages/quran-text.html`, `js/video-maker.js`, `pages/video-maker.html` and `index.html`
   (`DL_TRANSLATIONS`). Check the licence and credit it in `ATTRIBUTION.md`. Look for broken characters,
   not only for 6,236 verses.
8. **Font** — if Tajawal and Amiri lack the script, add a subset to those same families with `unicode-range`
   in `css/fonts.css`, as Hindi, Bengali and Malayalam do. Pages with faces of their own need it too:
   `pages/audio-new.html` and, for the canvas, `pages/video-maker.html`.
9. **Offline** — the dictionary, badges and fonts in `STATIC_ASSETS` in `sw.js`, with a new `CACHE_NAME`
   and the same number in `js/app-version.js`.
10. **Checks** — `LOCALES` in `scripts/check-i18n.cjs`, `LANGS` in `tests/i18n.spec.js`, and the language
    lists in `tests/settings-refresh.spec.js` (which also counts them), `tests/radio-player.spec.js`, `tests/qibla-location.spec.js`, `tests/azkar-dialogs.spec.js`
    and `tests/pwa-seo.spec.js`.
11. **Books** — `data/books/risala/<code>.json`, the publisher's own editions of the Haramain library (never
    our translation), their covers as the publisher's own image addresses, the category names in
    `data/books/risala.json`, and `EDITION_LANGS` and `LANG_NAME` in `js/books.js`.

The Android app bundles these files, so its users get a new language with the next release
(`docs/android-release.md`).

## Testing

```bash
node scripts/check-i18n.cjs
node scripts/check-azkar-translations.cjs
node scripts/check-book-translations.cjs
node scripts/build-translations.cjs --check
node scripts/verify-precache.cjs
npx playwright test tests/i18n.spec.js tests/settings-refresh.spec.js
```

Then look at it on a phone-sized screen, in light and dark: long words in tabs and buttons (French and
Spanish run about a third longer than English), the prayer card, the settings sheet, an image card and a
video with the translation turned on.

## Layout

- Use logical properties (`margin-inline-start`, `inset-inline-end`) instead of left and right.
- Arabic text inside a left-to-right page needs its own `dir="rtl" lang="ar"`.
