const CACHE_NAME = "zad-muslim-v330"; // v330: Umm al-Qura Ramadan Isha interval. v329: compact glass prayer timetable with direct settings. v328: compact home settings with a separate prayer settings panel. v327: shared glass choice sheets. v326: themed Adhan picker with mosque labels. v325: occasional optional Play Store review invitation. v324: prayer adjustments, Adhan choices and reminder timing with safe native fallbacks. v323: verified publisher book editions and concise source links. v321: compact settings and recoverable language selection; preserve saved books. v320: Hisn al-Muslim, the Forty Nawawi and the Forty Qudsi in the reader's own language, and a note with the English on request where no published translation was found. v319: the Haramain library shows the publisher's own editions in the reader's language, with the Arabic originals one tap away. v318: the meaning of the adhkar and ruqyah in the reader's own language, and corrected English meanings. v317: Malayalam and Persian interfaces and Quran translations. v316: Azkar reading dialogs. v315: persistent native full-Mushaf storage, keeping PWA fallback and saved downloads. v314: Hindi, Bengali, Indonesian, French and Spanish: five dictionaries, language badges, and the Devanagari and Bengali letters. v313: distinguish recitation openings from Quranic verses in all adhkar sets. v312: expand the full-surah audio catalog with ten reciters based on the MP3Quran provider catalog. v311: bind station names to their identities and synchronize radio JSON metadata. v310: keep radio and audio as top-level player hosts when switching, so Continue Reading preserves the selected player. v309: GPS through the Android app when it only has approximate location, and a Qibla warning close to the Kaaba. v308: Qibla explains when the phone's Location is off, continues once it is on, and offers a city. v307: audio widget accepts reciter photos with an apostrophe. v306: Android Back subscribes again after load, so a late Capacitor page reset cannot leave a page without a Back handler. v305: Quran exit confirmation before returning home. v304: slightly clearer dark home glass cards (12px blur). v303: ornamental midnight wallpaper and navy Mushaf picker. v302: Antique Gold sepia Quran continue-reading hero only. v301: Aurora Silk dark theme, shared responsive gradient and refreshed browser install metadata. v300: refreshed PWA installation and link previews; preserve saved full Hadith books. v299: unified settings, notifications and offline download appearance; opt-in full hadith downloads. v297: keep the scan anchored vertically when the floating Quran mini-player or header appears; allow manual scroll without automatic displacement. v296: Android native media session bridge; v295: keep the enlarged unframed Mushaf fit stable when audio controls or header visibility changes. v294: restore Cairo Quran Radio using the official live source and put Makkah first. v293: Android Back keeps audio and radio playing with the floating player, every time. v292: lock browser zoom on scanned Quran pages; only brown and green scans have bounded border zoom. v291: the Haramain reader scrolls continuously, zooms by pinch, resumes your page and has night pages. v290: compact audio and radio widgets with duration metadata. v289: saved Haramain PDFs open in the offline in-app reader. v288: Haramain books download from an R2 copy first, the publisher as fallback. v287: direct Haramain library shortcut on the home page. v286: all four safe-area edges and native release readiness. v285: consistent safe-area inset across routes and continuous-player frames. v284: native Android Audio and Radio launcher controls. v283: soften the sepia palette on both Quran audio layouts. v282: compact full-width book and learning headers with a theme-adaptive fade. v281: shorter Hadith library hero with a natural skyline crop. v280: Quran Radio stays below the Android status bar. v279: the Android app brings over data saved by its first version, and the prayer widget counts down to the next prayer. v278: tapping the prayer widget stays on the home page, and the tasbih widget credits the dhikr it counted. v277: the Android app no longer opens the «Alarms & reminders» settings by itself when prayer alerts are scheduled, and no longer shows the Google Play install banner. v276: handle native Android Back across every page. v275: refresh About, guide and app icon. v274: the home page no longer scrolls under the status bar, and neither do video maker, Thabat and the hadith pages. v273: PDF bookshelves and compact Haramain artwork. v272: Hadith library, reader and search headers. v271: refresh Quran Radio player, station browser and live indicators. v270: use the approved Text Quran artwork in the homepage picker. v269: illustrate both homepage Mushaf choices and show the web build in Settings and About. v268: cache illustrated reader versions icons and refresh the home backgrounds and large landscape layout. v267: refresh notification settings and the Quran reader menus, including offline controls and verse bookmarks. v266: unify the Surah and Juz pickers and cache the approved non-commercial typography. v264: turning a Madina 1441 or Tajweed page no longer shows the next page lower and then jumps it up. v263: the Android app plays the whole adhan (new notification channel). v262: in the Android app the notifications page offers Android's «Alarms & reminders» setting when alerts could be delayed. v261: in the Android app the phone schedules prayer, azkar and Kahf alerts itself (js/native-notifications.js), so they arrive with the app closed. v260: the post-prayer adhkar and sleep adhkar pages start below the status bar and notch on edge-to-edge screens. v259: in the Play app a refused notification permission points to the Android switch and the relaunch step. v258: swipe to turn pages inside Tasmee. v257: the speech model download can be cancelled, a failed one offers a retry and an unloadable worker gets a plain message. v256: Tasmee explains the microphone before the first request and offers retry or reading on if it is refused. v255: refresh the notifications page with improved text and card contrast. v254: refresh cached app files after Tasmee and landscape layout fixes. v253: audio and radio landscape players fit without scrolling at 740x360 and 800x480; video maker header title has room for Arabic descenders. v252: Tasmee — the speech model sheet says «تجهيز التسميع الذكي» with the download size and a «لاحقًا» button when opened from Tasmee (it still reads «التعرف على الآية» from the microphone button). v251: Tasmee dashboard and review — the header clears the status bar on edge-to-edge screens (Android 16). v250: notifications — no prayer alerts, adhan or placeholder times until a location is chosen (no more Cairo times). v249: service worker — only deletes its own zad-muslim-* caches, never other apps' caches on the shared github.io origin. v248: Tasmee — show the full numbered surah name in the compact header. v247: adhan — assets/azan.mp3 plays at prayer time while the app is open and when a prayer notification is tapped within 10 minutes, with a stop bar and an «الأذان عند دخول الوقت» switch (on by default). v246: notifications — a one-time offer on the home page to allow them, the check card only for the developer (?debug=1 or a long press on the title), plain text in the «times updated» and «location updated» windows, a mosque outline as the small notification icon (was a white square), the test notification titled like the other alerts. v245: notifications — the app's own service worker on a shared site, a permission prompt in the Google Play app, a check card and a closed-app test. v244: Tasmee — a slow reciter no longer loses the place (no run of false mistakes when it catches up), a word said wrongly is named as such and a word said again correctly is marked fixed, a mistake can be dismissed from the list, faster word reveal, and soft vibration and taps (no music) with an on, vibrate-only and off switch. v243: Tasmee picker uses the in-app confirmation. v242: Tasmee in-place pickers and a stable Mushaf layout while listening. v241: Tasmee — guard against false progress from unrelated recitation. v240: Tasmee listening indicator and compact Mushaf links. v239: home — the thin «تسميع القرآن» banner (about 40 px tall) is back at the end of «القرآن والتلاوة», in each theme's own colours (purple: violet, light: sky blue, sepia: honey, black: dark glass with an emerald edge) with the mic on a soft round chip. v238: tasmee header — recitation timer in place of the second mistakes count. tasmee page — bolder Quran text (a thin stroke in each word's own colour). v237: shorter live Tasmee windows. v236: tasmee record bar — one thin bar of labelled buttons: ابدأ / توقّف مؤقت / استئناف, أعِد, أظهر / أخفِ, and الأخطاء with its count (opens the mistakes list); more room for the page text, and the lines spread out to fill the page height. v235: tasmee page — Quran marks drawn from the QPC text (no black dotted circles), text sized to the page width with closer lines, and the mistakes count opens a list that points to each word. v234: tasmee — live following matches letter by letter around the pointer (a misheard word no longer stops it, a skip counts once two windows agree, words that slid out of the window are not mistakes) and listens back to back on a 5 s window (was a 1.5 s timer that dropped busy ticks, 7 s window);  v233: SEO — search-friendly robots.txt and sitemap, crawlable section links on home, WebSite and WebApplication structured data, twitter card tags;  v232: home — the 21 card icons and the azkar sheet tiles re-cut from the new glossy 25-icon sheet (icons/home/source/home-icons-sheet.webp, scripts/cut-home-icons.py), 256 px; the purple theme is back on the bubble background (images/Background-dark.webp) under the frosted cards; «تسميع القرآن» is hidden from home (it stays in the mushaf); the bottom bar keeps its line icons;  v231: home — refined glass look: vibrant mesh background in the purple theme (no image), frosted cards and bottom bar, 3 cards per row by default with larger icons (the 2-per-row list stays in the switcher), four sections (القرآن والتلاوة، الأذكار والأدعية، الحديث وعلومه، أدوات وخدمات), «تسميع القرآن» as a wide banner card with a gold microphone icon, bottom bar القرآن، المسبحة، الأذكار (a small azkar sheet), إنجازاتي، الإعدادات (اللغة stays in settings, the prayer card opens the times), red «جديد» badges replaced by a gold dot on تسميع until first opened, natural Arabic «منذ …» times on the continue-reading card (its «لا تهجر القرآن» label kept), dark status bar, the saved city shown in the app language (Dubai → دبي), a clearer mushaf picker (two rows with hints and a remember switch) and a settings row to change or clear the saved choice;  v230: home — «تسميع» card (icons/home/tasmee.webp) opens the mushaf straight into tasmee (pages/quran.html?tasmee=1);  v229: tasmee — live following: finds where the reciter is on the page, turns pages while reciting, highlights the last recited word, no false mistakes from repeated words in the listening window;  v228: tasmee — exact download size of the Quran speech model;  v227: tasmee — Quran-tuned speech model first, word-by-word final result, saved model loads on open;  v226: compact Mushaf download confirmation;  v224: fit image mushaf above its original decorative page number;  v223: home — the light sweep on the prayer and Quran cards passes three times each time home is shown (opened, or back from another page or app), then rests, and is paused while a sheet or window is open over it; the prayer-times arrows and the exit prompt pulse three times per opening, then stay still; v222: home — closed dialogs and sheets are hidden, not just transparent, and their endless animations run only while open (every frame re-blurred the whole screen); continuous player — the player page under a page shown in the frame is hidden with its animations and transitions paused while covered (the audio plays on); v221: video maker — «توقيت النصوص»: own words timed to the recitation (tap along, on the ayat, or evenly); v220: continuous player — the "leave" entry waits until no sheet or dialog holds history (closing the full player right after a surah started no longer opened home in the frame); v219: qibla — direction maths in js/qibla-core.js (an upright iPhone no longer reads the flipped compass, city-level location that follows moves, low-accuracy hint), the 2D compass no longer widens the page; notifications status and location lines no longer overwritten by the i18n pass; «التسميع» spelling; v218: audio — duplicate reciters merged (stars, last track, favourites and saved downloads follow), photos for Yahya Hawwa and Mohammed Al-Abdullah, two-column audio-new on tablets and car screens; v217: audio-new — stays on the visible screen (fixed shell, no vh), continuous playback with the floating player, full settings, sleep timer, favourite surahs, download, five languages; offline sheet styles shared in css/audio-offline.css; v216: audio-new — header and reciter card stay fixed, the surah list scrolls in its own window with fading edges, the photo and name open the reciter list, round surah numbers; v215: audio — new version of the audio page (pages/audio-new.html), switched on and off from the settings of either page; reciter order and stars shared in js/reciter-prefs.js; v214: audio — star favourite reciters (first in the reciter list, 8 starred by default), 25 reciters moved after Al-Banna, new reciter Abdul Rahman Musaad; v213: audio — new reciter Omar Diaa al-Din (51 surahs), Ahmed Nasr shown as «أحمد نصر» in the reciter button and without «(تلاوات)» in the player (reciter shortName); v212: audio — Ahmed Abdel Razeq Nasr: four «ما تيسر» tracks (Al-Hajj, Al-Qasas, Al-Ahzab, Al-Hashr); v211: audio — Al-Fatiha of Ahmed Abdel Razeq Nasr is its own 44 s file (assets/media/reciters/ahmed-nasr-001.mp3), not the Al-Anfal-length original; v210: audio — Ahmed Abdel Razeq Nasr keeps only his own 61 surahs; v209: audio — Ahmed Abdel Razeq Nasr named «تلاوات» as on way2quran, not a mushaf; v208: audio — new reciter Ahmed Abdel Razeq Nasr (json/audio-02.json, images/reciters/ahmed-nasr.webp); v207: the app's own confirmation and message windows (js/app-dialog.js) in place of the browser's confirm() / alert(), on every page; v206: video maker — videos in the slideshow play smoothly on phones (read whole, at most 3 decoders, rewound before their turn); v205: video maker — «ترجمة الآيات» under the ayat (data/translations, cached like the Quran reader); v204: video maker — «ألوان الفيديو» (12 looks + brightness, contrast, saturation, warmth, fade, vignette; no dark tint), videos in «عدة صور ومقاطع», mini preview above the tab bar; v203: video maker — «عرض الآية» (Shorts ayat line by line / word by word, as recited), text height slider, mini preview floats where it is dragged; v202: video maker — project in ⚙ Settings (new / open / save), «التكرار العكسي للفيديو», no play on a tap of the preview, sticker «apply to all», your own stickers from the device (js/video-stickers.js, IndexedDB vm-user-stickers), × shrinks the mini preview to a button (it was lost for the visit), header «فيديو الآيات» fits between its buttons, every sticker described in the AI template; v201: video maker — seek bar under the preview, undo / redo, line spacing, text at the top / middle / bottom, stickers standing on the bottom edge, sticker resize from both corners + × + «حتى», folding sticker picker, mini preview setting; v200: video maker UI/UX audit — filled controls and green text at 4.5:1, 44 px touch targets, no text under 12 px, «خاطرة» word gaps right once a face loads, «نصّان»; v199: video maker — video scripts (js/video-script.js: upload / paste / export, a template with instructions for an AI, fonts and sizes per line, stickers by number or with a line of text), the sticker pack as a ZIP (js/zip-store.js), «آيات» as the sound under own words, a floating mini preview; v198: video maker — stickers show from / to a second with an effect (pop, fade, slide, zoom, float), a high-resolution pack of 10 first in the picker (images/stickers/h01..h10), the text moved by holding and dragging on the preview; v197: video maker — character stickers (39, images/stickers/), «خاطرة» shows the whole line with the recited word lit, «ضبط توقيت الصوت»; v196: video maker — «خاطرة» tab: the recitation word by word (js/khatira.js, word timings from quran.com), bold faces Amiri / Scheherazade New / Noto Naskh / Aref Ruqaa / Changa / Cairo / Jomhuria / Gulzar, and fonts from the device; v195: video maker — pro timing sheet: speech-band split, boundaries to check, undo/redo, snapping, slower playback; v194: video maker — the settings as four section tabs (الآيات · الصوت · المظهر · النص); v193: video maker — no flash at the background video's loop point (the last frame is held while it jumps back); v192: video maker — your own recording + editable reciter name, in-app recorder with teleprompter, audio effects, guided timing sheet (fixing one ayah syncs the ones after it), forward-and-back background loop (setting, off by default), sheets as keyboard dialogs; v191: video maker — a late Shorts length result no longer overwrites the long tab's estimate; v190: video maker long tab — app logo in the lower right corner with an outer glow in each template's colour; v188: video maker — 10 painted TV templates (images/tv-maker/backgrounds/, full quality), dark ayah text on pale ones, glow & shadow colour option; v187: video maker «فيديو طويل» tab — 16:9 TV templates, whole surahs, fast WebCodecs export (js/video-maker-long.js, js/tv-templates.js, js/vendor/mp4-muxer.js); v186: video maker text effect option (stroke + glow default); v185: video maker: no full-frame dimming over the background, text panel opacity 0.5; v184: «تعلم النحو» on the home grid (icons/home/nahw.webp) instead of the settings menu; الأربعون القدسية: ترجمة دينيس جونسون-ديفيز; audio: language button moved to the settings sheet, one animated theme button in the header (pills removed from settings); home: «تعلم النحو» in «أدوات ومواقيت» after موسوعة الحديث, a lone last card is centred (مركز التحميل); v183: «تعلم النحو خطوة خطوة» (pages/nahw-kids.html) — تسعة مستويات، 51 درسًا مع تمارين واختبارات؛ رابط الإعدادات يفتحها; v182: «تعلم النحو» (pages/nahw.html) — المقدمة الآجرومية مشكولة مع شرح مبسّط لكل فقرة; v181: video maker — the video's length under the reciter (and in the chip under the preview), worked out from the real recordings after each change; v180: masbaha — «الأكثر استخدامًا» is سبحان الله، الحمد لله، الله أكبر، لا إله إلا الله (الله أكبر moved up from «التهليل والتكبير», in the picker and in the meanings sheet); v178: merge of the tajweed settings (v174 below) with v175–v176; v176: download center — «تحميل كتب PDF»: كتب رسالة الحرمين (pages/books.html, js/books.js, data/books/risala.json: 19 books chosen from risala.prh.gov.sa with author, summary, pages, size; read, or download — kept in quran-offline-books-v1 and handed to the device's downloads — and read offline; save all; covers in images/books); v175: الأربعون النووية، القدسية، حصن المسلم، بستان الدعاء — the title card on the gold-framed arch with a mosque at dusk (the «تعلم التجويد» picture in three bands, images/book-hero-{top,mid,bot}.webp: arch and scene at their own proportions, the plain sky between stretched to the content, so it never distorts); v174: «تعلم التجويد» — settings: the matn font (Amiri, Scheherazade, Noto Naskh, Markazi, El Messiri, IBM Plex, Cairo, Almarai, Tajawal) and the sharh font, each with its size, live preview, al-Dabba's notes open, follow the playing bayt (fonts/extra: woff2, SIL OFL, fetched only when chosen, css/tajweed-fonts.css); v173: «تعلم التجويد» — the matn card on a gold-framed arch with a mosque at dusk (images/tajweed-hero.webp), the sharh note under it; v172: «الختمة» — its own page (pages/khatma.html, js/khatma.js) on the ثبات wird (js/wird-core.js): start a khatma (days or pages a day, from al-Fatiha or the mushaf page), today's wird with record / undo / make-up, the goal and pace, stats, last 14 days and 12 weeks, an offer to record pages read past the wird in the mushaf, the rest of the app's activity; the home card, the mushaf's wird link and ثبات lead to it; home «إنجازاتي» — a chart of tasbeeh / adhkar / Qur'an pages over 7 days, 30 days or everything (by month), the period's totals, all-time totals, the khatma (js/achievements.js); tajweed — preferred readers first (saved by id), no initials, the app icon on the lock screen, the new card icon; v171: «تعلم التجويد» — the recordings stream straight from archive.org (no longer through the SW: opaque, uncached, re-redirected on every seek), «حفظ على الجهاز» per reciter (quran-offline-tajweed-v1, played from a blob: URL, offline, instant seeking), play() inside the tap (iOS), automatic retries, loading spinner and slow-connection hint, new player (reciter sheet with duration / size / saved, repeat and speed chips, ±10 s on the Jazariyya, progress inside the playing bayt, lock-screen controls), «تابع من البيت», chapter chip follows the reading, «التسجيل الصوتي» instead of «التلاوة»; v170: «تعلم التجويد» (pages/tajweed.html): تحفة الأطفال (طبعة الضباع) والجزرية (qiraat-api) مع شرح مبسّط لكل بيت، وتلاوة التحفة بيتًا بيتًا بأصوات 15 قارئًا، والجزرية كاملة بأصوات 9؛ الصفحة الرئيسية: الختمة في «القرآن والتلاوة»، ومركز التحميل في «أدوات ومواقيت» بدل مواعيد الصلاة (وهي في الشريط السفلي); v169: home — new section «الختمة والتحميل»: the khatma (opens the ثبات wird, or its form) and a download center (app + mushaf offline, a full recitation via audio.html?download=1, the translation for the app language, storage used), new icons icons/home/khatma.webp and downloads.webp; v168: khatma planner — a goal for the khatma in the ثبات wird (7–60 days or any number; the daily wird follows it and adjusts when ahead or behind, pages per prayer, renewed after each khatma; js/wird-core.js shared with the mushaf), and the text mushaf opened on the wird shows today's range, counts its pages and records it; v167: video maker — the user's own pictures and videos as backgrounds (kept on the device in IndexedDB, pictures re-encoded upright without metadata, videos up to 80 MB, up to 12, delete button, usable in slideshows); v166: text mushaf — offline translations from Tanzil (data/translations: en.sahih, tr.diyanet, ur.junagarhi, ku.asan, ar.muyassar; fetched on first use, kept in quran-offline-translations-v1), one per app language by default, translation under every ayah (reading mode), ayah menu shows the chosen one with its translator; v165: text mushaf — offline search (local verified text, common spellings find Uthmani ones), recitation repeat (ayah ×n / page) + speed + previous/next + now-playing line + lock-screen metadata, share an ayah as an image card or open it in the video maker (?s=&a=), the whole page in the app language (qt_* keys in ar/en/tr/ur/ckb, incl. quran-common.js and the tasmee engine), language row in settings; v164: text mushaf — offline Madinah font uses the local QPC Hafs text (data/quran-qpc.json, letter-checked; the Tanzil text drew dotted circles), pause marks stay on their word (no &nbsp; + span), pinch / ctrl+wheel resize the text instead of zooming the page; v163: takrar — ayah text in the mushaf font (fonts/uthmani-colored.ttf) with its QPC Hafs text (data/quran-qpc.json) and ayah medallion, Amiri + quran.json as fallback; v162: video maker — ayat drawn in the mushaf font (fonts/uthmani-colored.ttf) with its QPC Hafs text (data/quran-qpc.json, verified against data/quran.json), the mushaf ayah medallions; v161: video maker — 🔎 search the Quran to pick the ayah; v160: home — prayer card ~12 % shorter (94 rows of open water taken out of images/prayer-frame-*.webp, now 1200 × 536; the times start at the waterline, tighter chips, no gap under the header), light and dark tiles 7 % more opaque with a finer shadow; v159: v159: home — glass cards in every theme (light: white glass / sky-blue accent, purple: indigo glass / violet, sepia: cream glass / gold, black: faint white glass / emerald), no blur and no wash so the background stays as it is, shorter cards (58 px list, 80 px 4-per-row, 40 / 36 px icons), matching glass nav bar per theme; v158: v158: home, sepia — glass cards: a pale wash over the bokeh, frosted cream glass cards with a bright edge and soft shadow, gold gradient accents (section bars, layout switch, upcoming-prayer pill), matching glass nav bar, solid surfaces when reduced transparency is requested; v157: v157: home — floating pill bottom navigation (rounded bar with a soft shadow, a tinted pill that slides to the tab whose panel is open, muted inactive tabs, theme colours for light / purple / sepia / black, RTL and LTR), nav icons in one 24 px box with optical balance (translate scaled down, bars scaled up); the 18 card icons re-cut from the source sheet and optically balanced (outline size and painted mass), shown at 44 px; new sepia background (golden bokeh, images/background-sepia.*); v156: v156: home — the feature cards show the 3D icons on their own (no tile box; icons/home/*.webp, one set for every theme); the accent follows the theme: sky blue (light), violet (dark), gold-bronze (sepia), emerald (plain-dark) for the section bars, layout switch and upcoming-prayer pill; the full Tajawal family (regular + bold) instead of the bold-only face, a type scale (17 / 14 / 11 px) and one grid rhythm (cards 64 px / 92 px high, 10 px gaps, 20 px between sections); v155: home — the feature cards use 3D picture tiles (icons/home/<theme>/*.webp: sky blue for light, purple for dark, caramel for sepia, emerald for plain-dark) in place of the outline SVGs, all tiles the same size, swapped with the theme; v154: audio and radio — the layout button only on big screens (foldables, tablets, car head units, computers), not on regular phones; v153: audio and radio — a header button switches between the wide and the vertical layout (it turns the screen where the app may, or switches in place when the screen is wide enough, e.g. an unfolded foldable held upright; remembered in playerLayout, set before the first paint); the seek bar paints played / buffered on its track (the taller landscape slider showed a grey block); audio wide layout: the seek bar runs along the bottom of the player, under both columns; v152: audio and radio on wide landscape screens (car head units 800×480 to 1920×720, tablets, phones sideways) — one screen with no scrolling: the player card in two columns with a line between (the title and big controls on the reading side, the art beside them, the reciter under it), the pickers in one row, repeat / download / favourite / shuffle / speed as one segmented bar, the title wrapping instead of scrolling, lists as a centred panel; refined: balanced columns, larger art, a stronger title (the reciter / category secondary), the transport and the lighter secondary bar set apart, alike pickers (an icon tile, label and value, a chevron), radio's live indicator above the station name; the shuffle icon redrawn as 🔀 (two arrows swapping lanes) on the audio pages; v151: home — the prayer times card is a framed picture (gold frame with an arch, minarets and a lake scene: night, day, golden hour; images/prayer-frame-{dark,light,sepia}.webp) in place of the SVG arch and outline (images/prayer-scene*.webp removed); drawn in three bands so it never distorts, the times on the water; v149: home — the saved theme and reading direction are set in <head> before the first paint (the page showed the dark default, right-to-left, until the load event and then switched), the prayer card's arch drawn right after its markup (it showed as a plain rectangle until the scripts at the end of the page had loaded); the same early theme and direction on azkar, radio, audio, audio-download, audio2, audio3, about, howto and privacy (each with its own rule; they showed their default theme until the load event); v148: radio — live Holy Quran Radio from Cairo (radiojar) first in the station list; the old «القاهرة» entry was Mustafa Ismail's stream: now «إذاعة مصطفى إسماعيل» at #5 (the duplicate further down removed); radiojar streams bypass the SW; adhkar — the «1 من 31» badge opens a list of the whole set to jump to any dhikr (done ✓, part-way n/N, repeats ×N; the current one highlighted); the translate button moved from the adhkar header into Settings (first row), the Settings ✕ at the far edge; adhkar auto-fit — a button on the card (and a switch in Settings) sizes the text so the whole dhikr fits the card (short ones up to 40 px, long ones down to 16), refits when the card changes size; sizing by hand turns it off; smallest size 22 → 16 px; v147: adhkar — the top bar sits below the status bar / notch (safe-area inset instead of a fixed 30 px on iOS), the page keeps clear of the bottom buttons whatever their real height (gesture bar / home indicator, mini player): the counter ring no longer runs under «تلقائي», A-/A+ have their own strip at the top of the card (the text no longer scrolls under them), English shows Previous on the left and Next on the right; v146: masbaha — «الأكثر استخدامًا» (سبحان الله، الحمد لله، لا إله إلا الله) at the top of the picker, add your own dhikr from the picker, the bookmark beside «تغيير الذكر» (it covered the text), a meaning with its source for every dhikr, ﷺ drawn with Amiri where Tajawal lacks it; v145: masbaha — ring fills clockwise as a thick arc with a knob (no bead dots); the dhikr in a gold cartouche (drawn to size) with previous / next arrows, swipe and a favourites bookmark (favourites first in the picker); frosted patterned disc in the ring; the lake-and-mosques scene in every theme (images/masbaha-scene-{light,dark,sepia}.webp: dusk, night, golden); tasbih mark and ornament on the title; leaf icon for power saving; the virtue title as a tab on the card; v144: masbaha redesign — the dhikr shown in full above the counter (tap to change), a 33-bead misbaha ring with the imam bead and rounds, the whole counter area counts a tap, labelled actions (undo, target, reset, power saving), a target sheet (3 / 7 / 10 / 33 / 99 / 100 / 1000 or any number), the virtue with its source on its own line, keyboard counting and screen-reader announcements, settings regrouped (statistics most-said first, folded); undo also corrects the weekly stats (DhikrStats.untap); v143: masbaha — power-saving mode: the exit ring appears under the finger only on a held press (grows, turns red), a held or exiting press no longer counts; the virtue card sits higher above the bottom edge; top bar and toast kept 14 px below the notch / status bar; v142: masbaha — light, dark and sepia themes (follows the app theme, selector in settings), dhikr picker as a searchable grouped sheet like the other menus, 8 more adhkar with their virtue and source, settings restyled like the other pages; v141: audio — saved mark is a floppy disk, shown on saved surahs too (was «محفوظ» text there); v140: audio — a saved recitation opens from «المصاحف المحفوظة» at its surah list, saved reciters listed first with a small download-done mark; v139: home — shorter prayer times card (201 → 165 px: lower arch, mosque gap and chip padding trimmed); v138: app icon — navy version: gold arch, lantern and open Quran under a blue sky with a mosque (all icon sizes, maskable on solid navy, full-bleed apple-touch-icon); v136: new light app icon — gold arch, lantern and open Quran on a sky background (icons/icon-192.png, icon_512.png, icon_1024.png, icon-512-maskable.png, new icons/apple-touch-icon.png: full-bleed for iOS); v135: home — continue-reading card redesigned on an arch, lantern and Quran picture per theme (night blue, sky, honey; images/quran-hero-{dark,light,sepia}[-ltr].webp), no arrow button (the whole card opens the mushaf), the home page no longer pinch-zooms on touch screens; v134: home — greeting header removed (prayer card at the top), shorter Quran card, one light sweep shared by both cards, clearer sepia bottom bar, Quran-and-lantern picture on the continue-reading card (images/quran-hero-*.webp); v133: home — prayer times card redesigned as an arched night scene with a mosque (images/prayer-scene*.webp: night for dark themes, day for light, golden hour for sepia); v132: full-mushaf download — card on the player under the selectors, short surahs first, a progress bar per surah, overall progress by size; v131: audio — «تحميل المصحف كاملاً»: a whole recitation saved for offline listening (js/audio-offline.js, cache quran-audio-offline-v1, never trimmed); v130: adhkar — no page pinch-zoom on touch screens again (pinching the dhikr card still resizes its text); v129: audio seek bar back to its thin 5 px look; v128: accessibility — 44 px tap areas on the mushaf, text mushaf, takrar, audio and adhkar controls (no visual change), tappable divs reachable by keyboard and screen readers (js/tap-a11y.js), visible keyboard focus (css/a11y.css), names for unnamed buttons, pinch zoom re-enabled on adhkar; v127: Quran text integrity — the text mushaf is laid out from the app's own verified text and page map (js/quran-text-source.js, data/quran-pages.json): fetched text is shown only when its letters match ayah by ayah, and the page reads with no connection; search/tafsir show remote text as text; tafsir opens offline; data/quran.json checksum-gated in CI; v126: offline — sql.js bundled (js/vendor/, the mushaf no longer needs a CDN), played/bundled audio really cached and served with byte ranges (seeking + iOS offline), precache in parallel batches, tafsir books + bundled audio in «download all», every page registers the SW and shows an offline notice (js/net-status.js), pages cached once regardless of ?query; v125: audio — «المصحف الجديد» (Minshawi) served per surah from mp3quran (GitHub release tracks often timed out) and listed after the murattal; new reciter محمد عبادة; reciter photos as album art (images/reciters/, also on the lock screen and the island, default art as fallback); 217 tracks that silently played another reciter (mp3quran redirects missing files to Minshawi) and 10 cut-off files hidden via `missing`; v124: ثبات — ورد القرآن journeys (daily pages, opens the mushaf at the page, khatma progress, 4-week calendar, make-up for a missed day), sprouts as growth (7 stages, milestone track with the plant of each milestone), «تجاوزت هذه اللحظة» after the ten minutes, new high-quality covers (images/thabat/covers: 1200px banners + 256px thumbnails, new artwork first); surah names shown in the UI font without the Uthmani sukun «ۡ» or the wasla (Tajawal has no glyph for either: they showed as boxes) in ثبات and the mushaf recitation messages; v123: ثبات — long journey names no longer widen the page (the whole page slid sideways on phones), counters in Western digits (Tajawal draws «٠» as a diamond), banner text readable in every theme, new journeys count hours/minutes, hours shown when a milestone is under two days away, library shows 4 then «عرض الكل»; v122: «ثبات» — private journeys of repentance and steadfastness (pages/thabat.html, js/thabat.js, js/thabat-content.js, images/thabat/), card on the home page; v121: azkar — «فضل الذكر» under each dhikr instead of takhreej/grading, taller card + smaller ring, A-/A+ zoom buttons, counts kept for the day with per-dhikr reset and "reset all", prev/next disabled at the ends; v120: azkar grading label shows the strongest ruling (حسن/صحيح), weak fadail ones «يؤخذ بالضعيف في الفضائل»; continuous player survives a host reload (refresh re-shows the framed page, back walks the visited pages instead of sticking on the player); book pages (Nawawi, Qudsi, Hisn, Duaa) menus, player and labels follow the app language (hb_* keys); v119: hadith encyclopedia — 75 corrupted characters repaired in the six books, empty entries hidden, Prophet's words / chain styled, Nawawi & Qudsi open their own pages; v118: بستان الدعاء rebuilt from «الدعاء من الكتاب والسنة» on the book design (assets/duaa-book.json, author's takhreej); honorific ligatures spelled out in hisn/azkar notes; v117: azkar — source, takhreej and grading for every dhikr (azkar.json, salah.json, sleeping-zikr.json) shown under the text; v116: حصن المسلم on the new book design (pages/hisn.html + assets/hisn-matn.json: author's takhreej for all 267, repeat counters, official per-chapter/per-dhikr audio); v115: الأربعون القدسية page (pages/qudsi.html, reviewed text + grading); Nawawi page split into shared css/hadith-book.css + js/hadith-book.js; v114: Nawawi filter chips and share-card audio toggle use SVG icons (no emoji-range characters); v113: Nawawi audio player — compact card, collapsible to a pill; v112: share-card videos can carry a recitation track (Nawawi hadith audio), text timed to it; v111: hadith encyclopedia — corrected An-Nawawi Forty text and takhreej (assets/hadith/nawawi40.json); v110: Nawawi page — corrected takhreej + wording (assets/hadith/nawawi40-matn.json), Prophet's words highlighted, per-hadith recitation player (repeat, auto-next, speed); v109: dedicated An-Nawawi Forty page (pages/nawawi.html: memorization mode, favourites, image/text sharing), prayer cards drop the "next" badge, share card back press no longer closes the modal underneath; v108: home prayer cards (five prayers, upcoming highlighted), sepia secondary text readable; v107: form controls inherit the app font (css/fonts.css), azkar page zoom off again; v106: notifications — 30-day push schedule (Play/TWA has no periodic sync), Play-app guidance when notifications are blocked; v105: audit fixes — Asr (Hanafi/standard) setting, pinch-zoom re-enabled on all pages, quran-text search escaping + API text rendered as text; v104: weekly dhikr stats card (js/dhikr-stats.js: dated history of masbaha/azkar/Quran counters, shared via ShareCard); v103: hadith image cards + silent video export for all share cards (hadith, hisn, duaa, azkar); v102: duaa/dhikr image cards (js/share-card.js) on hisn, duaa and azkar; v101: qibla corrects magnetic→true north (js/wmm.js, WMM2025) and reads the top edge, not the camera, in the 2D compass; v100: all pages load Tajawal + Amiri from bundled fonts via css/fonts.css (no Google Fonts); v99: azkar.html loads Amiri from the bundled fonts/Amiri.ttf (was Google-Fonts-only, fell back to a system font); v98: video maker self-heals a stale cached script (multi-picture switch did nothing with old video-maker.js); v97: video maker multi-picture slideshow (pan/zoom per picture, crossfades on ayah changes); v96: new dark-theme background (images/Background-dark.webp, now used by index.html too); v95: audio island drag-to-dismiss (drop on the bottom ✕ to stop and hide the floating player); v94: video maker "✦ Popular" quick-pick sheet (js/popular-ayat.js); v93: video maker exports a regular fast-start MP4 (MediaRecorder fragmented MP4 showed ~3 s in galleries/WhatsApp); v92: video maker redesign (numbered step cards, searchable surah/reciter sheets, steppers, switches, full-screen preview, Scheherazade canvas font, share caption); v91: ayah video maker (pages/video-maker.html — canvas + MediaRecorder status clips); v90: offline download runs in the page via CacheStorage (fixes wrapped PWA/TWA where the SW message path failed), keeps sw.js as single source for assets + cache name; v89: radio station selector card restored below the player (no pill), page padding trimmed so it still fits without scrolling; v88: radio player fits one screen (art scales with height, stations pill), tap art to pause motion, station title no longer overwritten by late i18n; v87: Sharjah radio via audio-only AAC (itworkscdn) with HLS fallbacks, per-station stream candidates, itworkscdn streams bypass the SW; v86: radio.html UX overhaul (categories, auto-reconnect with host fallback, prev/next, sleep timer, continuous host) + 10 wrong station streams fixed; live radio streams bypass the SW; v85: continuous audio — pages open in a frame over audio.html with a floating island player (js/continuous-player.js), setting in audio.html + index.html; v84: audio.html UX (no silent skip on load/offline, inline error + retry, buffering ring, rich searchable lists, lock-screen seek) + 40 dead audio links fixed/removed in audio-01.json; v83: hadith-viewer RTL swipe (finger → right = next chapter, like duaa/hisn), hadith search ignores invisible RLM marks, viewer shows full result count + "show more", hadith.html scrolls results into view; v82: qibla tilt-compensated heading (back-camera bearing when upright), ignore relative-only orientation, calibration "done" no longer exits the page (BackClose.swap); v81: takrar unit labels strip the basmala + quote the opening, readable selected rows; v80: takrar settings sheet, first-open preferences, ayah-opening unit labels, language button; v79: takrar redesign (player dock, 46 reciters, infinite range loop) + new i18n keys; v78: let GitHub release audio bypass the SW (range requests via SW broke seeking); v77: Minshawi new murattal tracks moved to GitHub release + clean track names; v76: harden offline modal — reply timeouts + graceful recovery when an old SW still controls after update; v75: drop ?v= cache-buster from audio pages, strip dead CSS; v74: unified offline-download.js controller; v73: precache quran-v2 + audio/radio JSONs, hadith books on-demand, ZAD_CACHE_ALL handler; v179: «الختمة» — the khatma card on the home screen's Quran picture (arch, lantern and Quran; night blue / sky / honey per theme, mirrored copies in LTR; images/quran-hero-*.webp), the text in the open sky beside it, the progress as a percentage and a slim gold bar; v176: download center — «تحميل كتب PDF»: كتب رسالة الحرمين (pages/books.html, js/books.js, data/books/risala.json: 19 books chosen from risala.prh.gov.sa with author, summary, pages, size; read, or download — kept in quran-offline-books-v1 and handed to the device's downloads — and read offline; save all; covers in images/books); v175: الأربعون النووية، القدسية، حصن المسلم، بستان الدعاء — the title card on the gold-framed arch with a mosque at dusk (the «تعلم التجويد» picture in three bands, images/book-hero-{top,mid,bot}.webp: arch and scene at their own proportions, the plain sky between stretched to the content, so it never distorts); v173: «تعلم التجويد» — the matn card on a gold-framed arch with a mosque at dusk (images/tajweed-hero.webp), the sharh note under it; v172: «الختمة» — its own page (pages/khatma.html, js/khatma.js) on the ثبات wird (js/wird-core.js): start a khatma (days or pages a day, from al-Fatiha or the mushaf page), today's wird with record / undo / make-up, the goal and pace, stats, last 14 days and 12 weeks, an offer to record pages read past the wird in the mushaf, the rest of the app's activity; the home card, the mushaf's wird link and ثبات lead to it; home «إنجازاتي» — a chart of tasbeeh / adhkar / Qur'an pages over 7 days, 30 days or everything (by month), the period's totals, all-time totals, the khatma (js/achievements.js); tajweed — preferred readers first (saved by id), no initials, the app icon on the lock screen, the new card icon; v171: «تعلم التجويد» — the recordings stream straight from archive.org (no longer through the SW: opaque, uncached, re-redirected on every seek), «حفظ على الجهاز» per reciter (quran-offline-tajweed-v1, played from a blob: URL, offline, instant seeking), play() inside the tap (iOS), automatic retries, loading spinner and slow-connection hint, new player (reciter sheet with duration / size / saved, repeat and speed chips, ±10 s on the Jazariyya, progress inside the playing bayt, lock-screen controls), «تابع من البيت», chapter chip follows the reading, «التسجيل الصوتي» instead of «التلاوة»; v170: «تعلم التجويد» (pages/tajweed.html): تحفة الأطفال (طبعة الضباع) والجزرية (qiraat-api) مع شرح مبسّط لكل بيت، وتلاوة التحفة بيتًا بيتًا بأصوات 15 قارئًا، والجزرية كاملة بأصوات 9؛ الصفحة الرئيسية: الختمة في «القرآن والتلاوة»، ومركز التحميل في «أدوات ومواقيت» بدل مواعيد الصلاة (وهي في الشريط السفلي); v169: home — new section «الختمة والتحميل»: the khatma (opens the ثبات wird, or its form) and a download center (app + mushaf offline, a full recitation via audio.html?download=1, the translation for the app language, storage used), new icons icons/home/khatma.webp and downloads.webp; v168: khatma planner — a goal for the khatma in the ثبات wird (7–60 days or any number; the daily wird follows it and adjusts when ahead or behind, pages per prayer, renewed after each khatma; js/wird-core.js shared with the mushaf), and the text mushaf opened on the wird shows today's range, counts its pages and records it; v167: video maker — the user's own pictures and videos as backgrounds (kept on the device in IndexedDB, pictures re-encoded upright without metadata, videos up to 80 MB, up to 12, delete button, usable in slideshows); v166: text mushaf — offline translations from Tanzil (data/translations: en.sahih, tr.diyanet, ur.junagarhi, ku.asan, ar.muyassar; fetched on first use, kept in quran-offline-translations-v1), one per app language by default, translation under every ayah (reading mode), ayah menu shows the chosen one with its translator; v165: text mushaf — offline search (local verified text, common spellings find Uthmani ones), recitation repeat (ayah ×n / page) + speed + previous/next + now-playing line + lock-screen metadata, share an ayah as an image card or open it in the video maker (?s=&a=), the whole page in the app language (qt_* keys in ar/en/tr/ur/ckb, incl. quran-common.js and the tasmee engine), language row in settings; v164: text mushaf — offline Madinah font uses the local QPC Hafs text (data/quran-qpc.json, letter-checked; the Tanzil text drew dotted circles), pause marks stay on their word (no &nbsp; + span), pinch / ctrl+wheel resize the text instead of zooming the page; v163: takrar — ayah text in the mushaf font (fonts/uthmani-colored.ttf) with its QPC Hafs text (data/quran-qpc.json) and ayah medallion, Amiri + quran.json as fallback; v162: video maker — ayat drawn in the mushaf font (fonts/uthmani-colored.ttf) with its QPC Hafs text (data/quran-qpc.json, verified against data/quran.json), the mushaf ayah medallions; v161: video maker — 🔎 search the Quran to pick the ayah; v160: home — prayer card ~12 % shorter (94 rows of open water taken out of images/prayer-frame-*.webp, now 1200 × 536; the times start at the waterline, tighter chips, no gap under the header), light and dark tiles 7 % more opaque with a finer shadow; v159: v159: home — glass cards in every theme (light: white glass / sky-blue accent, purple: indigo glass / violet, sepia: cream glass / gold, black: faint white glass / emerald), no blur and no wash so the background stays as it is, shorter cards (58 px list, 80 px 4-per-row, 40 / 36 px icons), matching glass nav bar per theme; v158: v158: home, sepia — glass cards: a pale wash over the bokeh, frosted cream glass cards with a bright edge and soft shadow, gold gradient accents (section bars, layout switch, upcoming-prayer pill), matching glass nav bar, solid surfaces when reduced transparency is requested; v157: v157: home — floating pill bottom navigation (rounded bar with a soft shadow, a tinted pill that slides to the tab whose panel is open, muted inactive tabs, theme colours for light / purple / sepia / black, RTL and LTR), nav icons in one 24 px box with optical balance (translate scaled down, bars scaled up); the 18 card icons re-cut from the source sheet and optically balanced (outline size and painted mass), shown at 44 px; new sepia background (golden bokeh, images/background-sepia.*); v156: v156: home — the feature cards show the 3D icons on their own (no tile box; icons/home/*.webp, one set for every theme); the accent follows the theme: sky blue (light), violet (dark), gold-bronze (sepia), emerald (plain-dark) for the section bars, layout switch and upcoming-prayer pill; the full Tajawal family (regular + bold) instead of the bold-only face, a type scale (17 / 14 / 11 px) and one grid rhythm (cards 64 px / 92 px high, 10 px gaps, 20 px between sections); v155: home — the feature cards use 3D picture tiles (icons/home/<theme>/*.webp: sky blue for light, purple for dark, caramel for sepia, emerald for plain-dark) in place of the outline SVGs, all tiles the same size, swapped with the theme; v154: audio and radio — the layout button only on big screens (foldables, tablets, car head units, computers), not on regular phones; v153: audio and radio — a header button switches between the wide and the vertical layout (it turns the screen where the app may, or switches in place when the screen is wide enough, e.g. an unfolded foldable held upright; remembered in playerLayout, set before the first paint); the seek bar paints played / buffered on its track (the taller landscape slider showed a grey block); audio wide layout: the seek bar runs along the bottom of the player, under both columns; v152: audio and radio on wide landscape screens (car head units 800×480 to 1920×720, tablets, phones sideways) — one screen with no scrolling: the player card in two columns with a line between (the title and big controls on the reading side, the art beside them, the reciter under it), the pickers in one row, repeat / download / favourite / shuffle / speed as one segmented bar, the title wrapping instead of scrolling, lists as a centred panel; refined: balanced columns, larger art, a stronger title (the reciter / category secondary), the transport and the lighter secondary bar set apart, alike pickers (an icon tile, label and value, a chevron), radio's live indicator above the station name; the shuffle icon redrawn as 🔀 (two arrows swapping lanes) on the audio pages; v151: home — the prayer times card is a framed picture (gold frame with an arch, minarets and a lake scene: night, day, golden hour; images/prayer-frame-{dark,light,sepia}.webp) in place of the SVG arch and outline (images/prayer-scene*.webp removed); drawn in three bands so it never distorts, the times on the water; v149: home — the saved theme and reading direction are set in <head> before the first paint (the page showed the dark default, right-to-left, until the load event and then switched), the prayer card's arch drawn right after its markup (it showed as a plain rectangle until the scripts at the end of the page had loaded); the same early theme and direction on azkar, radio, audio, audio-download, audio2, audio3, about, howto and privacy (each with its own rule; they showed their default theme until the load event); v148: radio — live Holy Quran Radio from Cairo (radiojar) first in the station list; the old «القاهرة» entry was Mustafa Ismail's stream: now «إذاعة مصطفى إسماعيل» at #5 (the duplicate further down removed); radiojar streams bypass the SW; adhkar — the «1 من 31» badge opens a list of the whole set to jump to any dhikr (done ✓, part-way n/N, repeats ×N; the current one highlighted); the translate button moved from the adhkar header into Settings (first row), the Settings ✕ at the far edge; adhkar auto-fit — a button on the card (and a switch in Settings) sizes the text so the whole dhikr fits the card (short ones up to 40 px, long ones down to 16), refits when the card changes size; sizing by hand turns it off; smallest size 22 → 16 px; v147: adhkar — the top bar sits below the status bar / notch (safe-area inset instead of a fixed 30 px on iOS), the page keeps clear of the bottom buttons whatever their real height (gesture bar / home indicator, mini player): the counter ring no longer runs under «تلقائي», A-/A+ have their own strip at the top of the card (the text no longer scrolls under them), English shows Previous on the left and Next on the right; v146: masbaha — «الأكثر استخدامًا» (سبحان الله، الحمد لله، لا إله إلا الله) at the top of the picker, add your own dhikr from the picker, the bookmark beside «تغيير الذكر» (it covered the text), a meaning with its source for every dhikr, ﷺ drawn with Amiri where Tajawal lacks it; v145: masbaha — ring fills clockwise as a thick arc with a knob (no bead dots); the dhikr in a gold cartouche (drawn to size) with previous / next arrows, swipe and a favourites bookmark (favourites first in the picker); frosted patterned disc in the ring; the lake-and-mosques scene in every theme (images/masbaha-scene-{light,dark,sepia}.webp: dusk, night, golden); tasbih mark and ornament on the title; leaf icon for power saving; the virtue title as a tab on the card; v144: masbaha redesign — the dhikr shown in full above the counter (tap to change), a 33-bead misbaha ring with the imam bead and rounds, the whole counter area counts a tap, labelled actions (undo, target, reset, power saving), a target sheet (3 / 7 / 10 / 33 / 99 / 100 / 1000 or any number), the virtue with its source on its own line, keyboard counting and screen-reader announcements, settings regrouped (statistics most-said first, folded); undo also corrects the weekly stats (DhikrStats.untap); v143: masbaha — power-saving mode: the exit ring appears under the finger only on a held press (grows, turns red), a held or exiting press no longer counts; the virtue card sits higher above the bottom edge; top bar and toast kept 14 px below the notch / status bar; v142: masbaha — light, dark and sepia themes (follows the app theme, selector in settings), dhikr picker as a searchable grouped sheet like the other menus, 8 more adhkar with their virtue and source, settings restyled like the other pages; v141: audio — saved mark is a floppy disk, shown on saved surahs too (was «محفوظ» text there); v140: audio — a saved recitation opens from «المصاحف المحفوظة» at its surah list, saved reciters listed first with a small download-done mark; v139: home — shorter prayer times card (201 → 165 px: lower arch, mosque gap and chip padding trimmed); v138: app icon — navy version: gold arch, lantern and open Quran under a blue sky with a mosque (all icon sizes, maskable on solid navy, full-bleed apple-touch-icon); v136: new light app icon — gold arch, lantern and open Quran on a sky background (icons/icon-192.png, icon_512.png, icon_1024.png, icon-512-maskable.png, new icons/apple-touch-icon.png: full-bleed for iOS); v135: home — continue-reading card redesigned on an arch, lantern and Quran picture per theme (night blue, sky, honey; images/quran-hero-{dark,light,sepia}[-ltr].webp), no arrow button (the whole card opens the mushaf), the home page no longer pinch-zooms on touch screens; v134: home — greeting header removed (prayer card at the top), shorter Quran card, one light sweep shared by both cards, clearer sepia bottom bar, Quran-and-lantern picture on the continue-reading card (images/quran-hero-*.webp); v133: home — prayer times card redesigned as an arched night scene with a mosque (images/prayer-scene*.webp: night for dark themes, day for light, golden hour for sepia); v132: full-mushaf download — card on the player under the selectors, short surahs first, a progress bar per surah, overall progress by size; v131: audio — «تحميل المصحف كاملاً»: a whole recitation saved for offline listening (js/audio-offline.js, cache quran-audio-offline-v1, never trimmed); v130: adhkar — no page pinch-zoom on touch screens again (pinching the dhikr card still resizes its text); v129: audio seek bar back to its thin 5 px look; v128: accessibility — 44 px tap areas on the mushaf, text mushaf, takrar, audio and adhkar controls (no visual change), tappable divs reachable by keyboard and screen readers (js/tap-a11y.js), visible keyboard focus (css/a11y.css), names for unnamed buttons, pinch zoom re-enabled on adhkar; v127: Quran text integrity — the text mushaf is laid out from the app's own verified text and page map (js/quran-text-source.js, data/quran-pages.json): fetched text is shown only when its letters match ayah by ayah, and the page reads with no connection; search/tafsir show remote text as text; tafsir opens offline; data/quran.json checksum-gated in CI; v126: offline — sql.js bundled (js/vendor/, the mushaf no longer needs a CDN), played/bundled audio really cached and served with byte ranges (seeking + iOS offline), precache in parallel batches, tafsir books + bundled audio in «download all», every page registers the SW and shows an offline notice (js/net-status.js), pages cached once regardless of ?query; v125: audio — «المصحف الجديد» (Minshawi) served per surah from mp3quran (GitHub release tracks often timed out) and listed after the murattal; new reciter محمد عبادة; reciter photos as album art (images/reciters/, also on the lock screen and the island, default art as fallback); 217 tracks that silently played another reciter (mp3quran redirects missing files to Minshawi) and 10 cut-off files hidden via `missing`; v124: ثبات — ورد القرآن journeys (daily pages, opens the mushaf at the page, khatma progress, 4-week calendar, make-up for a missed day), sprouts as growth (7 stages, milestone track with the plant of each milestone), «تجاوزت هذه اللحظة» after the ten minutes, new high-quality covers (images/thabat/covers: 1200px banners + 256px thumbnails, new artwork first); surah names shown in the UI font without the Uthmani sukun «ۡ» or the wasla (Tajawal has no glyph for either: they showed as boxes) in ثبات and the mushaf recitation messages; v123: ثبات — long journey names no longer widen the page (the whole page slid sideways on phones), counters in Western digits (Tajawal draws «٠» as a diamond), banner text readable in every theme, new journeys count hours/minutes, hours shown when a milestone is under two days away, library shows 4 then «عرض الكل»; v122: «ثبات» — private journeys of repentance and steadfastness (pages/thabat.html, js/thabat.js, js/thabat-content.js, images/thabat/), card on the home page; v121: azkar — «فضل الذكر» under each dhikr instead of takhreej/grading, taller card + smaller ring, A-/A+ zoom buttons, counts kept for the day with per-dhikr reset and "reset all", prev/next disabled at the ends; v120: azkar grading label shows the strongest ruling (حسن/صحيح), weak fadail ones «يؤخذ بالضعيف في الفضائل»; continuous player survives a host reload (refresh re-shows the framed page, back walks the visited pages instead of sticking on the player); book pages (Nawawi, Qudsi, Hisn, Duaa) menus, player and labels follow the app language (hb_* keys); v119: hadith encyclopedia — 75 corrupted characters repaired in the six books, empty entries hidden, Prophet's words / chain styled, Nawawi & Qudsi open their own pages; v118: بستان الدعاء rebuilt from «الدعاء من الكتاب والسنة» on the book design (assets/duaa-book.json, author's takhreej); honorific ligatures spelled out in hisn/azkar notes; v117: azkar — source, takhreej and grading for every dhikr (azkar.json, salah.json, sleeping-zikr.json) shown under the text; v116: حصن المسلم on the new book design (pages/hisn.html + assets/hisn-matn.json: author's takhreej for all 267, repeat counters, official per-chapter/per-dhikr audio); v115: الأربعون القدسية page (pages/qudsi.html, reviewed text + grading); Nawawi page split into shared css/hadith-book.css + js/hadith-book.js; v114: Nawawi filter chips and share-card audio toggle use SVG icons (no emoji-range characters); v113: Nawawi audio player — compact card, collapsible to a pill; v112: share-card videos can carry a recitation track (Nawawi hadith audio), text timed to it; v111: hadith encyclopedia — corrected An-Nawawi Forty text and takhreej (assets/hadith/nawawi40.json); v110: Nawawi page — corrected takhreej + wording (assets/hadith/nawawi40-matn.json), Prophet's words highlighted, per-hadith recitation player (repeat, auto-next, speed); v109: dedicated An-Nawawi Forty page (pages/nawawi.html: memorization mode, favourites, image/text sharing), prayer cards drop the "next" badge, share card back press no longer closes the modal underneath; v108: home prayer cards (five prayers, upcoming highlighted), sepia secondary text readable; v107: form controls inherit the app font (css/fonts.css), azkar page zoom off again; v106: notifications — 30-day push schedule (Play/TWA has no periodic sync), Play-app guidance when notifications are blocked; v105: audit fixes — Asr (Hanafi/standard) setting, pinch-zoom re-enabled on all pages, quran-text search escaping + API text rendered as text; v104: weekly dhikr stats card (js/dhikr-stats.js: dated history of masbaha/azkar/Quran counters, shared via ShareCard); v103: hadith image cards + silent video export for all share cards (hadith, hisn, duaa, azkar); v102: duaa/dhikr image cards (js/share-card.js) on hisn, duaa and azkar; v101: qibla corrects magnetic→true north (js/wmm.js, WMM2025) and reads the top edge, not the camera, in the 2D compass; v100: all pages load Tajawal + Amiri from bundled fonts via css/fonts.css (no Google Fonts); v99: azkar.html loads Amiri from the bundled fonts/Amiri.ttf (was Google-Fonts-only, fell back to a system font); v98: video maker self-heals a stale cached script (multi-picture switch did nothing with old video-maker.js); v97: video maker multi-picture slideshow (pan/zoom per picture, crossfades on ayah changes); v96: new dark-theme background (images/Background-dark.webp, now used by index.html too); v95: audio island drag-to-dismiss (drop on the bottom ✕ to stop and hide the floating player); v94: video maker "✦ Popular" quick-pick sheet (js/popular-ayat.js); v93: video maker exports a regular fast-start MP4 (MediaRecorder fragmented MP4 showed ~3 s in galleries/WhatsApp); v92: video maker redesign (numbered step cards, searchable surah/reciter sheets, steppers, switches, full-screen preview, Scheherazade canvas font, share caption); v91: ayah video maker (pages/video-maker.html — canvas + MediaRecorder status clips); v90: offline download runs in the page via CacheStorage (fixes wrapped PWA/TWA where the SW message path failed), keeps sw.js as single source for assets + cache name; v89: radio station selector card restored below the player (no pill), page padding trimmed so it still fits without scrolling; v88: radio player fits one screen (art scales with height, stations pill), tap art to pause motion, station title no longer overwritten by late i18n; v87: Sharjah radio via audio-only AAC (itworkscdn) with HLS fallbacks, per-station stream candidates, itworkscdn streams bypass the SW; v86: radio.html UX overhaul (categories, auto-reconnect with host fallback, prev/next, sleep timer, continuous host) + 10 wrong station streams fixed; live radio streams bypass the SW; v85: continuous audio — pages open in a frame over audio.html with a floating island player (js/continuous-player.js), setting in audio.html + index.html; v84: audio.html UX (no silent skip on load/offline, inline error + retry, buffering ring, rich searchable lists, lock-screen seek) + 40 dead audio links fixed/removed in audio-01.json; v83: hadith-viewer RTL swipe (finger → right = next chapter, like duaa/hisn), hadith search ignores invisible RLM marks, viewer shows full result count + "show more", hadith.html scrolls results into view; v82: qibla tilt-compensated heading (back-camera bearing when upright), ignore relative-only orientation, calibration "done" no longer exits the page (BackClose.swap); v81: takrar unit labels strip the basmala + quote the opening, readable selected rows; v80: takrar settings sheet, first-open preferences, ayah-opening unit labels, language button; v79: takrar redesign (player dock, 46 reciters, infinite range loop) + new i18n keys; v78: let GitHub release audio bypass the SW (range requests via SW broke seeking); v77: Minshawi new murattal tracks moved to GitHub release + clean track names; v76: harden offline modal — reply timeouts + graceful recovery when an old SW still controls after update; v75: drop ?v= cache-buster from audio pages, strip dead CSS; v74: unified offline-download.js controller; v73: precache quran-v2 + audio/radio JSONs, hadith books on-demand, ZAD_CACHE_ALL handler; v178: merge of the tajweed settings (v174 below) with v175–v176; v176: download center — «تحميل كتب PDF»: كتب رسالة الحرمين (pages/books.html, js/books.js, data/books/risala.json: 19 books chosen from risala.prh.gov.sa with author, summary, pages, size; read, or download — kept in quran-offline-books-v1 and handed to the device's downloads — and read offline; save all; covers in images/books); v175: الأربعون النووية، القدسية، حصن المسلم، بستان الدعاء — the title card on the gold-framed arch with a mosque at dusk (the «تعلم التجويد» picture in three bands, images/book-hero-{top,mid,bot}.webp: arch and scene at their own proportions, the plain sky between stretched to the content, so it never distorts); v174: «تعلم التجويد» — settings: the matn font (Amiri, Scheherazade, Noto Naskh, Markazi, El Messiri, IBM Plex, Cairo, Almarai, Tajawal) and the sharh font, each with its size, live preview, al-Dabba's notes open, follow the playing bayt (fonts/extra: woff2, SIL OFL, fetched only when chosen, css/tajweed-fonts.css); v173: «تعلم التجويد» — the matn card on a gold-framed arch with a mosque at dusk (images/tajweed-hero.webp), the sharh note under it; v172: «الختمة» — its own page (pages/khatma.html, js/khatma.js) on the ثبات wird (js/wird-core.js): start a khatma (days or pages a day, from al-Fatiha or the mushaf page), today's wird with record / undo / make-up, the goal and pace, stats, last 14 days and 12 weeks, an offer to record pages read past the wird in the mushaf, the rest of the app's activity; the home card, the mushaf's wird link and ثبات lead to it; home «إنجازاتي» — a chart of tasbeeh / adhkar / Qur'an pages over 7 days, 30 days or everything (by month), the period's totals, all-time totals, the khatma (js/achievements.js); tajweed — preferred readers first (saved by id), no initials, the app icon on the lock screen, the new card icon; v171: «تعلم التجويد» — the recordings stream straight from archive.org (no longer through the SW: opaque, uncached, re-redirected on every seek), «حفظ على الجهاز» per reciter (quran-offline-tajweed-v1, played from a blob: URL, offline, instant seeking), play() inside the tap (iOS), automatic retries, loading spinner and slow-connection hint, new player (reciter sheet with duration / size / saved, repeat and speed chips, ±10 s on the Jazariyya, progress inside the playing bayt, lock-screen controls), «تابع من البيت», chapter chip follows the reading, «التسجيل الصوتي» instead of «التلاوة»; v170: «تعلم التجويد» (pages/tajweed.html): تحفة الأطفال (طبعة الضباع) والجزرية (qiraat-api) مع شرح مبسّط لكل بيت، وتلاوة التحفة بيتًا بيتًا بأصوات 15 قارئًا، والجزرية كاملة بأصوات 9؛ الصفحة الرئيسية: الختمة في «القرآن والتلاوة»، ومركز التحميل في «أدوات ومواقيت» بدل مواعيد الصلاة (وهي في الشريط السفلي); v169: home — new section «الختمة والتحميل»: the khatma (opens the ثبات wird, or its form) and a download center (app + mushaf offline, a full recitation via audio.html?download=1, the translation for the app language, storage used), new icons icons/home/khatma.webp and downloads.webp; v168: khatma planner — a goal for the khatma in the ثبات wird (7–60 days or any number; the daily wird follows it and adjusts when ahead or behind, pages per prayer, renewed after each khatma; js/wird-core.js shared with the mushaf), and the text mushaf opened on the wird shows today's range, counts its pages and records it; v167: video maker — the user's own pictures and videos as backgrounds (kept on the device in IndexedDB, pictures re-encoded upright without metadata, videos up to 80 MB, up to 12, delete button, usable in slideshows); v166: text mushaf — offline translations from Tanzil (data/translations: en.sahih, tr.diyanet, ur.junagarhi, ku.asan, ar.muyassar; fetched on first use, kept in quran-offline-translations-v1), one per app language by default, translation under every ayah (reading mode), ayah menu shows the chosen one with its translator; v165: text mushaf — offline search (local verified text, common spellings find Uthmani ones), recitation repeat (ayah ×n / page) + speed + previous/next + now-playing line + lock-screen metadata, share an ayah as an image card or open it in the video maker (?s=&a=), the whole page in the app language (qt_* keys in ar/en/tr/ur/ckb, incl. quran-common.js and the tasmee engine), language row in settings; v164: text mushaf — offline Madinah font uses the local QPC Hafs text (data/quran-qpc.json, letter-checked; the Tanzil text drew dotted circles), pause marks stay on their word (no &nbsp; + span), pinch / ctrl+wheel resize the text instead of zooming the page; v163: takrar — ayah text in the mushaf font (fonts/uthmani-colored.ttf) with its QPC Hafs text (data/quran-qpc.json) and ayah medallion, Amiri + quran.json as fallback; v162: video maker — ayat drawn in the mushaf font (fonts/uthmani-colored.ttf) with its QPC Hafs text (data/quran-qpc.json, verified against data/quran.json), the mushaf ayah medallions; v161: video maker — 🔎 search the Quran to pick the ayah; v160: home — prayer card ~12 % shorter (94 rows of open water taken out of images/prayer-frame-*.webp, now 1200 × 536; the times start at the waterline, tighter chips, no gap under the header), light and dark tiles 7 % more opaque with a finer shadow; v159: v159: home — glass cards in every theme (light: white glass / sky-blue accent, purple: indigo glass / violet, sepia: cream glass / gold, black: faint white glass / emerald), no blur and no wash so the background stays as it is, shorter cards (58 px list, 80 px 4-per-row, 40 / 36 px icons), matching glass nav bar per theme; v158: v158: home, sepia — glass cards: a pale wash over the bokeh, frosted cream glass cards with a bright edge and soft shadow, gold gradient accents (section bars, layout switch, upcoming-prayer pill), matching glass nav bar, solid surfaces when reduced transparency is requested; v157: v157: home — floating pill bottom navigation (rounded bar with a soft shadow, a tinted pill that slides to the tab whose panel is open, muted inactive tabs, theme colours for light / purple / sepia / black, RTL and LTR), nav icons in one 24 px box with optical balance (translate scaled down, bars scaled up); the 18 card icons re-cut from the source sheet and optically balanced (outline size and painted mass), shown at 44 px; new sepia background (golden bokeh, images/background-sepia.*); v156: v156: home — the feature cards show the 3D icons on their own (no tile box; icons/home/*.webp, one set for every theme); the accent follows the theme: sky blue (light), violet (dark), gold-bronze (sepia), emerald (plain-dark) for the section bars, layout switch and upcoming-prayer pill; the full Tajawal family (regular + bold) instead of the bold-only face, a type scale (17 / 14 / 11 px) and one grid rhythm (cards 64 px / 92 px high, 10 px gaps, 20 px between sections); v155: home — the feature cards use 3D picture tiles (icons/home/<theme>/*.webp: sky blue for light, purple for dark, caramel for sepia, emerald for plain-dark) in place of the outline SVGs, all tiles the same size, swapped with the theme; v154: audio and radio — the layout button only on big screens (foldables, tablets, car head units, computers), not on regular phones; v153: audio and radio — a header button switches between the wide and the vertical layout (it turns the screen where the app may, or switches in place when the screen is wide enough, e.g. an unfolded foldable held upright; remembered in playerLayout, set before the first paint); the seek bar paints played / buffered on its track (the taller landscape slider showed a grey block); audio wide layout: the seek bar runs along the bottom of the player, under both columns; v152: audio and radio on wide landscape screens (car head units 800×480 to 1920×720, tablets, phones sideways) — one screen with no scrolling: the player card in two columns with a line between (the title and big controls on the reading side, the art beside them, the reciter under it), the pickers in one row, repeat / download / favourite / shuffle / speed as one segmented bar, the title wrapping instead of scrolling, lists as a centred panel; refined: balanced columns, larger art, a stronger title (the reciter / category secondary), the transport and the lighter secondary bar set apart, alike pickers (an icon tile, label and value, a chevron), radio's live indicator above the station name; the shuffle icon redrawn as 🔀 (two arrows swapping lanes) on the audio pages; v151: home — the prayer times card is a framed picture (gold frame with an arch, minarets and a lake scene: night, day, golden hour; images/prayer-frame-{dark,light,sepia}.webp) in place of the SVG arch and outline (images/prayer-scene*.webp removed); drawn in three bands so it never distorts, the times on the water; v149: home — the saved theme and reading direction are set in <head> before the first paint (the page showed the dark default, right-to-left, until the load event and then switched), the prayer card's arch drawn right after its markup (it showed as a plain rectangle until the scripts at the end of the page had loaded); the same early theme and direction on azkar, radio, audio, audio-download, audio2, audio3, about, howto and privacy (each with its own rule; they showed their default theme until the load event); v148: radio — live Holy Quran Radio from Cairo (radiojar) first in the station list; the old «القاهرة» entry was Mustafa Ismail's stream: now «إذاعة مصطفى إسماعيل» at #5 (the duplicate further down removed); radiojar streams bypass the SW; adhkar — the «1 من 31» badge opens a list of the whole set to jump to any dhikr (done ✓, part-way n/N, repeats ×N; the current one highlighted); the translate button moved from the adhkar header into Settings (first row), the Settings ✕ at the far edge; adhkar auto-fit — a button on the card (and a switch in Settings) sizes the text so the whole dhikr fits the card (short ones up to 40 px, long ones down to 16), refits when the card changes size; sizing by hand turns it off; smallest size 22 → 16 px; v147: adhkar — the top bar sits below the status bar / notch (safe-area inset instead of a fixed 30 px on iOS), the page keeps clear of the bottom buttons whatever their real height (gesture bar / home indicator, mini player): the counter ring no longer runs under «تلقائي», A-/A+ have their own strip at the top of the card (the text no longer scrolls under them), English shows Previous on the left and Next on the right; v146: masbaha — «الأكثر استخدامًا» (سبحان الله، الحمد لله، لا إله إلا الله) at the top of the picker, add your own dhikr from the picker, the bookmark beside «تغيير الذكر» (it covered the text), a meaning with its source for every dhikr, ﷺ drawn with Amiri where Tajawal lacks it; v145: masbaha — ring fills clockwise as a thick arc with a knob (no bead dots); the dhikr in a gold cartouche (drawn to size) with previous / next arrows, swipe and a favourites bookmark (favourites first in the picker); frosted patterned disc in the ring; the lake-and-mosques scene in every theme (images/masbaha-scene-{light,dark,sepia}.webp: dusk, night, golden); tasbih mark and ornament on the title; leaf icon for power saving; the virtue title as a tab on the card; v144: masbaha redesign — the dhikr shown in full above the counter (tap to change), a 33-bead misbaha ring with the imam bead and rounds, the whole counter area counts a tap, labelled actions (undo, target, reset, power saving), a target sheet (3 / 7 / 10 / 33 / 99 / 100 / 1000 or any number), the virtue with its source on its own line, keyboard counting and screen-reader announcements, settings regrouped (statistics most-said first, folded); undo also corrects the weekly stats (DhikrStats.untap); v143: masbaha — power-saving mode: the exit ring appears under the finger only on a held press (grows, turns red), a held or exiting press no longer counts; the virtue card sits higher above the bottom edge; top bar and toast kept 14 px below the notch / status bar; v142: masbaha — light, dark and sepia themes (follows the app theme, selector in settings), dhikr picker as a searchable grouped sheet like the other menus, 8 more adhkar with their virtue and source, settings restyled like the other pages; v141: audio — saved mark is a floppy disk, shown on saved surahs too (was «محفوظ» text there); v140: audio — a saved recitation opens from «المصاحف المحفوظة» at its surah list, saved reciters listed first with a small download-done mark; v139: home — shorter prayer times card (201 → 165 px: lower arch, mosque gap and chip padding trimmed); v138: app icon — navy version: gold arch, lantern and open Quran under a blue sky with a mosque (all icon sizes, maskable on solid navy, full-bleed apple-touch-icon); v136: new light app icon — gold arch, lantern and open Quran on a sky background (icons/icon-192.png, icon_512.png, icon_1024.png, icon-512-maskable.png, new icons/apple-touch-icon.png: full-bleed for iOS); v135: home — continue-reading card redesigned on an arch, lantern and Quran picture per theme (night blue, sky, honey; images/quran-hero-{dark,light,sepia}[-ltr].webp), no arrow button (the whole card opens the mushaf), the home page no longer pinch-zooms on touch screens; v134: home — greeting header removed (prayer card at the top), shorter Quran card, one light sweep shared by both cards, clearer sepia bottom bar, Quran-and-lantern picture on the continue-reading card (images/quran-hero-*.webp); v133: home — prayer times card redesigned as an arched night scene with a mosque (images/prayer-scene*.webp: night for dark themes, day for light, golden hour for sepia); v132: full-mushaf download — card on the player under the selectors, short surahs first, a progress bar per surah, overall progress by size; v131: audio — «تحميل المصحف كاملاً»: a whole recitation saved for offline listening (js/audio-offline.js, cache quran-audio-offline-v1, never trimmed); v130: adhkar — no page pinch-zoom on touch screens again (pinching the dhikr card still resizes its text); v129: audio seek bar back to its thin 5 px look; v128: accessibility — 44 px tap areas on the mushaf, text mushaf, takrar, audio and adhkar controls (no visual change), tappable divs reachable by keyboard and screen readers (js/tap-a11y.js), visible keyboard focus (css/a11y.css), names for unnamed buttons, pinch zoom re-enabled on adhkar; v127: Quran text integrity — the text mushaf is laid out from the app's own verified text and page map (js/quran-text-source.js, data/quran-pages.json): fetched text is shown only when its letters match ayah by ayah, and the page reads with no connection; search/tafsir show remote text as text; tafsir opens offline; data/quran.json checksum-gated in CI; v126: offline — sql.js bundled (js/vendor/, the mushaf no longer needs a CDN), played/bundled audio really cached and served with byte ranges (seeking + iOS offline), precache in parallel batches, tafsir books + bundled audio in «download all», every page registers the SW and shows an offline notice (js/net-status.js), pages cached once regardless of ?query; v125: audio — «المصحف الجديد» (Minshawi) served per surah from mp3quran (GitHub release tracks often timed out) and listed after the murattal; new reciter محمد عبادة; reciter photos as album art (images/reciters/, also on the lock screen and the island, default art as fallback); 217 tracks that silently played another reciter (mp3quran redirects missing files to Minshawi) and 10 cut-off files hidden via `missing`; v124: ثبات — ورد القرآن journeys (daily pages, opens the mushaf at the page, khatma progress, 4-week calendar, make-up for a missed day), sprouts as growth (7 stages, milestone track with the plant of each milestone), «تجاوزت هذه اللحظة» after the ten minutes, new high-quality covers (images/thabat/covers: 1200px banners + 256px thumbnails, new artwork first); surah names shown in the UI font without the Uthmani sukun «ۡ» or the wasla (Tajawal has no glyph for either: they showed as boxes) in ثبات and the mushaf recitation messages; v123: ثبات — long journey names no longer widen the page (the whole page slid sideways on phones), counters in Western digits (Tajawal draws «٠» as a diamond), banner text readable in every theme, new journeys count hours/minutes, hours shown when a milestone is under two days away, library shows 4 then «عرض الكل»; v122: «ثبات» — private journeys of repentance and steadfastness (pages/thabat.html, js/thabat.js, js/thabat-content.js, images/thabat/), card on the home page; v121: azkar — «فضل الذكر» under each dhikr instead of takhreej/grading, taller card + smaller ring, A-/A+ zoom buttons, counts kept for the day with per-dhikr reset and "reset all", prev/next disabled at the ends; v120: azkar grading label shows the strongest ruling (حسن/صحيح), weak fadail ones «يؤخذ بالضعيف في الفضائل»; continuous player survives a host reload (refresh re-shows the framed page, back walks the visited pages instead of sticking on the player); book pages (Nawawi, Qudsi, Hisn, Duaa) menus, player and labels follow the app language (hb_* keys); v119: hadith encyclopedia — 75 corrupted characters repaired in the six books, empty entries hidden, Prophet's words / chain styled, Nawawi & Qudsi open their own pages; v118: بستان الدعاء rebuilt from «الدعاء من الكتاب والسنة» on the book design (assets/duaa-book.json, author's takhreej); honorific ligatures spelled out in hisn/azkar notes; v117: azkar — source, takhreej and grading for every dhikr (azkar.json, salah.json, sleeping-zikr.json) shown under the text; v116: حصن المسلم on the new book design (pages/hisn.html + assets/hisn-matn.json: author's takhreej for all 267, repeat counters, official per-chapter/per-dhikr audio); v115: الأربعون القدسية page (pages/qudsi.html, reviewed text + grading); Nawawi page split into shared css/hadith-book.css + js/hadith-book.js; v114: Nawawi filter chips and share-card audio toggle use SVG icons (no emoji-range characters); v113: Nawawi audio player — compact card, collapsible to a pill; v112: share-card videos can carry a recitation track (Nawawi hadith audio), text timed to it; v111: hadith encyclopedia — corrected An-Nawawi Forty text and takhreej (assets/hadith/nawawi40.json); v110: Nawawi page — corrected takhreej + wording (assets/hadith/nawawi40-matn.json), Prophet's words highlighted, per-hadith recitation player (repeat, auto-next, speed); v109: dedicated An-Nawawi Forty page (pages/nawawi.html: memorization mode, favourites, image/text sharing), prayer cards drop the "next" badge, share card back press no longer closes the modal underneath; v108: home prayer cards (five prayers, upcoming highlighted), sepia secondary text readable; v107: form controls inherit the app font (css/fonts.css), azkar page zoom off again; v106: notifications — 30-day push schedule (Play/TWA has no periodic sync), Play-app guidance when notifications are blocked; v105: audit fixes — Asr (Hanafi/standard) setting, pinch-zoom re-enabled on all pages, quran-text search escaping + API text rendered as text; v104: weekly dhikr stats card (js/dhikr-stats.js: dated history of masbaha/azkar/Quran counters, shared via ShareCard); v103: hadith image cards + silent video export for all share cards (hadith, hisn, duaa, azkar); v102: duaa/dhikr image cards (js/share-card.js) on hisn, duaa and azkar; v101: qibla corrects magnetic→true north (js/wmm.js, WMM2025) and reads the top edge, not the camera, in the 2D compass; v100: all pages load Tajawal + Amiri from bundled fonts via css/fonts.css (no Google Fonts); v99: azkar.html loads Amiri from the bundled fonts/Amiri.ttf (was Google-Fonts-only, fell back to a system font); v98: video maker self-heals a stale cached script (multi-picture switch did nothing with old video-maker.js); v97: video maker multi-picture slideshow (pan/zoom per picture, crossfades on ayah changes); v96: new dark-theme background (images/Background-dark.webp, now used by index.html too); v95: audio island drag-to-dismiss (drop on the bottom ✕ to stop and hide the floating player); v94: video maker "✦ Popular" quick-pick sheet (js/popular-ayat.js); v93: video maker exports a regular fast-start MP4 (MediaRecorder fragmented MP4 showed ~3 s in galleries/WhatsApp); v92: video maker redesign (numbered step cards, searchable surah/reciter sheets, steppers, switches, full-screen preview, Scheherazade canvas font, share caption); v91: ayah video maker (pages/video-maker.html — canvas + MediaRecorder status clips); v90: offline download runs in the page via CacheStorage (fixes wrapped PWA/TWA where the SW message path failed), keeps sw.js as single source for assets + cache name; v89: radio station selector card restored below the player (no pill), page padding trimmed so it still fits without scrolling; v88: radio player fits one screen (art scales with height, stations pill), tap art to pause motion, station title no longer overwritten by late i18n; v87: Sharjah radio via audio-only AAC (itworkscdn) with HLS fallbacks, per-station stream candidates, itworkscdn streams bypass the SW; v86: radio.html UX overhaul (categories, auto-reconnect with host fallback, prev/next, sleep timer, continuous host) + 10 wrong station streams fixed; live radio streams bypass the SW; v85: continuous audio — pages open in a frame over audio.html with a floating island player (js/continuous-player.js), setting in audio.html + index.html; v84: audio.html UX (no silent skip on load/offline, inline error + retry, buffering ring, rich searchable lists, lock-screen seek) + 40 dead audio links fixed/removed in audio-01.json; v83: hadith-viewer RTL swipe (finger → right = next chapter, like duaa/hisn), hadith search ignores invisible RLM marks, viewer shows full result count + "show more", hadith.html scrolls results into view; v82: qibla tilt-compensated heading (back-camera bearing when upright), ignore relative-only orientation, calibration "done" no longer exits the page (BackClose.swap); v81: takrar unit labels strip the basmala + quote the opening, readable selected rows; v80: takrar settings sheet, first-open preferences, ayah-opening unit labels, language button; v79: takrar redesign (player dock, 46 reciters, infinite range loop) + new i18n keys; v78: let GitHub release audio bypass the SW (range requests via SW broke seeking); v77: Minshawi new murattal tracks moved to GitHub release + clean track names; v76: harden offline modal — reply timeouts + graceful recovery when an old SW still controls after update; v75: drop ?v= cache-buster from audio pages, strip dead CSS; v74: unified offline-download.js controller; v73: precache quran-v2 + audio/radio JSONs, hadith books on-demand, ZAD_CACHE_ALL handler
const AUDIO_CACHE = "audio-cache-v1";
const PUSH_CTX_CACHE = "push-ctx-v1"; // schedule context written by js/notifications.js

