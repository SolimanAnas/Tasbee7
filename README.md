<div align="center">

<img src="https://github.com/SolimanAnas/quran-data-library/blob/main/line-by-line/1/6.png" alt="بسم الله الرحمن الرحيم" width="80%">
<br>
<img src="https://github.com/SolimanAnas/quran-data-library/blob/main/line-by-line/1/7.png" alt="الحمد لله رب العالمين" width="80%">

<br>
<br>

<img src="images/Featured.webp" alt="Zad Al-Muslim — زاد المسلم" width="100%">

<br>

# زاد المسلم — Zad Al-Muslim

[![Google Play](https://img.shields.io/badge/Google%20Play-00C853?style=for-the-badge&logo=googleplay&logoColor=white)](https://play.google.com/store/apps/details?id=io.github.solimananas.twa)
[![Live Demo](https://img.shields.io/badge/LIVE%20DEMO-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://solimananas.github.io/Tasbee7)
[![GitHub stars](https://img.shields.io/github/stars/SolimanAnas/Tasbee7?style=for-the-badge&color=FFD700)](https://github.com/SolimanAnas/Tasbee7/stargazers)
[![MIT License](https://img.shields.io/badge/License-MIT-1A7040?style=for-the-badge)](license)
[![CI](https://img.shields.io/github/actions/workflow/status/SolimanAnas/Tasbee7/ci.yml?style=for-the-badge&label=CI&logo=github)](https://github.com/SolimanAnas/Tasbee7/actions)
[![Playwright Tests](https://img.shields.io/github/actions/workflow/status/SolimanAnas/Tasbee7/playwright.yml?style=for-the-badge&label=tests&logo=playwright)](https://github.com/SolimanAnas/Tasbee7/actions)
[![PWA](https://img.shields.io/badge/PWA-ready-10B981?style=for-the-badge&logo=pwa)](https://solimananas.github.io/Tasbee7)

<br>

### <sub>"وَتَزَوَّدُوا فَإِنَّ خَيْرَ الزَّادِ التَّقْوَى"</sub>

<br>

A modern, lightweight, ad-free Progressive Web App — your all-in-one Islamic spiritual companion.

**Free · No ads · No tracking · Works offline**

Quran, recitation, adhkar, hadith, prayer times, learning and an ayah video maker — in **5 languages**: العربية, English, Türkçe, کوردی, اردو.

<br>

</div>

---

## Table of Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [Progressive Web App](#progressive-web-app)
- [Push Notification System](#push-notification-system)
- [Internationalization](#internationalization)
- [Performance](#performance)
- [Testing](#testing)
- [Deployment](#deployment)
- [Roadmap](#roadmap)
- [Credits & Attribution](#credits--attribution)
- [License](#license)

---

## Features

<div align="center">

### 📖 Quran & Recitation

| | Feature | Description |
|:---:|:---|:---|
| 🕋 | **المصحف الشريف** | Page-image mushaf in **5 editions** — Madinah (colour, default), Madinah 1441, Madinah 1421, Madinah Green and colour-coded Tajweed — with ayah highlighting, surah / page / juz navigation, bookmarks, search, ayah audio and **4 tafsir books kept on the device** (Ibn Kathir, al-Qurtubi, al-Baghawi, al-Sa'di) |
| 📜 | **المصحف النصي** | Text mushaf in the King Fahd Complex Hafs script, checked letter for letter against the app's verified Quran text. The text, search (diacritics and hamza forms ignored) and translations work offline; translations in all five app languages, with a "translation under each ayah" mode; tafsir (al-Muyassar, al-Jalalayn, al-Qurtubi); recitation by 9 reciters with ayah / page repeat and 0.75–2× speed; a hide-the-text memorisation test; Tasmee; share an ayah as an image or turn it into a video; 4 fonts and pinch to resize |
| 🎧 | **الاستماع للقرآن** | **260+ recitations** from mp3quran.net and way2quran.com, starred favourite reciters, background playback with lock-screen controls, sleep timer, shuffle, repeat, speed, favourite surahs, and single-surah or **full-mushaf downloads** for offline listening. A new layout — the reciter's card on top, a surah list with Meccan / Medinan and ayah counts, search, a saved tab, mini and full players — can be switched on in the page settings |
| 📻 | **إذاعة القرآن** | **170+ live Quran radio stations** from around the world (HLS and Icecast streams) |
| 🎬 | **تلاوات مرئية** | Rare video recitations — Sheikh al-Minshawi's new mushaf and recordings of Abdul Basit, al-Husary, al-Sudais, Maher al-Muaiqly and Mishary al-Afasy |
| 🔁 | **التكرار (Takrar)** | Repetition for memorisation — **46 per-ayah reciters** (murattal, mujawwad, muallim, Warsh); a surah, juz, hizb, quarter or page; a repeat count for each ayah and for the whole range (or non-stop); recitation speed; the ayah shown in the mushaf's own font; the screen kept awake |
| 🧠 | **التسميع (Tasmee)** | Recite from memory in the mushaf (microphone button): on-device speech recognition with **ONNX Runtime Web** and NVIDIA FastConformer (≈131 MB, downloaded once), word-by-word checking (missing / wrong / extra words), spaced-repetition review, weekly charts and a mastery map |
| 📅 | **الختمة** | Khatma planner — finish in a set number of days or read a set number of pages a day, from al-Fatiha or the current page; today's wird with record, undo and make-up days, pace against the goal, and the last 14 days and 12 weeks of history. Shared with «ثبات» and the text mushaf's wird bar |

### 🎬 Ayah Video Maker — صانع فيديو الآيات

| | Feature | Description |
|:---:|:---|:---|
| 📱 | **Three modes** | **Shorts / Reels** — story (1080×1920), square (1080×1080) or wide (1920×1080); **فيديو طويل** — 16:9 TV templates for whole surahs, exported faster than real time with WebCodecs; **خاطرة** — the recitation, or your own words, shown word by word |
| 🎙️ | **Recitation** | 46 per-ayah reciters; exact word timings for 12 reciters from Quran.com; or your own voice — uploaded, or recorded in the app with a teleprompter — split into ayat at the pauses, with a pro timing sheet (waveform, snapping, undo / redo, slow playback) and voice effects (noise gate, compressor, echo, reverb) |
| 🔤 | **Text** | Mushaf-faithful King Fahd Complex Hafs text; the ayah whole, line by line or word by word; in «خاطرة», bundled Arabic faces (Amiri, Scheherazade New, Noto Naskh, Aref Ruqaa, Changa, Cairo, Jomhuria, Gulzar) or fonts from your device; stroke, glow and shadow; position, height and line spacing; a translation under the ayat (English, Türkçe, اردو, کوردی or al-Tafsir al-Muyassar) |
| 🖼️ | **Look** | Built-in pictures, gradients and videos, or your own (kept on your device); a slideshow of pictures and videos; 12 colour looks plus brightness, contrast, saturation, warmth, fade and vignette; a seamless reverse loop for background videos |
| 🧸 | **Stickers** | 49 character stickers (10 in high resolution), each with its own timing and entrance / exit effect — move, resize, flip; the whole pack downloads as a ZIP |
| 🛠️ | **Editing** | Section tabs, a seek bar, undo / redo with keyboard shortcuts, a floating mini preview, project files (`.zadvideo`), plain-text video scripts (SRT / WebVTT too) with a template for writing them with an AI, a popular-ayat quick pick and Quran search |
| 💾 | **Export** | Made in the browser — nothing is uploaded. MP4 (H.264 / AAC) where the browser can record it, WebM otherwise; recorded MP4s are rewritten as "fast start" so galleries and WhatsApp show the right length |

### 📿 Adhkar & Supplications

| | Feature | Description |
|:---:|:---|:---|
| ☀️ | **أذكار الصباح** | Morning adhkar with a tap counter and audio |
| 🌙 | **أذكار المساء** | Evening adhkar with a tap counter and audio |
| 🛡️ | **حصن المسلم** | The complete Hisn al-Muslim — chapters, search, bookmarks, font controls, a memorisation mode and sharing |
| 🤲 | **بستان الدعاء** | Duas from the Quran and Sunnah, with search and bookmarks |
| 🕋 | **الرقية الشرعية** | Ruqyah from the Quran and Sunnah |
| 🌙 | **أذكار النوم** | Bedtime adhkar with read-and-count and audio |
| 🕌 | **أذكار بعد الصلاة** | Adhkar after the prayer |
| 📤 | **Share cards** | Share a dhikr, dua, hadith or ayah as an image card |

### 🎓 Learning & Hadith

| | Feature | Description |
|:---:|:---|:---|
| 📚 | **موسوعة الحديث** | **13 collections** — al-Bukhari, Muslim, Abu Dawud, al-Tirmidhi, al-Nasa'i, Ibn Majah, Riyad al-Salihin, Bulugh al-Maram, Mishkat al-Masabih, al-Adab al-Mufrad, al-Shama'il al-Muhammadiyya, the Forty Nawawi and the Forty Qudsi — with search across every book, chapters, grading and bookmarks |
| 📗 | **الأربعون النووية · الأربعون القدسية** | Book readers with a memorisation mode and sharing; the Forty Qudsi compiled by Ezzeddin Ibrahim and translated by Denys Johnson-Davies |
| 🎼 | **تعلم التجويد** | **Tuhfat al-Atfal** (61 abyat) and **al-Muqaddima al-Jazariyya** (109 abyat) with a simple sharh for every bayt; the Tuhfa recited bayt by bayt by 15 reciters, with repeat ×3 / ×5 / always for memorising; the Jazariyya by 9 reciters; font and size settings |
| ✍️ | **تعلم النحو** | **al-Ajurrumiyya**, fully vowelled, with a simple sharh for each of its 95 passages |
| 🧒 | **تعلم النحو خطوة خطوة** | Grammar for children and beginners — 9 levels, 51 lessons, colour-labelled examples, a guide for parents, a quiz for each lesson and a test for each level; stars and progress stay on the device |
| 📕 | **كتب رسالة الحرمين** | 19 PDF books from risala.prh.gov.sa in 7 categories (from a mirror, with the publisher as fallback) — download with progress, read offline, search that ignores vowel marks, or save the whole library (~30 MB) |

### 🛠️ Tools & Times

| | Feature | Description |
|:---:|:---|:---|
| 📿 | **المسبحة (Tasbih)** | Tap counter with vibration and sound, a target for each dhikr, statistics per dhikr and in total, custom dhikr, meanings and virtues, a daily reminder, undo, and a black power-saving screen |
| 🌱 | **ثبات** | Private journeys of repentance and steadfastness — leave a habit, keep one, or keep a daily Quran wird — with milestones, a growing plant, verses, hadith and duas for each stage, a 4-digit PIN lock and export / import. Nothing leaves the device |
| 🧭 | **اتجاه القبلة** | Compass with an AR camera view, calibration, magnetic declination correction (WMM2025), the distance to the Kaaba in km or miles, adjustable sensitivity and a vibration when aligned |
| 🕐 | **مواقيت الصلاة** | 5 calculation methods (UAE, MWL, Umm al-Qura, Egyptian, Karachi), Asr by the majority or the Hanafi school (automatic by country), the Hijri date, a day reel and date picker, GPS or city search, and a countdown on the home card |
| 🔔 | **الإشعارات الذكية** | The adhan, a reminder before each prayer, morning and evening adhkar, Surah al-Kahf on Friday, streak reminders and quiet hours — sent by Web Push even when the app is closed |
| 🏆 | **إنجازاتي** | Today's counters, charts of tasbeeh, adhkar and Quran pages over 7 days, 30 days or all time, totals, streaks, completed khatmas, and a weekly card to share |
| ⬇️ | **مركز التحميل** | One place for offline use: the app and text mushaf, a full recitation, the translation for your language and the PDF library, with the storage used |

### 🎨 Experience

| | Feature | Description |
|:---:|:---|:---|
| 🎨 | **Themes** | **Light**, **Dark**, **Sepia** and **OLED Black**, each with its own glass cards, accents, 3D icons and backgrounds; the home page and the main pages open in the saved theme with no flash |
| 🌐 | **5 Languages** | Full i18n — العربية, English, Türkçe, کوردی (Sorani), اردو — with 2,100+ keys each at full parity, right to left and left to right |
| 📱 | **Installable** | A Progressive Web App with shortcuts to Quran, Audio, Radio and Adhkar — and on Google Play |
| 📦 | **Offline-first** | Every page and asset is precached; recitations, translations and books you download are kept across app updates |
| 🚗 | **Big screens** | A landscape layout for the audio and radio players on car screens, tablets and foldables |
| 🎵 | **Continuous playback** | The recitation keeps playing in a floating player while you browse the rest of the app |
| ♿ | **Accessibility** | Keyboard and screen-reader support for tappable controls, large touch targets, reduced motion, safe-area insets, and the app's own confirmation dialogs (focus kept inside, closed with Esc or the back button) |

</div>

---

## Screenshots

<div align="center">

<table>
<tr>
<td align="center"><img src="screenshots/home.png" width="180" alt="Home"><br><sub>الرئيسية</sub></td>
<td align="center"><img src="screenshots/quran.png" width="180" alt="Mushaf"><br><sub>المصحف الشريف</sub></td>
<td align="center"><img src="screenshots/quran-text.png" width="180" alt="Text mushaf"><br><sub>المصحف النصي</sub></td>
<td align="center"><img src="screenshots/audio.png" width="180" alt="Quran audio"><br><sub>الاستماع للقرآن</sub></td>
</tr>
<tr>
<td align="center"><img src="screenshots/audio-new.png" width="180" alt="New audio layout"><br><sub>الاستماع · الشكل الجديد</sub></td>
<td align="center"><img src="screenshots/radio.png" width="180" alt="Quran radio"><br><sub>إذاعة القرآن</sub></td>
<td align="center"><img src="screenshots/takrar.png" width="180" alt="Takrar"><br><sub>التكرار</sub></td>
<td align="center"><img src="screenshots/khatma.png" width="180" alt="Khatma"><br><sub>الختمة</sub></td>
</tr>
<tr>
<td align="center"><img src="screenshots/video-maker.png" width="180" alt="Ayah video maker"><br><sub>صانع فيديو الآيات</sub></td>
<td align="center"><img src="screenshots/azkar.png" width="180" alt="Morning adhkar"><br><sub>أذكار الصباح</sub></td>
<td align="center"><img src="screenshots/hisn.png" width="180" alt="Hisn al-Muslim"><br><sub>حصن المسلم</sub></td>
<td align="center"><img src="screenshots/duaa.png" width="180" alt="Duas"><br><sub>بستان الدعاء</sub></td>
</tr>
<tr>
<td align="center"><img src="screenshots/sleeping.png" width="180" alt="Bedtime adhkar"><br><sub>أذكار النوم</sub></td>
<td align="center"><img src="screenshots/salah.png" width="180" alt="Adhkar after prayer"><br><sub>أذكار بعد الصلاة</sub></td>
<td align="center"><img src="screenshots/hadith-viewer.png" width="180" alt="Hadith encyclopedia"><br><sub>موسوعة الحديث</sub></td>
<td align="center"><img src="screenshots/hadith.png" width="180" alt="Hadith search"><br><sub>باحث الأحاديث</sub></td>
</tr>
<tr>
<td align="center"><img src="screenshots/nawawi.png" width="180" alt="Forty Nawawi"><br><sub>الأربعون النووية</sub></td>
<td align="center"><img src="screenshots/qudsi.png" width="180" alt="Forty Qudsi"><br><sub>الأربعون القدسية</sub></td>
<td align="center"><img src="screenshots/tajweed.png" width="180" alt="Learn tajweed"><br><sub>تعلم التجويد</sub></td>
<td align="center"><img src="screenshots/nahw.png" width="180" alt="Learn nahw"><br><sub>تعلم النحو</sub></td>
</tr>
<tr>
<td align="center"><img src="screenshots/nahw-kids.png" width="180" alt="Nahw step by step"><br><sub>النحو خطوة خطوة</sub></td>
<td align="center"><img src="screenshots/books.png" width="180" alt="PDF library"><br><sub>كتب رسالة الحرمين</sub></td>
<td align="center"><img src="screenshots/masbaha.png" width="180" alt="Tasbih"><br><sub>المسبحة</sub></td>
<td align="center"><img src="screenshots/thabat.png" width="180" alt="Thabat"><br><sub>ثبات</sub></td>
</tr>
<tr>
<td align="center"><img src="screenshots/qibla.png" width="180" alt="Qibla"><br><sub>اتجاه القبلة</sub></td>
<td align="center"><img src="screenshots/notifications.png" width="180" alt="Notifications"><br><sub>الإشعارات الذكية</sub></td>
<td align="center"><img src="screenshots/achievements.png" width="180" alt="Achievements"><br><sub>إنجازاتي</sub></td>
<td align="center"><img src="screenshots/downloads.png" width="180" alt="Download center"><br><sub>مركز التحميل</sub></td>
</tr>
<tr>
<td align="center"><img src="screenshots/tasmee-dashboard.png" width="180" alt="Tasmee dashboard"><br><sub>لوحة التسميع</sub></td>
<td align="center"><img src="screenshots/tasmee-review.png" width="180" alt="Tasmee review"><br><sub>مراجعة التسميع</sub></td>
<td align="center"><img src="screenshots/howto.png" width="180" alt="How to use"><br><sub>طريقة الاستخدام</sub></td>
<td align="center"><img src="screenshots/about.png" width="180" alt="About"><br><sub>عن التطبيق</sub></td>
</tr>
</table>

<img src="screenshots/thabat-new-journey.jpg" alt="Thabat’s new journey form with Quran reading and habit options" width="240"><br>
<sub>ثبات · رحلة جديدة</sub>

<details>
<summary><b>Tablet screenshots</b></summary>
<br>

<table>
<tr>
<td align="center"><img src="screenshots/home-tablet.png" width="180" alt="Home"><br><sub>الرئيسية</sub></td>
<td align="center"><img src="screenshots/quran-tablet.png" width="180" alt="Mushaf"><br><sub>المصحف الشريف</sub></td>
<td align="center"><img src="screenshots/quran-text-tablet.png" width="180" alt="Text mushaf"><br><sub>المصحف النصي</sub></td>
<td align="center"><img src="screenshots/audio-tablet.png" width="180" alt="Quran audio"><br><sub>الاستماع للقرآن</sub></td>
</tr>
<tr>
<td align="center"><img src="screenshots/audio-new-tablet.png" width="180" alt="New audio layout"><br><sub>الاستماع · الشكل الجديد</sub></td>
<td align="center"><img src="screenshots/radio-tablet.png" width="180" alt="Quran radio"><br><sub>إذاعة القرآن</sub></td>
<td align="center"><img src="screenshots/takrar-tablet.png" width="180" alt="Takrar"><br><sub>التكرار</sub></td>
<td align="center"><img src="screenshots/khatma-tablet.png" width="180" alt="Khatma"><br><sub>الختمة</sub></td>
</tr>
<tr>
<td align="center"><img src="screenshots/video-maker-tablet.png" width="180" alt="Ayah video maker"><br><sub>صانع فيديو الآيات</sub></td>
<td align="center"><img src="screenshots/azkar-tablet.png" width="180" alt="Morning adhkar"><br><sub>أذكار الصباح</sub></td>
<td align="center"><img src="screenshots/hisn-tablet.png" width="180" alt="Hisn al-Muslim"><br><sub>حصن المسلم</sub></td>
<td align="center"><img src="screenshots/duaa-tablet.png" width="180" alt="Duas"><br><sub>بستان الدعاء</sub></td>
</tr>
<tr>
<td align="center"><img src="screenshots/sleeping-tablet.png" width="180" alt="Bedtime adhkar"><br><sub>أذكار النوم</sub></td>
<td align="center"><img src="screenshots/salah-tablet.png" width="180" alt="Adhkar after prayer"><br><sub>أذكار بعد الصلاة</sub></td>
<td align="center"><img src="screenshots/hadith-viewer-tablet.png" width="180" alt="Hadith encyclopedia"><br><sub>موسوعة الحديث</sub></td>
<td align="center"><img src="screenshots/hadith-tablet.png" width="180" alt="Hadith search"><br><sub>باحث الأحاديث</sub></td>
</tr>
<tr>
<td align="center"><img src="screenshots/nawawi-tablet.png" width="180" alt="Forty Nawawi"><br><sub>الأربعون النووية</sub></td>
<td align="center"><img src="screenshots/qudsi-tablet.png" width="180" alt="Forty Qudsi"><br><sub>الأربعون القدسية</sub></td>
<td align="center"><img src="screenshots/tajweed-tablet.png" width="180" alt="Learn tajweed"><br><sub>تعلم التجويد</sub></td>
<td align="center"><img src="screenshots/nahw-tablet.png" width="180" alt="Learn nahw"><br><sub>تعلم النحو</sub></td>
</tr>
<tr>
<td align="center"><img src="screenshots/nahw-kids-tablet.png" width="180" alt="Nahw step by step"><br><sub>النحو خطوة خطوة</sub></td>
<td align="center"><img src="screenshots/books-tablet.png" width="180" alt="PDF library"><br><sub>كتب رسالة الحرمين</sub></td>
<td align="center"><img src="screenshots/masbaha-tablet.png" width="180" alt="Tasbih"><br><sub>المسبحة</sub></td>
<td align="center"><img src="screenshots/thabat-tablet.png" width="180" alt="Thabat"><br><sub>ثبات</sub></td>
</tr>
<tr>
<td align="center"><img src="screenshots/qibla-tablet.png" width="180" alt="Qibla"><br><sub>اتجاه القبلة</sub></td>
<td align="center"><img src="screenshots/notifications-tablet.png" width="180" alt="Notifications"><br><sub>الإشعارات الذكية</sub></td>
<td align="center"><img src="screenshots/achievements-tablet.png" width="180" alt="Achievements"><br><sub>إنجازاتي</sub></td>
<td align="center"><img src="screenshots/downloads-tablet.png" width="180" alt="Download center"><br><sub>مركز التحميل</sub></td>
</tr>
<tr>
<td align="center"><img src="screenshots/tasmee-dashboard-tablet.png" width="180" alt="Tasmee dashboard"><br><sub>لوحة التسميع</sub></td>
<td align="center"><img src="screenshots/tasmee-review-tablet.png" width="180" alt="Tasmee review"><br><sub>مراجعة التسميع</sub></td>
<td align="center"><img src="screenshots/howto-tablet.png" width="180" alt="How to use"><br><sub>طريقة الاستخدام</sub></td>
<td align="center"><img src="screenshots/about-tablet.png" width="180" alt="About"><br><sub>عن التطبيق</sub></td>
</tr>
</table>

</details>

<sub>Arabic, dark theme · phone 1442×2730, tablet 1640×2360 · made with <code>npm run screenshots</code></sub>

</div>

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | HTML5, vanilla JavaScript (classic scripts, no framework), CSS3 with custom properties |
| **Build** | [Vite 7](https://vitejs.dev/) — dev server and a multi-page production build (checked in CI) |
| **Type Checking** | [TypeScript 6](https://www.typescriptlang.org/) — the Tasmee engine is written in TypeScript and transpiled to its `.js` twins; `tsc --noEmit` runs in CI |
| **Linting** | [ESLint 9](https://eslint.org/) — flat config, correctness rules only |
| **Audio** | `<audio>` + Media Session API, [HLS.js](https://github.com/video-dev/hls.js) for live radio, Web Audio API and an AudioWorklet for the video maker's voice effects |
| **Video** | Canvas rendering, MediaRecorder, [WebCodecs](https://developer.mozilla.org/docs/Web/API/WebCodecs_API) + [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) for the fast long-video export, a fast-start MP4 rewriter |
| **Quran Text** | Tanzil Uthmani text (`data/quran.json`, SHA-256 checked in CI), King Fahd Complex QPC Hafs text and font, Tanzil translations |
| **Tafsir & Coordinates** | SQLite in the browser with [sql.js](https://sql.js.org/) — four tafsir books and the mushaf's ayah coordinates |
| **Speech Recognition** | [ONNX Runtime Web](https://onnxruntime.ai/) + NVIDIA FastConformer Arabic CTC (quantized uint8, ~131 MB) in a Web Worker |
| **Prayer Times & Qibla** | [Adhan.js](https://github.com/batoulapps/adhan-js) — 5 calculation methods; the WMM2025 magnetic model for true north |
| **Storage** | `localStorage`, IndexedDB (Tasmee data, your recordings, backgrounds and fonts) and Cache Storage (offline downloads) |
| **i18n** | Custom lightweight engine with dynamic locale imports — 5 locales at full key parity |
| **PWA** | Service worker (precache, stale-while-revalidate pages, cache-first assets, ranged audio cache with FIFO eviction) + Web App Manifest |
| **Push Notifications** | Web Push API (RFC 8291 / 8188), VAPID, Cloudflare Workers + KV + Cron Triggers |
| **CI/CD** | GitHub Actions — type check, lint, build, data and reference checks, unit tests, Playwright (sharded × 2) |
| **Hosting** | GitHub Pages (the app), Cloudflare Workers (push server, radio stream proxy) |
| **Native** | Trusted Web Activity on Google Play; Capacitor stubs |
| **Testing** | [Playwright](https://playwright.dev/) — 700+ tests in 55 spec files, plus Node unit tests |

---

## Project Structure

```
Tasbee7/
├── index.html                  # Home — prayer card, Quran card, feature grid, sheets
├── 404.html                    # Styled offline / not-found page
├── sw.js                       # Service worker (precache list + runtime caches)
├── manifest.json               # PWA manifest
├── pages/                      # One page per feature
│   ├── quran.html              # Page-image mushaf + Tasmee
│   ├── quran-text.html         # Text mushaf (offline search, translations, wird bar)
│   ├── audio.html              # Quran audio player
│   ├── audio-new.html          # New audio layout (switched on in settings)
│   ├── radio.html              # Live Quran radio
│   ├── video.html              # Video recitations
│   ├── video-maker.html        # Ayah video maker
│   ├── takrar.html             # Ayah repetition
│   ├── khatma.html             # Khatma planner
│   ├── thabat.html             # «ثبات» journeys
│   ├── tajweed.html            # Tuhfat al-Atfal and al-Jazariyya
│   ├── nahw.html               # al-Ajurrumiyya
│   ├── nahw-kids.html          # Grammar step by step
│   ├── azkar.html              # Morning / evening / ruqyah / sleep / after-prayer adhkar
│   ├── hisn.html, duaa.html    # Hisn al-Muslim, duas
│   ├── hadith-viewer.html      # Hadith encyclopedia (13 books)
│   ├── hadith.html             # Hadith search
│   ├── nawawi.html, qudsi.html # The two forty-hadith books
│   ├── books.html              # PDF library (رسالة الحرمين)
│   ├── masbaha.html            # Tasbih counter
│   ├── qibla.html              # Qibla compass
│   ├── notifications.html      # Notification settings
│   ├── tasmee-dashboard.html, tasmee-review.html
│   ├── howto.html, about.html, privacy.html
│   └── ...                     # Older pages kept for now (see docs/cleanup-candidates.md)
├── js/                         # Classic scripts, one module per feature
│   ├── i18n.js, i18n/          # i18n engine + ar, en, tr, ckb, ur dictionaries
│   ├── quran/                  # Mushaf reader modules (navigation, highlights, tafsir, Tasmee...)
│   ├── video-maker*.js         # Video maker: shorts, long video, own recording, recorder, effects
│   ├── khatira.js              # Word timings and MP3 byte ranges for «خاطرة»
│   ├── video-script.js, video-stickers.js, tv-templates.js, audio-fx.js
│   ├── wird-core.js, khatma.js, thabat.js, achievements.js
│   ├── tajweed.js, nahw.js, nahw-kids.js, books.js, hadith-book.js
│   ├── tasmee-*.ts, tasmee-*.js # Tasmee engine (TypeScript sources + transpiled twins)
│   ├── tarteel-worker.js       # Speech recognition worker (ONNX)
│   ├── notifications.js, schedule-builder.js, prayer-service.js, wmm.js
│   ├── continuous-player.js, audio-offline.js, reciter-prefs.js, app-dialog.js
│   ├── plugins/                # Capacitor stubs
│   └── vendor/                 # sql.js, mp4-muxer
├── css/                        # Shared styles, fonts, a11y and per-feature sheets
├── data/                       # Quran text (Tanzil + QPC), page map, translations, tajweed, nahw, books, adhan, cities
├── json/                       # Reciter lists and radio stations
├── db/                         # Tafsir books and mushaf coordinates (SQLite)
├── assets/                     # Adhkar, Hisn, duas and hadith books (JSON), adhan audio
├── mushaf pages/, mushaf-2/    # Page images of the mushaf editions
├── quran/                      # Older page images (used only by a legacy page)
├── fonts/                      # Bundled Arabic fonts (OFL licences in fonts/extra)
├── images/, icons/, img/       # Backgrounds, stickers, templates, reciter photos, 3D and SVG icons
├── screenshots/                # Mobile and tablet screenshots, Google Play set
├── scripts/                    # Data builders and CI checks
├── tests/                      # Playwright specs + tests/node unit tests
├── server/                     # Push notification server (Cloudflare Worker) + DEPLOY.md
├── worker/                     # Radio stream proxy and a standalone push worker
├── docs/                       # Plans, audits and SEO notes
├── .github/workflows/          # ci.yml, playwright.yml
├── ATTRIBUTION.md              # Sources, licences and credits
└── package.json                # Dev dependencies and scripts
```

---

## Quick Start

```bash
git clone https://github.com/SolimanAnas/Tasbee7.git
cd Tasbee7
npm install
npm run dev        # Dev server at http://localhost:3000
```

- The repository is large (about 1.7 GB of files, mostly mushaf page images, plus a long history). `git clone --depth 1` skips the history.
- The app is plain static files, so any static server at the repository root works too — for example `node tests/server.js` (port 8080, the server the Playwright tests use).
- The Tasmee speech model (`*.onnx`) is not in the repository; the app downloads it the first time Tasmee is used.

### Build Commands

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite dev server on port 3000 |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview the production build |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run lint` | Run ESLint correctness checks |
| `npm run verify` | Precache, references, i18n parity, Quran text checksum, QPC text, translations, tajweed and nahw data checks |
| `npm run build:tasmee` | Transpile the Tasmee TypeScript sources to their `.js` twins |
| `npm test` | Run the Playwright suite |
| `npm run test:unit` | Run the Node unit tests (Tasmee matcher, Quran text source, wird, own recording, «خاطرة» timings, video scripts) |
| `npm run screenshots` | Regenerate the README screenshots, phone and tablet (`-- --theme=light` or `sepia` for another theme) |
| `npm run screenshots:play` | Regenerate the Google Play screenshots |
| `npm run bgs:video` | Rebuild the video maker's background list |
| `npm run bgs:pingpong` | Make the reverse-loop copies of the built-in background videos |

---

## Progressive Web App

Zad Al-Muslim is a fully featured PWA that works reliably even without an internet connection.

| Feature | Implementation |
|---|---|
| **Installable** | Web App Manifest with icons (192–1024, maskable), `display: standalone`, `orientation: portrait` |
| **App Shortcuts** | 4 shortcuts: Quran, Audio, Radio, Adhkar (long-press the home screen icon) |
| **Offline Support** | The service worker precaches 420+ files — every page, script, style, font and the core data (~29 MB) |
| **Caching Strategy** | Pages: stale-while-revalidate (one entry per page, whatever the query); static assets: cache-first; recitations: cache-first with byte ranges and FIFO eviction (120 files); APIs and live streams: network only |
| **Your Downloads** | Separate caches for the offline mushaf, recitations, translations, tajweed recordings and books, kept across app updates |
| **Updates** | `CACHE_NAME` in `sw.js` changes with every change to cached files, and the page says when a new version is ready |
| **Background Sync** | `periodicsync` rebuilds and re-uploads the 30-day notification schedule about once a day, so notifications keep coming even if the app isn't opened |
| **Offline Fallback** | The styled `404.html` is shown when a page isn't cached |
| **Back Button** | The Android back button closes the open sheet or dialog instead of leaving the page |
| **Cross-Platform** | Android (install from Chrome), iOS (Safari "Add to Home Screen"), desktop (Chrome / Edge / Firefox) |
| **Google Play** | Available as a Trusted Web Activity (TWA) on [Google Play](https://play.google.com/store/apps/details?id=io.github.solimananas.twa) |

---

## Push Notification System

The app has a production-grade push notification system built on the **Web Push API (RFC 8291 / 8188)** with end-to-end encryption.

### Architecture

```
Client (notifications.js + schedule-builder.js + adhan.js)
    │  POST /subscribe {subscription, schedule[30 days], tzOffset}
    ▼
Cloudflare KV ◄── Cloudflare Worker (cron * * * * *)
                     │  dispatchDue() — sends what has come due
                     ▼
               Push Service → Device Notification
```

- **Client-side**: `js/schedule-builder.js` builds a 30-day schedule from prayer times computed on the device with Adhan.js, and `js/notifications.js` uploads it each time the app opens; the service worker refreshes it about once a day
- **Server-side**: the Cloudflare Worker (`server/cloudflare.js`) keeps subscriptions in KV and runs every minute, sending only the events that are due
- **Once only**: each record keeps a `lastDispatch` cursor; events more than 15 minutes late (after an outage) are skipped
- **No prayer-time maths on the server**: it only delivers what the client computed
- **Guarded**: only real browser push services are accepted as endpoints, events are validated and capped, unused subscriptions expire, and the adhan is sent with high urgency
- **No duplicates**: while push is active, the in-app scheduler leaves these notifications to the server

### Notification Types

| Type | Timing | Description |
|---|---|---|
| Adhan | At each prayer time | Not silenced by quiet hours, so Fajr is never missed |
| Before the prayer | 10 min before (default) | Prepare for the next prayer |
| Morning Adhkar | 6:00 AM | Opens the morning adhkar |
| Evening Adhkar | 4:00 PM | Opens the evening adhkar |
| Surah Al-Kahf | Friday, 7:00 AM | Opens Surah al-Kahf |
| Streak | From 8:00 PM | In-app reminder when the app hasn't been opened that day |
| Quiet Hours | 11 PM – 5 AM (default) | Silences everything except the adhan |

---

## Internationalization

The app uses a custom i18n engine (`js/i18n.js`) with dynamic locale imports, supporting **5 languages** at full key parity:

| Language | Code | Direction | Status |
|---|---|---|---|
| العربية | `ar` | RTL | ✅ 2,100+ keys |
| English | `en` | LTR | ✅ 2,100+ keys |
| Türkçe | `tr` | LTR | ✅ 2,100+ keys |
| کوردی (Sorani) | `ckb` | RTL | ✅ 2,100+ keys |
| اردو | `ur` | RTL | ✅ 2,100+ keys |

CI checks that all 5 locales have **identical key sets** and that no key is defined twice. The language choice is saved in `localStorage`, and right-to-left languages switch the page direction. The Quran and the classical mutun stay in Arabic; the interface around them follows the app language.

---

## Performance

| Optimization | Detail |
|---|---|
| **WebP Images** | Backgrounds, icons, stickers, reciter photos and book covers are WebP — lossless where quality matters |
| **Service Worker Precache** | ~29 MB; recitations, translations, books and the speech model are downloaded only when asked for |
| **Audio Cache Eviction** | FIFO eviction with a 120-file cap keeps the recitation cache from growing without limit |
| **Font Loading** | Self-hosted fonts with `font-display: swap`; the extra reading fonts declare `unicode-range` and load only when chosen |
| **CSS Custom Properties** | Theme tokens as CSS variables switch themes instantly; the saved theme is applied before the first paint |
| **Partial Downloads** | «خاطرة» fetches only the seconds it needs from a surah's MP3 (byte ranges) |
| **Fast Video Export** | Long videos draw the static layers once and encode faster than real time with WebCodecs |
| **Lazy Module Loading** | Mushaf modules are loaded on demand; i18n dictionaries are imported dynamically |
| **Notch Support** | `env(safe-area-inset-*)` for notched phones |

---

## Testing

```bash
npm test                          # Run all Playwright tests
npx playwright test --ui          # Open Playwright UI mode
npx playwright test -g "i18n"     # Run only tests whose title matches
npm run test:unit                 # Run Node.js unit tests
```

How the browser suite is set up (`playwright.config.js`):

- **Workers.** Four by default, because every worker shares one static server and more of them time out on a busy machine. Set `PW_WORKERS=n` to change it.
- **Retries.** A failed test is retried once. One that only passes on the retry is reported as *flaky*, so it is visible and not hidden. Treat a test that is flaky in several runs as a bug to fix.
- **Warm-up.** `tests/global-setup.js` loads the six heaviest pages once before the workers start, so the first tests of a run do not stall on a cold start (about a second).
- **A full run** is about 780 tests and takes about 5 minutes. Do not switch git branches while it runs: the tests read the files you check out.
- **Screenshots for this README:** `npm run screenshots -- --only=home,quran` regenerates just those pages (dark theme; phone 1442×2730, tablet 1640×2360). Regenerate only the pages whose look changed.

### CI Pipeline (GitHub Actions)

| Check | Description |
|---|---|
| **TypeScript** | `tsc --noEmit` — type correctness |
| **ESLint** | Correctness-only rules — errors block, warnings are advisory |
| **Vite Build** | The production build succeeds |
| **Precache Verification** | Every `STATIC_ASSETS` entry in `sw.js` resolves to a real file |
| **Reference Audit** | Every local `src` / `href` in the HTML resolves |
| **i18n Parity** | All 5 locales have identical key sets and no duplicate keys |
| **Quran Text** | 6,236 ayat, 114 surahs, their order and the SHA-256 checksum of `data/quran.json` |
| **Tasmee Twin Check** | The `.js` files match their `.ts` sources |
| **Unit Tests** | Tasmee matcher, Quran text source, khatma wird, own-recording split, «خاطرة» word timings |
| **Playwright (×2 shards)** | 700+ tests — every page, i18n, offline, audio, the video maker, stickers, tajweed, nahw, khatma, thabat, dialogs and touch targets |

`npm run verify` and `npm run test:unit` also run a few checks locally that CI doesn't: the QPC text, translations, tajweed and nahw data, and the video script tests.

---

## Deployment

### Frontend (GitHub Pages)

GitHub Pages serves the `main` branch as it is: the app is static files with relative paths, so the live site needs no build step (`.nojekyll` turns Jekyll off). CI still runs the Vite build to catch errors.

When a cached file changes, bump `CACHE_NAME` in `sw.js` (with a one-line note) so installed apps pick up the new version.

Live at: [solimananas.github.io/Tasbee7](https://solimananas.github.io/Tasbee7)

### Push Notification Server (Cloudflare Workers)

The push notification system runs as a Cloudflare Worker with KV storage and a per-minute cron trigger:

```bash
cd server
wrangler deploy
```

See [server/DEPLOY.md](server/DEPLOY.md) for full setup instructions including VAPID key generation and KV namespace creation.

### Radio Stream Proxy (Cloudflare Workers)

A small worker relays the one radio stream that needs CORS headers:

```bash
cd worker
wrangler deploy --config stream-wrangler.toml
```

---

## Roadmap

Based on the current codebase state and known gaps:

| Priority | Item | Status |
|---|---|---|
| 🎯 | **New audio page as the default** — it now has the classic page's features; still switched on from settings | In progress |
| 🎯 | **Remove unreachable legacy pages** and the duplicate `quran/` images (~414 MB) — see [docs/cleanup-candidates.md](docs/cleanup-candidates.md) | Planned |
| 🎯 | **Centralize inline CSS/JS** — extract from pages into external files for caching and CSP | Planned |
| 🎯 | **Content Security Policy** — tighten CSP as inline code is extracted | Planned |
| 📈 | **App-wide backup and restore** of the data kept on the device («ثبات» already exports its own) | Open |
| 📈 | **Enhanced accessibility** — axe-core sweep, ARIA labels, keyboard navigation everywhere | In progress |
| 📈 | **Fresh screenshots** — README, Google Play and manifest, after the redesign | Open |
| 📈 | **«الأكثر استماعاً»** — most-listened stats on the audio page; needs a small backend (see [docs/to-do/most-listened-stats.md](docs/to-do/most-listened-stats.md)) | Idea |
| 🔧 | **Font subsetting** — trim the bundled Arabic fonts | Deferred |
| 🔧 | **Repo size** — ~2.2 GB on GitHub, mostly mushaf page scans; consider Git LFS or external hosting | Open |
| 🔧 | **ESLint on HTML** — inline `<script>` blocks are not linted yet | Open |

---

## Credits & Attribution

The full list of sources and licences is in [ATTRIBUTION.md](ATTRIBUTION.md).

### Libraries & Frameworks

| Library | Purpose |
|---|---|
| [Vite](https://vitejs.dev/) | Build tool and dev server |
| [Playwright](https://playwright.dev/) | End-to-end testing |
| [Adhan.js](https://github.com/batoulapps/adhan-js) | Prayer time calculations |
| [HLS.js](https://github.com/video-dev/hls.js) | Live Quran radio streaming |
| [sql.js](https://sql.js.org/) | SQLite in the browser for tafsir and ayah coordinates |
| [ONNX Runtime Web](https://onnxruntime.ai/) | In-browser speech recognition for Tasmee |
| [mp4-muxer](https://github.com/Vanilagy/mp4-muxer) | MP4 files for the long-video export (MIT) |
| [ESLint](https://eslint.org/) | JavaScript linting |
| [TypeScript](https://www.typescriptlang.org/) | Type checking |

### Quran Speech Recognition Model

- **Model**: NVIDIA FastConformer Arabic CTC (quantized ONNX, uint8)
- **Base**: `nvidia/stt_ar_fastconformer_hybrid_large_pcd_v1.0`
- **License**: CC-BY-4.0
- **Source**: [yazinsai/offline-tarteel](https://github.com/yazinsai/offline-tarteel) — developed by [Yazin Insai](https://github.com/yazinsai)

### Quran Text & Translations

- Uthmani text from [Tanzil](https://tanzil.net) (via [alquran.cloud](https://alquran.cloud)), checksum-verified in CI
- King Fahd Complex QPC Hafs text from the [Quran.com](https://quran.com) API, verified letter for letter against it
- Translations from the [Tanzil Project](https://tanzil.net/trans/): Saheeh International, Diyanet İşleri, Muhammad Junagarhi, Burhan Muhammad-Amin and al-Tafsir al-Muyassar

### Audio Sources

- Quran recitations from [mp3quran.net](https://mp3quran.net), [way2quran.com](https://way2quran.com) (also the reciter photos) and [everyayah.com](https://everyayah.com)
- Word timings and recitations for «خاطرة» from the [Quran.com](https://quran.com) API
- Tajweed mutun recordings from «مكتبة قرآني» on [archive.org](https://archive.org)
- Live radio streams from Quran radio stations worldwide

### Books & Texts

- PDF books from «رسالة الحرمين» ([risala.prh.gov.sa](https://risala.prh.gov.sa))
- Tuhfat al-Atfal, al-Jazariyya and al-Ajurrumiyya checked against al-Maktaba al-Shamela editions (details in [ATTRIBUTION.md](ATTRIBUTION.md))
- Magnetic declination from the World Magnetic Model WMM2025 (NOAA NCEI / BGS, public domain)

### Fonts

- [Tajawal](https://fonts.google.com/specimen/Tajawal) — UI font (Arabic / Latin)
- KFGQPC Uthmanic Hafs — the mushaf script, in the text mushaf, takrar and the video maker
- [Amiri](https://fonts.google.com/specimen/Amiri), [Scheherazade New](https://fonts.google.com/specimen/Scheherazade+New), [Noto Naskh Arabic](https://fonts.google.com/noto/specimen/Noto+Naskh+Arabic) — Quran and reading text
- Aref Ruqaa, Changa, Cairo, Jomhuria, Gulzar — video maker faces; Almarai, El Messiri, IBM Plex Sans Arabic, Markazi Text — tajweed reading fonts (all SIL OFL 1.1)
- me_quran, qortoba, almushaf — additional mushaf script fonts

### Icons

- 3D picture icons for the home page
- Custom SVG icon set (120+ icons) designed for the app

---

## License

[MIT](license) © 2026 [Soliman Anas](https://github.com/SolimanAnas)

Built with ❤️ as Sadaqa Jariya (ongoing charity). If you find this app useful, please remember the developer and all contributors in your prayers.

<div align="center">

### <sub>"وَتَزَوَّدُوا فَإِنَّ خَيْرَ الزَّادِ التَّقْوَى"</sub>

</div>
