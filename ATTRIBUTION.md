# Attribution

## Quran Speech Recognition (Tarteel)

### Models

Tasmee and verse recognition try the models in `js/tasmee-models.js` in order: the
Quran-tuned model first, the NVIDIA model as the fallback.

#### FastConformer Quran (preferred)

- **Model**: FastConformer Quran, CTC (int8 ONNX made by `scripts/export-tasmee-model.py`)
- **Source**: [Muno459/fastconformer-quran](https://huggingface.co/Muno459/fastconformer-quran), fine-tuned from the NVIDIA model below
- **Size**: about 120 MB (int8)
- **License**: NPL-1.1 (no-profit). It may be used only while the app has no ads, paid
  tiers, subscriptions, in-app purchases or other monetisation; the author does not grant
  commercial licences. Before adding anything paid to the app, remove `"quran-fc"` from
  `ORDER` in `js/tasmee-models.js` so the app falls back to the CC-BY-4.0 model.
- **Base model credit**: NVIDIA `stt_ar_fastconformer_hybrid_large_pcd_v1.0`, CC-BY-4.0

#### NVIDIA FastConformer Arabic (fallback)

- **Model**: NVIDIA FastConformer Arabic CTC (quantized ONNX, uint8)
- **Base**: `nvidia/stt_ar_fastconformer_hybrid_large_pcd_v1.0`
- **Size**: ~131 MB (quantized)
- **License**: CC-BY-4.0 ([NVIDIA model card](https://huggingface.co/nvidia/stt_ar_fastconformer_hybrid_large_pcd_v1.0))
- **Source**: [yazinsai/offline-tarteel](https://github.com/yazinsai/offline-tarteel) (v0.1.0 release)
- **Original Author**: Yazin Insai ([@yazinsai](https://github.com/yazinsai))

### Data Files

- `data/vocab.json` — CTC vocabulary of the NVIDIA model (token ID to character mapping);
  the Quran model downloads its own (`fastconformer_quran_vocab.json`)
- `data/quran.json` — 6,236 Quran verses (uthmani text + cleaned text)

### Quran text (`data/quran.json`)

- **Text:** Uthmani script, Hafs 'an 'Asim, 6,236 ayahs. `text_uthmani` is identical,
  character for character, to the `quran-uthmani` edition served by
  [alquran.cloud](https://alquran.cloud) (the [Tanzil](https://tanzil.net) Uthmani text),
  compared ayah by ayah in November 2026.
- **Convention:** the basmala is prefixed to ayah 1 of every surah except Al-Fatihah
  (where it is ayah 1) and At-Tawbah (which has none). `text_clean` is derived from
  `text_uthmani` for search and recitation matching only and is never shown as the Quran.
- **Integrity:** the file's SHA-256 is recorded in `data/quran.sha256` and checked in CI
  (`scripts/verify-quran.cjs`) together with the ayah count, the per-surah counts and the
  order. The text is never edited by hand; it changes only by regenerating it from the
  source and re-running the comparison.

### License Compliance (CC-BY-4.0)

Per the Creative Commons Attribution 4.0 license, you must:

1. **Credit** — Give appropriate credit to the original author
2. **Link** — Provide a link to the license
3. **Indicate changes** — State if changes were made

### How to Credit

When distributing this software, include the following:

```
Quran speech recognition powered by NVIDIA FastConformer Arabic CTC model,
originally developed by Yazin Insai (https://github.com/yazinsai/offline-tarteel).
Licensed under CC-BY-4.0 (https://creativecommons.org/licenses/by/4.0/).

Quran recitation recognition powered by FastConformer Quran (Muno459/fastconformer-quran),
fine-tuned from NVIDIA FastConformer Arabic. Used under NPL-1.1 (no-profit use).
```

## «خاطرة» (video maker): word timings, audio and faces

- Word timings and the surah recordings for the word-by-word tab come from the
  [Quran.com](https://quran.com) API (`api.qurancdn.com`, audio from `download.quranicaudio.com`),
  fetched in the browser when the tab is used; only the seconds of the chosen ayat are downloaded.
  The recitations remain the work of their reciters.
- `fonts/Amiri-Bold.ttf` ([Amiri](https://github.com/aliftype/amiri), © The Amiri Project Authors),
  `fonts/ScheherazadeNew-Bold.ttf` ([Scheherazade New](https://software.sil.org/scheherazade/), © SIL
  International) and `fonts/NotoNaskhArabic-Variable.ttf` ([Noto Naskh Arabic](https://github.com/notofonts/arabic),
  © The Noto Project Authors), `fonts/ArefRuqaa-Bold.ttf` ([Aref Ruqaa](https://github.com/alif-type/aref-ruqaa)),
  `fonts/Changa-Variable.ttf` ([Changa](https://github.com/googlefonts/changa-vf)),
  `fonts/Cairo-Variable.ttf` ([Cairo](https://github.com/Gue3bara/Cairo)), `fonts/Jomhuria-Regular.ttf`
  (Jomhuria, © KB-Studio, Lasse Fister, Sorkin Type, Khaled Hosny) and `fonts/Gulzar-Regular.ttf`
  ([Gulzar](https://github.com/simoncozens/Gulzar)), from the Google Fonts repository; all under the SIL Open Font
  License 1.1 (`fonts/extra/OFL-amiri.txt`, `OFL-scheherazadenew.txt`, `OFL-noto-naskh-arabic.txt`,
  `OFL-arefruqaa.txt`, `OFL-changa.txt`, `OFL-cairo.txt`, `OFL-jomhuria.txt`, `OFL-gulzar.txt`).
- Fonts a user adds from their device in that tab are kept on the device only (IndexedDB); none are
  bundled whose licence does not allow it.

## Video maker character stickers

- `images/stickers/s01.webp` … `s39.webp` — the character stickers (js/video-stickers.js): illustrations
  supplied for the project, cut from the supplied sheets (13 sheets of 3), cleaned of the stray
  semi-transparent specks around the outlines and saved as WebP at up to 640 px.

## Reciter photos

- `images/reciters/*.webp` — reciter photos used as album art in the Quran audio player,
  taken from [way2quran.com](https://way2quran.com) (الطريق إلى القرآن), cropped square and
  resized to at most 320 px. The pictures remain the property of their owners.

## Quran fonts and text

- `data/quran-qpc.json` — the King Fahd Complex "QPC Hafs" encoding of the Quran text, as served
  by the Quran.com API, verified letter for letter against `data/quran.json`
  (`scripts/build-quran-qpc.cjs`). Drawn with the KFGQPC Hafs font in the video maker, takrar and
  the offline text mushaf.
- `data/translations/*.json` — Quran translations from the [Tanzil Project](https://tanzil.net/trans/),
  stored as published (`scripts/build-translations.cjs`): Saheeh International (`en.sahih`),
  Diyanet İşleri (`tr.diyanet`), Muhammad Junagarhi (`ur.junagarhi`), Burhan Muhammad-Amin
  (`ku.asan`; its published text has no translation for 108:3, shown as such) and al-Tafsir
  al-Muyassar (`ar.muyassar`), Muhammad Farooq Khan and Muhammad Ahmed (Hindi, `hi.farooq`), Zohurul
  Hoque (Bengali, `bn.hoque`), the Indonesian Ministry of Religious Affairs (`id.indonesian`), Muhammad
  Hamidullah (French, `fr.hamidullah`), Muhammad Isa García (Spanish, `es.garcia`) and Cheriyamundam Abdul
  Hameed and Kunhi Mohammed Parappoor (Malayalam, `ml.abdulhameed`). Tanzil's terms: non-commercial use only (this app is free, with no
  ads or payments); apps using more than three of them link back to https://tanzil.net/trans/ —
  the text mushaf's settings do.
- `data/translations/fa.rowwad.json` — the Persian Quran translation by the Rowwad Translation Center, in
  cooperation with the Rabwah Dawah Association, the Islamic Content Service Association in Languages and
  IslamHouse.com, published by [QuranEnc.com](https://quranenc.com/en/browse/persian_ih), version 1.1.3.
  QuranEnc's terms: the text is not changed, added to or cut; the publisher, the source and the version are
  named (the reader shows them under the verse); QuranEnc is told of any remark on the translation; the app
  follows its new versions; and no unsuitable advertising is shown with it.

## Reading fonts for «تعلم التجويد»

- `fonts/extra/*.woff2` — Cairo, Almarai, IBM Plex Sans Arabic, El Messiri, Noto Naskh Arabic and
  Markazi Text, from the `@fontsource` npm packages 5.3.0 (Google Fonts builds), regular and bold,
  Arabic and Latin files. All under the SIL Open Font License 1.1; each font's licence is kept
  beside it as `fonts/extra/OFL-<font>.txt`. Declared in `css/tajweed-fonts.css` and served from the
  repo (never from Google Fonts), fetched only when chosen in the page's settings.

## Hindi, Bengali, Malayalam and Persian letters

- `fonts/Hind-Devanagari-*.woff2` ([Hind](https://github.com/itfoundry/hind)) and
  `fonts/HindSiliguri-Bengali-*.woff2` ([Hind Siliguri](https://github.com/itfoundry/hind-siliguri)),
  © Indian Type Foundry, regular and bold, cut down to those scripts, under the SIL Open Font License 1.1
  (`fonts/extra/OFL-hind.txt`, `OFL-hind-siliguri.txt`). The danda (।) from Hind is inline in
  `css/fonts.css`. They are declared as part of 'Tajawal' and 'Amiri' and fetched only when needed.
- `fonts/AnekMalayalam-*.woff2` ([Anek](https://github.com/EkType/Anek), © The Anek Project Authors), regular
  and bold, cut down to Malayalam, under the same licence (`fonts/extra/OFL-anek-malayalam.txt`).
- `fonts/Vazirmatn-Arabic-*.woff2` ([Vazirmatn](https://github.com/rastikerdar/vazirmatn), © The Vazirmatn
  Project Authors), regular and bold, cut down to the Arabic letters, under the same licence
  (`fonts/extra/OFL-vazirmatn.txt`), for Persian only.

## Meanings of the adhkar and ruqyah (`assets/azkar-tr/`)

Published translations, matched to the Arabic of each dhikr; every entry names its source (`from`). Obvious
misprints are corrected and explanations in the footnotes are left out. Where an edition skips a word of one
text that it translates in another (the evening wording of a morning dhikr, «وحده», «خير هذه الليلة», «أبينا»),
its own words are used in both: in the Turkish, Indonesian, Spanish, Persian and Urdu Hisn al-Muslim. Nothing
else is changed.

- **Hisn al-Muslim** (حصن المسلم, Sa'id ibn Ali ibn Wahf al-Qahtani), from [IslamHouse.com](https://islamhouse.com):
  the editions of the Presidency of Religious Affairs at the Two Holy Mosques in Turkish (no. 2846936),
  Indonesian (2846946), French (2846930), Spanish (2846934), Hindi (2842335), Bengali (2842275), Persian
  (2846928) and Urdu (2846918; some entries from no. 1584, translated by Farooq Rafi), the earlier Turkish and Spanish
  editions for some entries (861, translated by İsmail Yaşa; 1081, translated by Muhammad Isa García), and the Malayalam
  edition translated by Muhyiddeen Faizy Thariyode (1083). The English corrections follow the English
  edition (2846907). IslamHouse's terms: free to copy and share with the wording unchanged and the source named.
- **Other books on IslamHouse.com**: al-Qahtani's book of dua and ruqyah (Indonesian 2842520, Spanish 2846339,
  Persian 2842440) and «الدعاء من الكتاب والسنة» (Turkish 326697, Hindi 2836585, Urdu 2837177, Malayalam 2827425,
  Kurdish 2837996); in Malayalam, one entry from the authentic supplications of Abdullah al-Furaih (2836756); in French, «الورد اللطيف والرقية الشرعية» (2845405) and a book on sorcery by Al-Qasim (2839239).
- **[HadeethEnc.com](https://hadeethenc.com)**, the Encyclopedia of Translated Prophetic Hadiths: 29 entries in Kurdish
  Sorani, 23 in Malayalam and a few in the other languages: the words of the dua, quoted from the translated
  hadith. Each file gives the version used. Its terms: no changes to the content, the source and version named.
- **Kurdish Sorani Hisn al-Muslim** from [muslim-data-flutter](https://github.com/my-prayers/muslim-data-flutter),
  © 2025 Kosrat Dlshad Ahmed, Apache License 2.0 (`docs/licenses/muslim-data-flutter-LICENSE.txt`). The translator is not named there.
- **[hadith-api](https://github.com/fawazahmed0/hadith-api)**: three to nine ruqyah, morning and evening entries each in
  Turkish, French, Bengali, Urdu and Indonesian (32 in all), from translations of the six hadith books. The collection is
  in the public domain, but it does not name the translators, so **the terms of those translations are not verified**.
  The entries marked `six-books` identify the dataset and note that the translator is not named.
- The Quran passages in these files are the translations of `data/translations/` (above), word for word.

## Translations of Hisn al-Muslim, the Forty Nawawi and the Forty Qudsi (`assets/book-tr/`)

Published translations, matched to the Arabic of each text; every entry names its source (`from`), and the page
shows the sources under the translations.

- **The Forty Nawawi and the Forty Qudsi**: [HadeethEnc.com](https://hadeethenc.com), the Encyclopedia of
  Translated Prophetic Hadiths, in its own words, including what it adds in brackets or quotes in Arabic. Each
  file gives the version used. Its terms: no changes to the content, the source and version named, its new
  versions followed. All 42 of an-Nawawi are in every language; 20 to 32 of the 40 Qudsi are. A hadith
  that HadeethEnc gives from another narration with a slightly different wording is marked `near`. The French
  text of Nawawi 16 is published without the narrator's name and is shown as published.
- **Hisn al-Muslim**: the editions named under «Meanings of the adhkar and ruqyah» above, from
  [IslamHouse.com](https://islamhouse.com) and, in Kurdish Sorani, from
  [muslim-data-flutter](https://github.com/my-prayers/muslim-data-flutter). Obvious misprints are corrected and
  the explanations in footnotes are left out. Where an edition skips a phrase that it translates elsewhere in
  the book, its own words are used in both.
  - Fourteen texts in Kurdish, thirteen in Malayalam, and one to three in Turkish, Hindi, Bengali, French and Persian, are from
    HadeethEnc.com, where the edition has only the Arabic, is cut short or says something else. In the Hindi
    edition, no. 220 loses its negation («do not make my grave a place of festivity»); the French one cuts off no. 147.
  - In Urdu, 77 to 81 use the translation of Farooq Rafi (1584); in Turkish, 10, 107, 113 and 139 that of İsmail Yaşa
    (861); in Spanish, 1, 82, 84, 86, 103, 104 and 111 that of Muhammad Isa García (1081); in French, 86 is from
    «الورد اللطيف والرقية الشرعية» (2845405).
  - Without a translation: 33 and 209 in Hindi; 80, 89, 134, 191, 208, 218 and 263 in Kurdish.
- The Quran passages are the translations of `data/translations/` (above), word for word.

## PDF books (pages/books.html)

- `data/books/risala.json` — 19 books chosen from «رسالة الحرمين» (https://risala.prh.gov.sa), the
  guidance material of the Presidency of Religious Affairs at the Masjid al-Haram and the Masjid
  an-Nabawi. Titles, authors and summaries as published there (one author name given in full:
  ثلاثة الأصول — الشيخ محمد بن عبد الوهاب التميمي, «الشيخ محمد التميمي» on the site). Each PDF
  was downloaded and checked: a valid PDF whose cover shows that title and author; pages and
  size measured. The PDFs are downloaded from the publisher's site; `images/books/*.webp` are
  small copies of the publisher's covers, shown with the source credited on the page.
- Mirror: unmodified copies of the 19 PDFs are served from the Cloudflare R2 bucket
  `zad-haramain-books`; the publisher's URL remains the fallback and the recorded source.
  **Redistribution permission has not been verified.** No licence or permission statement was
  found (the publisher's terms page did not load, 2026-12-24). Most books print the copyright of
  «جمعية خدمة المحتوى الإسلامي باللغات», and «حصن المسلم» of its author. The app is free and
  has no ads. If a rights holder objects, delete the bucket's files and remove the `mirror`
  fields from `risala.json`.
- `data/books/risala/<lang>.json` — the publisher's own translated editions of those books (141 in eleven
  languages), read from its site on 2027-01-01. Nothing in them is translated by the app. Each PDF was
  downloaded once and checked: a valid PDF whose cover shows that book, language and author; pages and size
  measured. They have **no mirror**: the app opens and downloads them from the publisher's own address.
  The publisher's terms of use (https://prh.gov.sa, «سياسات الاستخدام») allow links for legitimate purposes
  that don't suggest its support, keep its copyright, and say nothing about redistributing the files.
  Translated-edition covers link directly to the publisher’s own image URLs, matched to each PDF
  on its edition page; the existing Arabic cover is used if the image is unavailable offline.
  - Titles are as published on the site, or as printed on the cover where the two differ (some were all
    capitals or had a typing slip). Authors are as printed on the covers, without the prayers beside their
    names, because the site's author field is empty or wrong for some editions.
  - Summaries are the site's own. Where it has none, only repeats the title, or shows it in another language
    (the Bengali edition of «صفة العمرة»), the app shows none.
  - No edition was found for: «رسالة موجزة عن الإسلام», «صفة الحج والعمرة والزيارة» and «الدعاء من الكتاب والسنة»
    in any of these languages; «من الأحكام الفقهية» except Bengali; «الدعاء ويليه العلاج بالرقى» except Urdu,
    Indonesian, Spanish and Persian; «الدروس المهمة» and «التحقيق والإيضاح» in Turkish; four more in Malayalam;
    all but two in Kurdish. The app shows the Arabic book there.

## Tajweed mutun (pages/tajweed.html)

- `data/tajweed/tuhfa.json` — تحفة الأطفال للجمزوري, text and the short notes of Sheikh Ali Muhammad
  al-Dabba' (d. 1380 AH / 1961), from al-Maktaba al-Shamela, book 9632 (https://shamela.ws/book/9632);
  checked against the OpenITI copy of the same book (letter for letter except four known readings).
- `data/tajweed/jazariyya.json` — المقدمة الجزرية, text from the qiraat-api repository
  (https://github.com/QZTA/qiraat-api, `data/jazariyyah.txt`), identical to the critical edition in
  al-Maktaba al-Shamela, book 581, whose chapter headings are used.
- The simple explanation of each bayt was written for the app from the classical commentaries named on
  the page (al-Dabba', al-Jamzuri's «فتح الأقفال», Ibn al-Nazim's «الحواشي المفهمة», al-Qari's
  «المنح الفكرية»); it is marked on the page for review with a qualified teacher.
- Recitations: «مكتبة قرآني» on archive.org (https://archive.org/details/qurani-tohfat-alatfal,
  https://archive.org/details/qurani-matn-al-jazariyyah), streamed, with the published per-bayt timings
  of the Tuhfa recordings.

## Grammar mutun (pages/nahw.html)

- `data/nahw/ajurrumiyya.json` — المقدمة الآجرومية لابن آجُرُّوم. The text follows «متن الآجرومية» (دار الصميعي)
  in al-Maktaba al-Shamela, book 11371 (https://shamela.ws/book/11371), vowelled for the app and checked
  letter for letter against it (four documented differences, listed in `scripts/build-nahw.cjs`), and against
  the quotations in «التحفة السنية بشرح المقدمة الآجرومية» of Muhammad Muhyi al-Din Abd al-Hamid.
- The simple explanation of each passage was written for the app, drawing on that commentary; it is marked on
  the page for review with a qualified teacher.
- `data/nahw/kids.json` — «تعلم النحو خطوة خطوة» (pages/nahw-kids.html): lessons, examples, parents' notes and
  questions written for the app from the standard rules taught in school grammars and the mutun (the Ajurrumiyya
  and its commentaries). Quranic examples are taken by reference from `data/quran.json`, never retyped.

## Ayah video maker — long video tab (pages/video-maker.html)

- `js/vendor/mp4-muxer.js` — mp4-muxer 5.2.2 by Vanilagy (https://github.com/Vanilagy/mp4-muxer),
  MIT License, unmodified build. Writes the MP4 file from the WebCodecs encoder output.
- `images/tv-maker/` — painted backgrounds, ornaments and name plates supplied for the app; the original
  ornament sheets are kept in `images/tv-maker/source/`, and every file is listed in `images/tv-maker/README.md`.

## Android home screen widgets (native/dhikr)

- `res/font/zad_dseg7.ttf` — DSEG7 Classic Bold by keshikan (https://www.keshikan.net), SIL Open Font License 1.1
  (`native/dhikr/OFL-dseg.txt`). `zad_amiri_bold.ttf` and `zad_tajawal_bold.ttf` are copies of the app's own fonts.

## In-app PDF reader (Haramain books)

PDF.js 6.5.438, Mozilla and contributors, Apache License 2.0. The unmodified legacy browser builds are vendored from the npm pdfjs-dist release in `js/vendor/pdfjs/`; licence included there.

### Supplemental IslamHouse book editions

Two Haramain titles are supplemented with publisher-hosted translated editions
from [IslamHouse](https://islamhouse.com/). The PDFs are linked directly, and
each supplemental catalog entry credits that edition's publisher page.
First-page thumbnails are derived from the original downloaded PDFs, without
changing their artwork. See [edition verification](docs/islamhouse-book-editions.md).

## Featured Adhans

Nasser Al-Qatami (ناصر القطامي) was supplied as `510_NaserElQetami_Azan_Call_To_Prayer.mp3` and is stored as `assets/adhan/qetami.mp3`.

The other ten recording names and catalog IDs come from [Assabile’s Adhan collection](https://ar.assabile.com/adhan-call-prayer).
The app stores volume-adjusted MP3s in `assets/adhan/`. The two Mulla files
are similar versions distinguished by their running times. The original
metadata for a133 identifies it as a Fajr call.

| ID | Muezzin | Source file | Origin |
|---|---|---|---|
| a121 | علي بن أحمد ملا | a4ab138564ce.mp3 | User upload |
| a123 | علي بن أحمد ملا | 166d1f7c435a.mp3 | User upload |
| a133 | مشاري بن راشد العفاسي | b91e1c5095cd.mp3 | User upload |
| a138 | عبد الباسط عبد الصمد | 02f1bec971bb.mp3 | User upload |
| a141 | مصطفى إسماعيل | dd5f42239b71.mp3 | User upload |
| a128 | فاروق عبد الرحمن حضراوي | 1aadb2df7d5c.mp3 | Assabile |
| a129 | عصام بخاري | 7487fa449eeb.mp3 | Assabile |
| a150 | نور الدين حمزة المغربي | 768559b47c2e.mp3 | Assabile |
| a142 | محمود خليل الحصري | cdb24a4bd658.mp3 | Assabile |
| a149 | محمد رفعت | d8a3a72860e8.mp3 | Assabile |

The download listing does not establish a redistribution license. Confirm
distribution rights for the recordings before publishing a release.