// adhan + the shared schedule builder so periodicsync can rebuild the 30-day
// push schedule while the app is closed (same code the page runs).
importScripts(
  "./data/adhan.js",
  "./js/prayer-service.js",
  "./js/schedule-builder.js",
);

// Recitation files are ~1–10 MB each; 120 entries keeps the cache roughly
// under ~500 MB worst-case instead of growing forever.
const AUDIO_CACHE_MAX_ENTRIES = 120;

async function trimAudioCache(cache) {
  const keys = await cache.keys(); // insertion order → oldest first
  for (let i = 0; i < keys.length - AUDIO_CACHE_MAX_ENTRIES; i++) {
    await cache.delete(keys[i]);
  }
}

const STATIC_ASSETS = [
  // ===== App Shell (HTML) =====
  "./",
  "./index.html",
  "./mushaf-picker-madina.png",
  "./js/app-version.js",
  "./css/review-toast.css",
  "./js/review-toast.js",
  "./css/surah-picker.css",
  "./css/reader-settings.css",
  "./img/reader/versions-scanned.webp",
  "./img/reader/versions-text.webp",
  "./js/surah-picker.js",
  "./fonts/pickers/surah-names.ttf",
  "./fonts/pickers/metadata.ttf",
  "./fonts/pickers/juz-madina.ttf",
  "./fonts/pickers/juz-surah-names.ttf",
  "./404.html",
  "./pages/quran.html",
  "./pages/quran_v2.html",
  "./pages/quran-v2.html",
  "./pages/quran-text.html",
  "./pages/audio.html",
  "./pages/audio-new.html",
  "./pages/radio.html",
  "./pages/azkar.html",
  "./pages/masbaha.html",
  "./pages/hisn.html",
  "./pages/duaa.html",
  "./pages/hadith.html",
  "./pages/qibla.html",
  "./pages/notifications.html",
  "./pages/takrar.html",
  "./pages/howto.html",
  "./pages/about.html",
  "./pages/privacy.html",
  "./pages/tasmee-dashboard.html",
  "./pages/tasmee-review.html",
  "./pages/hadith-viewer.html",
  "./pages/nawawi.html",
  "./pages/qudsi.html",
  "./pages/thabat.html",
  "./pages/khatma.html",
  "./pages/salah.html",
  "./pages/sleeping.html",
  "./pages/audio-download.html",
  "./pages/audio2.html",
  "./pages/audio3.html",
  "./pages/radio2.html",
  "./pages/video.html",
  "./pages/video-maker.html",
  "./pages/tajweed.html",
  "./pages/nahw.html",
  "./pages/nahw-kids.html",

  // ===== Config =====
  "./manifest.json",
  "./install-v300.webmanifest",

  // ===== Styles =====
  "./css/style.css",
  "./css/svg-theme.css",
  "./css/fonts.css",
  "./css/fonts-fa.css",
  "./css/aurora.css",
  "./css/hadith-book.css",
  "./css/hadith-hero.css",
  "./css/thabat.css",
  "./css/status-bar.css",
  "./css/settings-menu.css",
  "./css/settings-language.css",
  "./icons/language/ar-badge.webp",
  "./icons/language/ar-pill.webp",
  "./icons/language/en-badge.webp",
  "./icons/language/en-pill.webp",
  "./icons/language/ckb-badge.webp",
  "./icons/language/ckb-pill.webp",
  "./icons/language/tr-badge.webp",
  "./icons/language/tr-pill.webp",
  "./icons/language/ur-badge.webp",
  "./icons/language/ur-pill.webp",
  "./icons/language/hi-badge.webp",
  "./icons/language/hi-pill.webp",
  "./icons/language/bn-badge.webp",
  "./icons/language/bn-pill.webp",
  "./icons/language/id-badge.webp",
  "./icons/language/id-pill.webp",
  "./icons/language/fr-badge.webp",
  "./icons/language/fr-pill.webp",
  "./icons/language/es-badge.webp",
  "./icons/language/es-pill.webp",
  "./icons/language/ml-badge.webp",
  "./icons/language/ml-pill.webp",
  "./icons/language/fa-badge.webp",
  "./icons/language/fa-pill.webp",
  "./js/safe-area.js",
  "./css/info-pages.css",
  "./js/svg-injector.js",
  "./css/quran-v4.css",
  "./css/tasmee.css",
  "./css/tasmee-pro-v2.css",
  "./css/_masbaha.css",

  // ===== Core JS =====
  "./data/cities.js",
  "./data/adhan.js",
  "./js/quran-structure.js",
  "./js/native-init.js",
  "./js/featured-adhans.js",
  "./js/adhan-picker.js",
  "./css/adhan-picker.css",
  "./css/glass-picker.css",
  "./js/glass-picker.js",
  "./js/adhan-imports.js",
  "./js/native-prayer-widget.js",
  "./js/native-notifications.js",
  "./js/native-transfer.js",
  "./js/data-transfer-core.js",
  "./js/data-transfer-text.js",
  "./js/notifications.js",
  "./js/schedule-builder.js",
  "./js/prayer-service.js",
  "./js/theme-manager.js",
  "./js/toast.js",
  "./js/back-close.js",
  "./js/app-dialog.js",
  "./js/wmm.js",
  "./js/qibla-core.js",
  "./js/share-card.js",
  "./js/azkar-translations.js",
  "./js/hadith-book.js",
  "./js/thabat.js",
  "./js/khatma.js",
  "./js/wird-core.js",
  "./js/tajweed.js",
  "./js/nahw.js",
  "./data/nahw/ajurrumiyya.json",
  "./js/nahw-kids.js",
  "./data/nahw/kids.json",
  "./data/tajweed/tuhfa.json",
  "./data/tajweed/jazariyya.json",
  "./js/thabat-content.js",
  "./images/thabat/hero.webp",
  "./images/thabat/covers/ember-s.webp",
  "./images/thabat/covers/new-start-s.webp",
  "./images/thabat/covers/dawn-s.webp",
  "./images/thabat/covers/lutf-s.webp",
  "./images/thabat/covers/path-s.webp",
  "./images/thabat/covers/mushaf-s.webp",
  "./images/thabat/covers/c1-s.webp",
  "./images/thabat/covers/c2-s.webp",
  "./images/thabat/covers/c3-s.webp",
  "./images/thabat/covers/c4-s.webp",
  "./images/thabat/covers/c5-s.webp",
  "./images/thabat/covers/c6-s.webp",
  "./images/thabat/covers/c7-s.webp",
  "./images/thabat/covers/c8-s.webp",
  "./images/thabat/growth/g1.webp",
  "./images/thabat/growth/g2.webp",
  "./images/thabat/growth/g3.webp",
  "./images/thabat/growth/g4.webp",
  "./images/thabat/growth/g5.webp",
  "./images/thabat/growth/g6.webp",
  "./images/thabat/growth/g7.webp",
  "./images/thabat/covers/mushaf.webp",
  "./js/dhikr-stats.js",
  "./js/continuous-player.js",
  "./js/native-player-widget.js",
  "./js/native-media-session.js",
  "./js/sw-update.js",
  "./js/net-status.js",
  "./js/native-back.js",
  "./js/native-location.js",
  "./js/audio-offline.js",
  "./js/reciter-prefs.js",
  "./css/audio-offline.css",
  "./js/tap-a11y.js",
  "./css/a11y.css",
  "./js/vendor/sql-wasm.js",
  "./js/vendor/sql-wasm.wasm",
  "./js/offline-download.js",
  "./js/pwa-install.js",
  "./js/plugins/capacitor-core.js",
  "./js/plugins/capacitor-shim.js",
  "./js/plugins/local-notifications.js",
  "./js/quran-common.js",
  "./js/quran-text-source.js",
  "./js/reader-saved-ayahs.js",
  "./js/tasmee-engine.js",
  "./js/tasmee-matcher.js",
  "./js/tasmee-store.js",
  "./js/juz-map.js",
  "./js/masbaha.js",
  "./js/medina2.data.js",
  "./js/quran-app.js",
  "./js/quranpages.data.js",
  "./js/radio-stations.js",
  "./js/reciters.js",
  "./js/video-maker.js",
  "./js/video-maker-long.js",
  "./js/tv-templates.js",
  "./js/khatira.js",
  "./js/video-stickers.js",
  "./js/video-script.js",
  "./js/zip-store.js",
  "./js/video-pingpong.js",
  "./js/video-maker-own.js",
  "./js/own-recitation.js",
  "./js/video-maker-rec.js",
  "./js/video-maker-fx.js",
  "./js/audio-fx.js",
  "./js/fx-gate-worklet.js",
  "./js/vendor/mp4-muxer.js",
  "./js/mp4-faststart.js",
  "./js/popular-ayat.js",
  "./js/surah-map.js",
  "./js/tarteel-worker.js",
  "./js/tasmee-models.js",

  // ===== i18n engine + locale dictionaries =====
  "./js/i18n.js",
  "./js/settings-language.js",
  "./js/i18n/names.js",
  "./js/i18n/ar.js",
  "./js/i18n/en.js",
  "./js/i18n/tr.js",
  "./js/i18n/ckb.js",
  "./js/i18n/ur.js",
  "./js/i18n/hi.js",
  "./js/i18n/bn.js",
  "./js/i18n/id.js",
  "./js/i18n/fr.js",
  "./js/i18n/es.js",
  "./js/i18n/ml.js",
  "./js/i18n/fa.js",

  // ===== Extracted Quran modules =====
  "./js/quran/state.js",
  "./js/quran/navigation.js",
  "./js/quran/highlights.js",
  "./js/quran/audio.js",
  "./js/quran/audio-cache.js",
  "./js/quran/tafsir.js",
  "./js/quran/settings.js",
  "./js/quran/ui.js",
  "./js/quran/search.js",
  "./js/quran/download.js",
  "./js/quran/init.js",
  "./js/quran/tasmee.js",
  "./js/quran/tasmee-pro-v2.js",
  "./js/quran/tasmee-align.js",
  "./js/quran/tasmee-pro-v3.js",
  "./js/quran/tasmee-dashboard.js",
  "./js/quran/tasmee-review.js",
  "./js/quran/local-search.js",
  "./js/quran/ui-extras.js",

  // ===== Offline Quran text (word-by-word Tasmee) =====
  "./data/quran.json",
  "./data/quran-pages.json",
  "./data/quran-qpc.json",
  "./data/vocab.json",
  "./json/medina2_coords.json",

  // ===== Audio / radio track indexes (small JSON — needed by audio & radio pages) =====
  "./json/audio-01.json",
  "./json/audio-02.json",
  "./json/radio-01.json",

  // ===== Fonts =====
  "./fonts/Tajawal.ttf",
  "./fonts/Tajawal-Bold.ttf",
  "./fonts/Hind-Devanagari-Regular.woff2",
  "./fonts/Hind-Devanagari-Bold.woff2",
  "./fonts/HindSiliguri-Bengali-Regular.woff2",
  "./fonts/HindSiliguri-Bengali-Bold.woff2",
  "./fonts/AnekMalayalam-Regular.woff2",
  "./fonts/AnekMalayalam-Bold.woff2",
  "./fonts/Vazirmatn-Arabic-Regular.woff2",
  "./fonts/Vazirmatn-Arabic-Bold.woff2",
  "./fonts/Scheherazade.ttf",
  "./fonts/uthmani-colored.ttf",
  "./fonts/UthmanicHafs_V20.ttf",
  "./fonts/UthmanicHafs.otf",
  "./fonts/Amiri.ttf",
  "./fonts/Amiri-Bold.ttf",
  "./fonts/almushaf.ttf",
  "./fonts/qortoba.ttf",
  "./fonts/naskh.otf",
  "./fonts/me_quran.ttf",
  "./fonts/basmalah.ttf",

  // ===== Assets =====
  "./assets/audio.json",
  "./assets/azkar.json",
  "./assets/husn.pdf",
  "./assets/hisn-matn.json",
  "./assets/duaa-book.json",
  "./assets/salah.json",
  "./assets/sleeping-zikr.json",
  // the meaning of the adhkar in each language (js/azkar-translations.js)
  "./assets/azkar-tr/bn.json",
  "./assets/azkar-tr/ckb.json",
  "./assets/azkar-tr/en.json",
  "./assets/azkar-tr/es.json",
  "./assets/azkar-tr/fa.json",
  "./assets/azkar-tr/fr.json",
  "./assets/azkar-tr/hi.json",
  "./assets/azkar-tr/id.json",
  "./assets/azkar-tr/ml.json",
  "./assets/azkar-tr/tr.json",
  "./assets/azkar-tr/ur.json",
  "./assets/part1.json",
  "./assets/part2.json",
  "./assets/part3.json",
  "./assets/part4.json",
  "./assets/part5.json",
  "./assets/hadith/Index-translated.json",
  "./assets/hadith/rand-hadith.json",

  // ===== Icons (incl. every size/purpose referenced by manifest.json) =====
  "./icons/icon-192.png",
  "./icons/badge-96.png",
  "./icons/icon_512.png",
  "./icons/icon-512-maskable.png",
  "./icons/icon_1024.png",
  "./icons/apple-touch-icon.png",
  "./icons/duaa.png",
  "./icons/duaa.svg",
  "./icons/settings.svg",
  "./icons/masbaha.png",
  "./icons/masbaha.svg",
  "./icons/radio.png",
  "./icons/radio.svg",
  "./icons/qibla.svg",
  // Home feature-card icons (3D artwork, shared by every theme)
  "./icons/home/audio.webp",
  "./icons/home/duaa.webp",
  "./icons/home/hadith.webp",
  "./icons/home/hisn.webp",
  "./icons/home/masbaha.webp",
  "./icons/home/morning.webp",
  "./icons/home/nawawi.webp",
  "./icons/home/night.webp",
  "./icons/home/prayer.webp",
  "./icons/home/qibla.webp",
  "./icons/home/qudsi.webp",
  "./icons/home/radio.webp",
  "./icons/home/ruqyah.webp",
  "./icons/home/salah.webp",
  "./icons/home/sleeping.webp",
  "./icons/home/takrar.webp",
  "./icons/home/thabat.webp",
  "./icons/home/khatma.webp",
  "./icons/home/downloads.webp",
  "./icons/home/tajweed.webp",
  "./icons/home/nahw.webp",
  "./icons/home/tasmee.webp",
  "./images/tajweed-hero.webp",
  "./css/tajweed-fonts.css",
  "./images/book-hero-compact.webp",
  "./images/book-hero-top.webp",
  "./images/book-hero-mid.webp",
  "./images/book-hero-bot.webp",
  "./pages/books.html",
  "./images/books/risala-arch.webp",
  "./images/books/risala-title.webp",
  "./js/pdf-reader.js",
  "./js/books.js",
  "./js/vendor/pdfjs/pdf.min.mjs",
  "./js/vendor/pdfjs/pdf.worker.min.mjs",
  "./data/books/risala.json",
  "./data/books/risala/en.json",
  "./data/books/risala/tr.json",
  "./data/books/risala/ckb.json",
  "./data/books/risala/ur.json",
  "./data/books/risala/hi.json",
  "./data/books/risala/bn.json",
  "./data/books/risala/id.json",
  "./data/books/risala/fr.json",
  "./data/books/risala/es.json",
  "./data/books/risala/ml.json",
  "./data/books/risala/fa.json",
  "./images/books/risala-1.webp",
  "./images/books/risala-106.webp",
  "./images/books/risala-107.webp",
  "./images/books/risala-174.webp",
  "./images/books/risala-208.webp",
  "./images/books/risala-209.webp",
  "./images/books/risala-234.webp",
  "./images/books/risala-235.webp",
  "./images/books/risala-247.webp",
  "./images/books/risala-251.webp",
  "./images/books/risala-262.webp",
  "./images/books/risala-342.webp",
  "./images/books/risala-381.webp",
  "./images/books/risala-489.webp",
  "./images/books/risala-51.webp",
  "./images/books/risala-57.webp",
  "./images/books/risala-63.webp",
  "./images/books/risala-66.webp",
  "./images/books/risala-70.webp",
  "./images/books/islamhouse/326697.webp",
  "./images/books/islamhouse/2836221.webp",
  "./images/books/islamhouse/2834274.webp",
  "./images/books/islamhouse/255837.webp",
  "./images/books/islamhouse/2827425.webp",
  "./images/books/islamhouse/2830465.webp",
  "./images/books/islamhouse/2830480.webp",
  "./images/books/islamhouse/2830700.webp",
  "./images/books/islamhouse/2830859.webp",
  "./images/books/islamhouse/2830884.webp",
  "./images/books/islamhouse/2831570.webp",
  "./images/books/islamhouse/2831653.webp",
  "./images/books/islamhouse/2832193.webp",
  "./images/books/islamhouse/2835746.webp",
  "./images/books/islamhouse/2837093.webp",
  "./images/books/islamhouse/2837177.webp",
  "./images/books/islamhouse/2837996.webp",
  "./images/books/islamhouse/2841181.webp",
  "./icons/home/video.webp",

  // ===== Background images =====
  "./images/Background-dark.webp",
  "./images/background-dark-ornate.jpg",
  "./images/Background-light.webp",
  "./images/prayer-frame-dark.webp",
  "./images/prayer-frame-light.webp",
  "./images/prayer-frame-sepia.webp",
  "./images/quran-hero-dark.webp",
  "./images/quran-hero-dark-ltr.webp",
  "./images/quran-hero-light.webp",
  "./images/quran-hero-light-ltr.webp",
  "./images/quran-hero-sepia.webp",
  "./images/quran-hero-sepia-ltr.webp",
  "./images/masbaha-scene-light.webp",
  "./images/masbaha-scene-dark.webp",
  "./images/masbaha-scene-sepia.webp",
  "./images/background-sepia.webp",
  "./images/album.png",

  // ===== PWA install / splash screenshots (manifest.json) =====
  "./install-poster-v300.webp",
  "./install-poster-wide-v300.webp",

  // ===== Hadith book thumbnails =====
  "./assets/thumbnails/6/ImamBukhari1.webp",
  "./assets/thumbnails/6/ImamMuslim1.webp",
  "./assets/thumbnails/6/Abu Dawwod.webp",
  "./assets/thumbnails/6/Imam_al-Trimdhi.webp",
  "./assets/thumbnails/6/Nasa'ie.webp",
  "./assets/thumbnails/6/Ibn majah.webp",
  "./assets/thumbnails/others/رياض الصالحين.webp",
  "./assets/thumbnails/others/بلوغ المرام.webp",
  "./assets/thumbnails/others/مشكاة المصابيح2.webp",
  "./assets/thumbnails/others/الادب المفرد2.webp",
  "./assets/thumbnails/others/الشمائل المحمدية.webp",
  "./assets/thumbnails/others/متن الأربعون النووية2.webp",
  "./assets/thumbnails/others/الأربعون القدسية.webp",

  // ===== Quran page images =====
  "./img/text-container.png",
  "./img/text-container_txt.png",
  "./img/frame.png",
  "./img/Sura_border.svg",
  "./img/Basmala.svg",

  // ===== SVG Icons =====
  "./img/SVG/activity.svg",
  "./img/SVG/alert-triangle.svg",
  "./img/SVG/arrow-left.svg",
  "./img/SVG/arrow-right.svg",
  "./img/SVG/at-sign.svg",
  "./img/SVG/award.svg",
  "./img/SVG/azkar.svg",
  "./img/SVG/bar-chart.svg",
  "./img/SVG/battery.svg",
  "./img/SVG/bell.svg",
  "./img/SVG/book-open.svg",
  "./img/SVG/book.svg",
  "./img/SVG/books.svg",
  "./img/SVG/bookmark.svg",
  "./img/SVG/calendar-check.svg",
  "./img/SVG/calendar-minus.svg",
  "./img/SVG/calendar-plus.svg",
  "./img/SVG/calendar-x.svg",
  "./img/SVG/calendar.svg",
  "./img/SVG/camera.svg",
  "./img/SVG/check-circle.svg",
  "./img/SVG/check-double.svg",
  "./img/SVG/check-square.svg",
  "./img/SVG/check.svg",
  "./img/SVG/chevron-down.svg",
  "./img/SVG/chevron-left.svg",
  "./img/SVG/chevron-right.svg",
  "./img/SVG/circle-filled.svg",
  "./img/SVG/circle.svg",
  "./img/SVG/clock-countdown.svg",
  "./img/SVG/clock.svg",
  "./img/SVG/close.svg",
  "./img/SVG/cloud.svg",
  "./img/SVG/code.svg",
  "./img/SVG/coffee.svg",
  "./img/SVG/compass-rose.svg",
  "./img/SVG/compass.svg",
  "./img/SVG/copy.svg",
  "./img/SVG/download.svg",
  "./img/SVG/downloads.svg",
  "./img/SVG/edit.svg",
  "./img/SVG/external-link.svg",
  "./img/SVG/file-text.svg",
  "./img/SVG/filter.svg",
  "./img/SVG/flag.svg",
  "./img/SVG/folder.svg",
  "./img/SVG/gauge.svg",
  "./img/SVG/globe.svg",
  "./img/SVG/grid.svg",
  "./img/SVG/hadith.svg",
  "./img/SVG/hard-drive.svg",
  "./img/SVG/hash.svg",
  "./img/SVG/headphones.svg",
  "./img/SVG/heart.svg",
  "./img/SVG/history.svg",
  "./img/SVG/home.svg",
  "./img/SVG/image.svg",
  "./img/SVG/info.svg",
  "./img/SVG/key.svg",
  "./img/SVG/layers.svg",
  "./img/SVG/lightbulb.svg",
  "./img/SVG/link.svg",
  "./img/SVG/list-checks.svg",
  "./img/SVG/list.svg",
  "./img/SVG/location.svg",
  "./img/SVG/lock.svg",
  "./img/SVG/map-pin.svg",
  "./img/SVG/menu.svg",
  "./img/SVG/message-circle.svg",
  "./img/SVG/mic.svg",
  "./img/SVG/minus.svg",
  "./img/SVG/monitor.svg",
  "./img/SVG/moon.svg",
  "./img/SVG/more-vertical.svg",
  "./img/SVG/music.svg",
  "./img/SVG/note.svg",
  "./img/SVG/palette.svg",
  "./img/SVG/pause.svg",
  "./img/SVG/pen.svg",
  "./img/SVG/pin.svg",
  "./img/SVG/play.svg",
  "./img/SVG/plus.svg",
  "./img/SVG/prayer.svg",
  "./img/SVG/printer.svg",
  "./img/SVG/quran.svg",
  "./img/SVG/radio.svg",
  "./img/SVG/refresh.svg",
  "./img/SVG/repeat-1.svg",
  "./img/SVG/repeat.svg",
  "./img/SVG/save-db.svg",
  "./img/SVG/save.svg",
  "./img/SVG/scissors.svg",
  "./img/SVG/search.svg",
  "./img/SVG/send.svg",
  "./img/SVG/settings.svg",
  "./img/SVG/share.svg",
  "./img/SVG/shield.svg",
  "./img/SVG/skip-back.svg",
  "./img/SVG/skip-forward.svg",
  "./img/SVG/sliders.svg",
  "./img/SVG/smartphone.svg",
  "./img/SVG/sort.svg",
  "./img/SVG/square.svg",
  "./img/SVG/star.svg",
  "./img/SVG/sun.svg",
  "./img/SVG/target.svg",
  "./img/SVG/tasbih.svg",
  "./img/SVG/terminal.svg",
  "./img/SVG/text.svg",
  "./img/SVG/trash.svg",
  "./img/SVG/trending-up.svg",
  "./img/SVG/user.svg",
  "./img/SVG/volume-x.svg",
  "./img/SVG/volume.svg",
  "./img/SVG/wifi-off.svg",
  "./img/SVG/wifi.svg",
  "./img/SVG/x.svg",
  "./img/SVG/x-circle.svg",
  "./img/SVG/zap.svg",
];

// ===== Optional heavy content (NOT precached on install) =====
// The full hadith books (~58 MB), the tafsir books (~60 MB) and the bundled
// recordings (~70 MB) are too heavy to force on every visitor at install.
// Instead they are fetched on demand — either lazily when first opened (the
// fetch handler caches them), or in bulk via the "Download for offline" modal
// in index.html (js/offline-download.js reads this list straight from here).
const OPTIONAL_ASSETS = [
  "./assets/hadith/bukhari.json",
  "./assets/hadith/muslim.json",
  "./assets/hadith/abudawud.json",
  "./assets/hadith/tirmidhi.json",
  "./assets/hadith/nasai.json",
  "./assets/hadith/ibnmajah.json",
  "./assets/hadith/riyad_assalihin.json",
  "./assets/hadith/bulugh_almaram.json",
  "./assets/hadith/mishkat_almasabih.json",
  "./assets/hadith/aladab_almufrad.json",
  "./assets/hadith/shamail_muhammadiyah.json",
  "./assets/hadith/nawawi40.json",
  "./assets/hadith/nawawi40-matn.json",
  "./assets/hadith/qudsi40-matn.json",
  "./assets/hadith/qudsi40.json",

  // The translations of Hisn al-Muslim and the two Forties (js/hadith-book.js). A reader
  // needs one language of them: cached when a page asks for it, not at install.
  "./assets/book-tr/hisn/bn.json",
  "./assets/book-tr/hisn/ckb.json",
  "./assets/book-tr/hisn/es.json",
  "./assets/book-tr/hisn/fa.json",
  "./assets/book-tr/hisn/fr.json",
  "./assets/book-tr/hisn/hi.json",
  "./assets/book-tr/hisn/id.json",
  "./assets/book-tr/hisn/ml.json",
  "./assets/book-tr/hisn/tr.json",
  "./assets/book-tr/hisn/ur.json",
  "./assets/book-tr/nawawi/bn.json",
  "./assets/book-tr/nawawi/ckb.json",
  "./assets/book-tr/nawawi/es.json",
  "./assets/book-tr/nawawi/fa.json",
  "./assets/book-tr/nawawi/fr.json",
  "./assets/book-tr/nawawi/hi.json",
  "./assets/book-tr/nawawi/id.json",
  "./assets/book-tr/nawawi/ml.json",
  "./assets/book-tr/nawawi/tr.json",
  "./assets/book-tr/nawawi/ur.json",
  "./assets/book-tr/qudsi/bn.json",
  "./assets/book-tr/qudsi/ckb.json",
  "./assets/book-tr/qudsi/es.json",
  "./assets/book-tr/qudsi/fa.json",
  "./assets/book-tr/qudsi/fr.json",
  "./assets/book-tr/qudsi/hi.json",
  "./assets/book-tr/qudsi/id.json",
  "./assets/book-tr/qudsi/ml.json",
  "./assets/book-tr/qudsi/tr.json",
  "./assets/book-tr/qudsi/ur.json",

  // Tafsir books (SQLite, ~60 MB) — opened from the tafsir sheet of the mushaf.
  "./db/tafsir-saadi.db",
  "./db/tafsir-baghawi.db",
  "./db/tafsir-qortobi.db",
  "./db/tafsir-ibn-kathir.db",

  // Bundled recordings (~70 MB): adhan, morning/evening azkar, ruqyah, sleep azkar.
  "./assets/azan.mp3",
  "./assets/adhan/qetami.mp3",
  "./assets/adhan/a121.mp3",
  "./assets/adhan/a123.mp3",
  "./assets/adhan/a128.mp3",
  "./assets/adhan/a129.mp3",
  "./assets/adhan/a133.mp3",
  "./assets/adhan/a138.mp3",
  "./assets/adhan/a141.mp3",
  "./assets/adhan/a142.mp3",
  "./assets/adhan/a149.mp3",
  "./assets/adhan/a150.mp3",
  "./assets/dua_shaarawi.mp3",
  "./assets/dua_mishary.mp3",
  "./assets/media/Azkar-morning.mp3",
  "./assets/media/Azkar-night.mp3",
  "./assets/media/rokia06.mp3",
  "./assets/media/sleep-zikr/ar_99.mp3",
  "./assets/media/sleep-zikr/ar_100.mp3",
  "./assets/media/sleep-zikr/ar_101.mp3",
  "./assets/media/sleep-zikr/ar_102.mp3",
  "./assets/media/sleep-zikr/ar_103.mp3",
  "./assets/media/sleep-zikr/ar_104.mp3",
  "./assets/media/sleep-zikr/ar_105.mp3",
  "./assets/media/sleep-zikr/ar_106.mp3",
  "./assets/media/sleep-zikr/ar_107.mp3",
  "./assets/media/sleep-zikr/ar_108.mp3",
  "./assets/media/sleep-zikr/ar_109.mp3",
  "./assets/media/sleep-zikr/ar_110.mp3",
  "./assets/media/sleep-zikr/ar_111.mp3",
];

// Everything the "Download for offline" modal pulls: the full app shell plus the
// heavy books. Kept here so sw.js stays the single source of truth for what a
// complete offline install contains.
const FULL_OFFLINE_ASSETS = STATIC_ASSETS.concat(OPTIONAL_ASSETS);

// ===== Cross-origin runtime dependencies =====
// The app pulls a few libraries and web-fonts from CDNs. These can't be
// listed in STATIC_ASSETS the same way (opaque/cors), and the previous
// fetch handler only cached same-origin ("basic") responses — so anything
// from these hosts silently failed offline. We now cache them at runtime
// (cache-first) so every important page works fully offline after one visit.
const CACHEABLE_CDN_HOSTS = [
  "fonts.googleapis.com", // @font-face CSS (Tajawal / Amiri)
  "fonts.gstatic.com", // the actual font files referenced by that CSS
  "cdnjs.cloudflare.com", // sql.js (offline Quran / tafsir / mushaf DBs)
  "cdn.jsdelivr.net", // hls.js (radio player)
];

function isCacheableCrossOrigin(url) {
  return CACHEABLE_CDN_HOSTS.some(
    (h) => url.hostname === h || url.hostname.endsWith("." + h),
  );
}

const DEEP_LINKS = {
  prayer: "./pages/quran.html",
  azkar: "./pages/azkar.html",
  kahf: "./pages/quran.html?surah=18",
  masbaha: "./pages/masbaha.html",
  hisn: "./pages/hisn.html",
  radio: "./pages/radio.html",
  default: "./index.html",
};

// ===== Install: cache static assets =====
// Fetched in small parallel batches (one-by-one took minutes on a slow link,
// and an install that never finishes means no offline layer at all).
// "no-cache" revalidates against the HTTP cache, so a new version never
// precaches a stale copy and unchanged files cost a 304, not a download.
const PRECACHE_CONCURRENCY = 8;

async function precacheOne(cache, asset) {
  try {
    const response = await fetch(asset, { cache: "no-cache" });
    if (response.ok) {
      await cache.put(asset, response);
      return true;
    }
    console.warn(`⚠️ Failed to cache: ${asset} (Status: ${response.status})`);
  } catch (err) {
    console.warn(`🚨 Network error while caching: ${asset}`, err);
  }
  return false;
}

async function precacheAll(cache, assets) {
  let next = 0;
  let failed = [];
  const worker = async () => {
    while (next < assets.length) {
      const asset = assets[next++];
      if (!(await precacheOne(cache, asset))) failed.push(asset);
    }
  };
  await Promise.all(Array.from({ length: PRECACHE_CONCURRENCY }, worker));
  // One more pass for whatever a flaky connection dropped.
  const retry = failed;
  failed = [];
  for (const asset of retry) {
    if (!(await precacheOne(cache, asset))) failed.push(asset);
  }
  return failed;
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      const failed = await precacheAll(cache, STATIC_ASSETS);
      // Preserve previously saved full Hadith books across this UI-only upgrade.
      // Only known compatible recent shell versions (book files unchanged).
      // Copy before activation removes old shells. A failed copy must not
      // activate a worker that would discard the sole saved copy.
      const keys = await caches.keys();
      // The reader's own book translations: fetched again, so that corrections arrive, or
      // copied when the network fails.
      for (const key of keys.filter(
        (k) => k.startsWith("zad-muslim-") && k !== CACHE_NAME,
      )) {
        const oldCache = await caches.open(key);
        for (const asset of OPTIONAL_ASSETS.filter((a) =>
          a.startsWith("./assets/book-tr/"),
        )) {
          const saved = await oldCache.match(asset);
          if (!saved || (await cache.match(asset))) continue;
          if (!(await precacheOne(cache, asset))) await cache.put(asset, saved);
        }
      }
      for (const oldName of [
        "zad-muslim-v329",
        "zad-muslim-v328",
        "zad-muslim-v327",
        "zad-muslim-v326",
        "zad-muslim-v325",
        "zad-muslim-v324",
        "zad-muslim-v323",
        "zad-muslim-v322",
        "zad-muslim-v321",
        "zad-muslim-v320",
        "zad-muslim-v319",
        "zad-muslim-v318",
        "zad-muslim-v317",
        "zad-muslim-v316",
        "zad-muslim-v315",
        "zad-muslim-v314",
        "zad-muslim-v313",
        "zad-muslim-v312",
        "zad-muslim-v311",
        "zad-muslim-v310",
        "zad-muslim-v309",
        "zad-muslim-v308",
        "zad-muslim-v307",
        "zad-muslim-v306",
        "zad-muslim-v305",
        "zad-muslim-v304",
        "zad-muslim-v303",
        "zad-muslim-v302",
        "zad-muslim-v301",
        "zad-muslim-v300",
        "zad-muslim-v299",
        "zad-muslim-v298",
        "zad-muslim-v297",
        "zad-muslim-v296",
      ]) {
        if (!keys.includes(oldName)) continue;
        const oldCache = await caches.open(oldName);
        for (const asset of OPTIONAL_ASSETS.filter((a) =>
          a.startsWith("./assets/hadith/"),
        )) {
          const key = new URL(asset, self.registration.scope).href;
          if (await cache.match(key)) continue;
          const saved = await oldCache.match(key, { ignoreSearch: true });
          if (saved && saved.ok && saved.status === 200)
            await cache.put(key, saved);
        }
      }
      console.log(
        `✅ Precache done: ${STATIC_ASSETS.length - failed.length}/${STATIC_ASSETS.length}`,
      );
    }),
  );
});

// ===== Activate: clean old caches =====
// Cache Storage is shared by every app on this origin (solimananas.github.io),
// so only the app's own versioned shell caches may be deleted here. Anything
// else (offline Quran downloads, audio, push schedule, other apps' caches)
// is left alone.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith("zad-muslim-") && key !== CACHE_NAME,
            )
            .map((key) => caches.delete(key)),
        ),
      ),
  );
  console.log("✅ SW activated");
  return self.clients.claim();
});

// ===== Audio: offline playback =====
// <audio> asks for byte ranges ("Range: bytes=0-", then more on every seek).
// The Cache API can't store the 206 answers, so before this the audio cache
// stayed empty and nothing played offline. Now:
//   • a cached full copy answers any range itself (206 slices — Safari refuses
//     to play without them, and seeking needs them everywhere);
//   • a readable response that carries the whole file — a plain 200, or the
//     usual 206 for "bytes=0-" — is stored as a full copy while it plays.
// Cross-origin audio requested without CORS is opaque and can't be stored
// here; pages that download a track put it in AUDIO_CACHE themselves.
async function findCachedAudio(href) {
  const opts = { ignoreVary: true };
  const audioCache = await caches.open(AUDIO_CACHE);
  let hit = await audioCache.match(href, opts);
  // Also the app cache ("download all" stores bundled recordings there) and
  // any download cache a page keeps.
  if (!hit) hit = await caches.match(href, opts);
  if (!hit) {
    // Retry URLs carry a throw-away "_r=" parameter (pages/audio.html).
    const clean = href.replace(/([?&])_r=\d+(&|$)/, (m, a, b) => (b ? a : ""));
    if (clean !== href)
      hit =
        (await audioCache.match(clean, opts)) ||
        (await caches.match(clean, opts));
  }
  // Only a complete, readable body can be sliced.
  return hit && hit.status === 200 && hit.type !== "opaque" ? hit : null;
}

async function rangeResponse(full, rangeHeader) {
  const blob = await full.blob();
  const size = blob.size;
  const m = /^bytes=(\d*)-(\d*)$/.exec((rangeHeader || "").trim());
  if (!m || (m[1] === "" && m[2] === ""))
    return new Response(blob, { status: 200, headers: full.headers });

  let start, end;
  if (m[1] === "") {
    // "bytes=-500": the last 500 bytes
    start = Math.max(0, size - Number(m[2]));
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start >= size || start > end) {
    return new Response("", {
      status: 416,
      headers: { "Content-Range": `bytes */${size}` },
    });
  }

  const type = full.headers.get("Content-Type") || "audio/mpeg";
  return new Response(blob.slice(start, end + 1, type), {
    status: 206,
    statusText: "Partial Content",
    headers: {
      "Content-Type": type,
      "Content-Length": String(end - start + 1),
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Accept-Ranges": "bytes",
    },
  });
}

// A 206 that starts at byte 0 and runs to the end is the whole file.
function isWholeFile206(res) {
  const m = /^bytes 0-(\d+)\/(\d+)$/.exec(
    res.headers.get("Content-Range") || "",
  );
  return !!m && Number(m[1]) + 1 === Number(m[2]);
}

async function storeFullAudio(href, res) {
  try {
    const headers = new Headers();
    const type = res.headers.get("Content-Type");
    if (type) headers.set("Content-Type", type);
    const cache = await caches.open(AUDIO_CACHE);
    // Stored as a plain 200 keyed by URL; the put fails (and nothing is kept)
    // if the download is cut short, so a partial file is never served later.
    await cache.put(href, new Response(res.body, { status: 200, headers }));
    await trimAudioCache(cache);
  } catch (_) {
    /* aborted download, quota… — play from the network next time */
  }
}

async function handleAudio(event) {
  const req = event.request;
  const range = req.headers.get("range");

  const cached = await findCachedAudio(req.url);
  if (cached) return range ? rangeResponse(cached, range) : cached;

  try {
    const response = await fetch(req);
    if (
      response.type !== "opaque" &&
      (response.status === 200 ||
        (response.status === 206 && isWholeFile206(response)))
    ) {
      event.waitUntil(storeFullAudio(req.url, response.clone()));
    }
    return response;
  } catch (_) {
    return new Response("", { status: 503, statusText: "Offline" });
  }
}

// ===== Fetch handler =====
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (
    url.origin === self.location.origin &&
    url.pathname.startsWith("/_capacitor_file_/")
  )
    return;

  // Install metadata is browser-owned UI. Refresh it online instead of
  // allowing an older cache to keep an old description or screenshot.
  const installFiles = [
    "manifest.json",
    "install-v300.webmanifest",
    "install-poster-v300.webp",
    "install-poster-wide-v300.webp",
    "poster.webp",
    "poster-wide.webp",
  ];
  const installPath = installFiles.find(
    (file) =>
      url.href.split("?")[0] === new URL(file, self.registration.scope).href,
  );
  if (installPath) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const key = new URL(installPath, self.registration.scope).href;
        try {
          const fresh = await fetch(req, { cache: "no-cache" });
          if (fresh.ok) {
            try {
              await cache.put(key, fresh.clone());
            } catch (_) {
              /* storage unavailable */
            }
            return fresh;
          }
        } catch (_) {
          /* offline: use only this app's current shell */
        }
        return (
          (await cache.match(key)) || new Response("Offline", { status: 503 })
        );
      })(),
    );
    return;
  }

  // --- GitHub release audio: leave to the browser ---
  // Release downloads redirect to short-lived signed URLs on the asset hosts,
  // and the browser then sends range requests to those directly. Answered from
  // the SW they come back opaque (so never cached) and seeking breaks playback.
  if (
    (url.hostname === "github.com" &&
      url.pathname.includes("/releases/download/")) ||
    url.hostname === "release-assets.githubusercontent.com" ||
    url.hostname === "objects.githubusercontent.com"
  ) {
    return;
  }

  // --- Recordings of the tajweed mutun (pages/tajweed.html): leave to the browser ---
  // archive.org redirects each request to one of several data nodes; through the
  // SW every range request came back opaque (never cached), paid the redirect
  // again on each seek and could mix nodes, which browsers refuse for media.
  // The page keeps its own saved copies (quran-offline-tajweed-v1, blob: URLs).
  if (
    url.hostname.endsWith("archive.org") &&
    /\/(qurani-tohfat-alatfal|qurani-matn-al-jazariyyah)\//.test(url.pathname)
  ) {
    return;
  }

  // --- Audio files: cache-first, byte ranges served from the cached copy ---
  if (
    url.pathname.endsWith(".mp3") ||
    url.hostname.includes("mp3quran") ||
    url.hostname.includes("archive.org")
  ) {
    event.respondWith(handleAudio(event));
    return;
  }

  // --- API calls: network-first, no caching (let client handle) ---
  // Live radio streams never end and can't be cached: let the browser talk to
  // the stream hosts directly instead of piping them through the SW.
  if (
    url.hostname === "qurango.net" ||
    url.hostname.endsWith(".qurango.net") ||
    url.hostname.endsWith(".itworkscdn.net") ||
    url.hostname === "radiojar.com" ||
    url.hostname.endsWith(".radiojar.com") ||
    url.hostname.endsWith(".webvideocore.net") ||
    url.hostname === "radio.xecod.com" ||
    url.hostname === "quran-stream-proxy.solimananas2012.workers.dev"
  ) {
    return;
  }

  if (
    url.hostname.includes("api.alquran.cloud") ||
    url.pathname.endsWith(".m3u8") ||
    url.pathname.endsWith(".onnx")
  ) {
    return;
  }

  // --- HTML pages: stale-while-revalidate ---
  if (
    req.mode === "navigate" ||
    req.headers.get("accept")?.includes("text/html")
  ) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        // Pages are static files: "azkar.html?type=morning" and "azkar.html"
        // are the same document. One cache entry per page (keyed without the
        // query) — deep links hit the precached copy offline, and the cache
        // doesn't fill up with a copy per ?surah=/?page= value.
        const pageKey =
          url.origin === self.location.origin
            ? url.origin + url.pathname
            : req.url;
        const save = (res) => {
          if (res && res.ok && !res.redirected) return cache.put(pageKey, res);
        };

        let cached = await cache.match(pageKey);
        if (!cached) cached = await cache.match(req, { ignoreSearch: true });

        if (cached) {
          // Serve the cached copy immediately; revalidate in the background.
          event.waitUntil(
            fetch(req)
              .then(save)
              .catch(() => {}),
          );
          return cached;
        }

        try {
          const res = await fetch(req);
          event.waitUntil(Promise.resolve(save(res.clone())).catch(() => {}));
          return res;
        } catch (e) {
          // Offline with nothing cached for this URL — show the styled
          // fallback page (it explains the connection is down) instead of a
          // bare browser error.
          return (
            (await cache.match("./404.html")) ||
            new Response("Offline", {
              status: 503,
              statusText: "Service Unavailable",
              headers: { "Content-Type": "text/plain" },
            })
          );
        }
      }),
    );
    return;
  }

  // --- Static assets: cache-first, network fallback ---
  event.respondWith(
    // Exact match first, then ignore the query string. Some pages request
    // assets with a cache-busting suffix (e.g. json/audio-01.json?v=169…),
    // which would otherwise never match the precached copy and would fail
    // hard when offline.
    caches
      .match(req)
      .then((exact) => exact || caches.match(req, { ignoreSearch: true }))
      .then(
        (cacheRes) =>
          cacheRes ||
          fetch(req)
            .then((networkRes) => {
              // Cache same-origin assets (basic) AND the allow-listed CDN/font
              // hosts. CDN <script>/<link>/font requests are no-cors, so they come
              // back "opaque" (status 0) — cache those too so the app's libraries
              // and web-fonts survive going offline after the first visit.
              const cacheable =
                networkRes &&
                ((networkRes.status === 200 && networkRes.type === "basic") ||
                  (isCacheableCrossOrigin(url) &&
                    (networkRes.ok || networkRes.type === "opaque")));
              if (cacheable) {
                const copy = networkRes.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
              }
              return networkRes;
            })
            .catch(
              () =>
                new Response("Offline", {
                  status: 503,
                  statusText: "Service Unavailable",
                  headers: { "Content-Type": "text/plain" },
                }),
            ),
      ),
  );
});

// ===== Bulk offline download (driven by the modal in index.html) =====
// The page opens a MessageChannel and posts { type: "ZAD_CACHE_ALL" } (or
// "ZAD_CACHE_STATUS"). Progress and completion are reported back on the same
// port so the UI can render a live progress bar. Doing the fetching here keeps
// the full asset list in one place (sw.js) and lets downloads continue briefly
// even while the user navigates between the app's pages.
self.addEventListener("message", (event) => {
  const msg = event.data || {};
  const reply = (m) => {
    if (event.ports && event.ports[0]) event.ports[0].postMessage(m);
  };

  if (msg.type === "ZAD_GET_BUILD_VERSION") {
    reply({
      type: "ZAD_BUILD_VERSION",
      version: CACHE_NAME.replace("zad-muslim-", ""),
    });
    return;
  }

  if (msg.type === "ZAD_CACHE_STATUS") {
    event.waitUntil(reportCacheStatus(reply));
    return;
  }

  if (msg.type === "ZAD_CACHE_ALL") {
    event.waitUntil(cacheAllOffline(reply));
    return;
  }

  // Legacy hook kept for any caller still asking the SW to activate immediately.
  if (msg.type === "SKIP_WAITING") self.skipWaiting();
});

async function reportCacheStatus(reply) {
  try {
    const cache = await caches.open(CACHE_NAME);
    const results = await Promise.all(
      FULL_OFFLINE_ASSETS.map(async (url) => {
        const m =
          (await cache.match(url)) ||
          (await cache.match(url, { ignoreSearch: true }));
        return m ? 1 : 0;
      }),
    );
    const cached = results.reduce((a, b) => a + b, 0);
    reply({
      type: "ZAD_CACHE_STATUS_RESULT",
      cached,
      total: FULL_OFFLINE_ASSETS.length,
    });
  } catch (e) {
    reply({
      type: "ZAD_CACHE_STATUS_RESULT",
      cached: 0,
      total: FULL_OFFLINE_ASSETS.length,
      error: e.message,
    });
  }
}

async function cacheAllOffline(reply) {
  const cache = await caches.open(CACHE_NAME);
  const assets = FULL_OFFLINE_ASSETS;
  const total = assets.length;
  let done = 0;
  let failed = 0;
  let bytes = 0;

  reply({ type: "ZAD_CACHE_PROGRESS", done, total, failed, bytes });

  for (const url of assets) {
    try {
      // Reuse an already-cached copy instead of re-downloading it.
      let res = await cache.match(url);
      if (!res) {
        res = await fetch(url, { cache: "no-cache" });
        if (res && res.ok) {
          await cache.put(url, res.clone());
        } else {
          failed++;
        }
      }
      if (res) {
        const len = Number(res.headers.get("content-length"));
        if (!Number.isNaN(len) && len > 0) bytes += len;
      }
    } catch (_) {
      failed++;
    }
    done++;
    reply({ type: "ZAD_CACHE_PROGRESS", done, total, failed, bytes, url });
  }

  // Note: storage persistence must be requested from the page (Window context),
  // which the modal does before starting — StorageManager.persist() is not
  // available inside a service worker.
  reply({ type: "ZAD_CACHE_DONE", done, total, failed, bytes });
}

// ===== Periodic schedule refresh =====
// Wakes ~daily (Chromium, installed PWAs) to re-upload a fresh 30-day schedule
// from the context the page persisted — so pushes keep flowing even if the
// user doesn't open the app past the schedule horizon.
self.addEventListener("periodicsync", (event) => {
  if (event.tag === "refresh-push-schedule") {
    event.waitUntil(refreshPushSchedule());
  }
});

async function refreshPushSchedule() {
  try {
    const cache = await caches.open(PUSH_CTX_CACHE);
    const res = await cache.match("./__push-ctx");
    if (!res) return;
    const ctx = await res.json();
    if (!ctx || !ctx.serverUrl) return;

    const subscription = await self.registration.pushManager.getSubscription();
    if (!subscription) return;

    const schedule =
      typeof buildNotificationSchedule === "function"
        ? buildNotificationSchedule(ctx, ctx.scheduleDays || 30)
        : [];
    if (!schedule.length) return; // disabled or no location — nothing to refresh

    await fetch(`${ctx.serverUrl}/subscribe`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscription,
        userId: ctx.userId,
        tzOffset: new Date().getTimezoneOffset(),
        schedule,
      }),
    });
    console.log(
      `🔄 periodicsync: schedule refreshed (${schedule.length} events)`,
    );
  } catch (e) {
    console.warn("periodicsync refresh failed:", e.message);
  }
}

// ===== Push notification receive =====
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: "🔔 Zad Al-Muslim", body: "تذكير جديد" };
  }

  const notificationData = data.data || {};
  const targetUrl =
    notificationData.url ||
    DEEP_LINKS[notificationData.type] ||
    DEEP_LINKS.default;

  // Contextual primary action — the schedule tags double as the type
  // (prayer-fajr, pre-asr, azkar-morning, friday-kahf, …).
  const type = notificationData.type || data.tag || "default";
  let openTitle = "فتح";
  if (type.startsWith("azkar")) openTitle = "📿 اقرأ الأذكار";
  else if (
    type.startsWith("prayer") ||
    type.startsWith("pre-") ||
    type.startsWith("post-")
  )
    openTitle = "🕌 مواقيت الصلاة";
  else if (type.includes("kahf")) openTitle = "📖 اقرأ سورة الكهف";

  const options = {
    body: data.body || "زاد المسلم",
    icon: "./icons/icon-192.png",
    // Android draws the small icon from the badge's shape alone, so it has
    // to be a white outline on a transparent background (the full-colour app
    // icon showed as a plain white square).
    badge: "./icons/badge-96.png",
    vibrate: [200, 100, 200],
    tag: data.tag || "zad-muslim",
    renotify: true,
    data: {
      url: targetUrl,
      type: type,
    },
    actions: [
      { action: "open", title: openTitle },
      { action: "dismiss", title: "إغلاق" },
    ],
  };

  console.log("📨 Push received:", data.title);
  event.waitUntil(
    self.registration.showNotification(
      data.title || "🔔 Zad Al-Muslim",
      options,
    ),
  );
});

// ===== Notification click handler =====
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  if (event.action === "dismiss") return;

  const targetUrl = event.notification.data?.url || DEEP_LINKS.default;
  const target = new URL(targetUrl, self.location.href);
  // A prayer notification tells the page which adhan to play and when it was
  // shown, so a tap soon after the prayer plays it (js/notifications.js).
  const prayerTag = /^prayer-(fajr|dhuhr|asr|maghrib|isha)$/.exec(
    event.notification.tag || "",
  );
  if (prayerTag) {
    target.searchParams.set("adhan", prayerTag[1]);
    target.searchParams.set(
      "at",
      String(event.notification.timestamp || Date.now()),
    );
  }
  const fullTargetUrl = target.href;

  console.log("👆 Notification clicked, opening:", fullTargetUrl);

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        const targetPath = new URL(fullTargetUrl).pathname;
        for (const client of clientList) {
          const clientPath = new URL(client.url).pathname;
          if (clientPath === targetPath) {
            client.navigate(fullTargetUrl);
            return client.focus();
          }
        }
        return clients.openWindow(fullTargetUrl);
      }),
  );
});

console.log("✅ Service Worker " + CACHE_NAME + " loaded");
