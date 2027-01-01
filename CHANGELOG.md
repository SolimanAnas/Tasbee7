# Changelog

## Persistent full-Mushaf audio (next Android wrap)

- Completed recordings use app-private native files excluded from backup. Existing browser and older Android packages retain CacheStorage. Existing saved tracks migrate in bounded chunks, and their cached copies are removed only after verifying exact nonzero range bytes from the native file route. A narrowly scoped Android WebView handler correctly positions and bounds seek requests. Both audio layouts keep the same catalog and favorites. No changes to individual-surah exports or Android package identity.

## Malayalam and Persian, January 2027

- The app now speaks twelve languages. Malayalam and Persian cover every screen, dialog and setting the others do, with their own badge in the language sheet, localized surah, station and Islamic month names, and bundled fonts that also work offline, on image cards and in videos. Persian is laid out right to left and shows civil dates in the Iranian calendar.
- Each has a published Quran translation for the text mushaf, offline downloads and the video maker, all 6,236 verses: Cheriyamundam Abdul Hameed and Kunhi Mohammed Parappoor (Malayalam, Tanzil Project) and the Rowwad Translation Center (Persian, QuranEnc.com). The reader shows the source and version of the Persian one under the verse.
- Notification texts stay Arabic, as for the other languages. Web-only update.

## Hindi, Bengali, Indonesian, French and Spanish, 1 January 2027

- The app now speaks ten languages. The five new ones cover every screen, dialog and setting the others do, with their own badge in the language sheet, localized surah, station and Islamic month names, and bundled fonts for Hindi and Bengali that also work offline, on image cards and in videos.
- Each new language has a published Quran translation from the Tanzil Project, for the text mushaf, offline downloads and the video maker: Muhammad Farooq Khan and Muhammad Ahmed (Hindi), Zohurul Hoque (Bengali), the Indonesian Ministry of Religious Affairs, Muhammad Hamidullah (French) and Muhammad Isa García (Spanish). All 6,236 verses each.
- Arabic stays for the Quran, the adhkar and the hadith; their translations remain in English for these languages, as they are for Turkish.
- Every language not written in Arabic script now also shows surah names in its own letters in the khatma and Steadfast pages, its own time format in the prayer times list, and translated lines in the audio settings, the download page and the home settings that used to stay Arabic. Web-only update.

## Expanded Quran reciter catalog, 26 December 2026

- Added هزاع البلوشي (Hazza Al-Balushi) to both audio layouts using MP3Quran’s Hafs murattal catalog (reciter 231). All 91 published surah URLs were checked: direct HTTP 200, audio/mpeg, and CORS allowed. Unavailable surahs are omitted rather than substituted. Added عبدالعزيز سحيم (Abdelaziz Suhaim, Warsh) with 16 verified direct MP3 links from MP3Quran, without labeling unpublished tracks as available. Eight more reciters: إدريس أبكر، عبدالرحمن العوسي، عاصم اللحيدان، أيمن رشدي سويد (المصحف المعلم)، أحمد عيسى المعصراوي، فيصل الهاجري، حسين آل الشيخ، هشام الهراز (ورش). Use only the provider-listed recordings. Hazza also added to default favorites without changing a listener’s existing favorites. Web-only; saved audio and Hadith downloads remain intact.

## Radio station names and catalog parity, 25 December 2026

- English and Turkish radio names follow the station's Arabic identity rather than its position in the list; Makkah and Cairo no longer have swapped names. The other three languages retain Arabic station names.
- The standalone radio JSON matches the current JavaScript catalog, including Cairo's official stream metadata and Makkah first. No native changes; saved selections and downloads are preserved.

## Continuous playback when switching players, 25 December 2026

- Switching between the Quran audio player and radio opens the selected player as the playback host, so Continue Reading keeps its floating controls and playback. Web-only update.

## Approximate location only, 25 December 2026

- The Android app no longer asks for precise location. Prayer times and the Qibla work from an approximate position, and a small native bridge still reaches GPS on phones without network location. For the next Android release.
- Close to the Kaaba, the Qibla page warns that an approximate position can point the wrong way.

## Qibla with Location switched off, 25 December 2026

- When the phone's Location is off, the Qibla page now says so after a few seconds instead of staying on "Locating", continues by itself once Location is on, and lets you choose a city.
- The home page's location window does the same, instead of saying that permission was refused. Web-only update.

## Player widget previews, 25 December 2026

- Show the audio and radio player widgets in the Android widget picker, where their previews were blank. A new audio widget shows the default reciter's photo instead of headphones. For the next Android release.
- Accept the two reciter photos with an apostrophe in their file name.

## Android Back after page load, 25 December 2026

- Android Back no longer stops working on some page loads in the app, where it could also leave a playing player and cut the sound. Web-only update.

## Unified settings and offline options, 24 December 2026

- Match home settings, smart notifications and offline download dialogs across all four themes. Group settings, simplify navigation and use the approved gold-edged language artwork and native labels rather than national flags. Full Hadith books are opt-in; progress counts the selected files and existing saved books are preserved across the compatible release upgrade. Web-only update.

## Fixed Quran image position, 24 December 2026

- Keep the enlarged colored, Madina 1441 and Tajweed scans at the same vertical anchor when their mini-player or header appears. Playback highlights no longer force the scan upward. The player floats, with manual scroll space to reach the last lines and page number. Brown and green zoom remains unchanged.

## Android media session, 24 December 2026

- Restore notification, lock-screen and headset transport controls through one native session for the existing Quran, Audio, Radio and book players. Preserve the PWA and existing playback engine. Requires a native sync and rebuild; verify actual Android controls before release.

## Player widgets, one-row sizing, 24 December 2026

- Lower the native minimum height and fit the short layout on dense launcher grids. Keep both resizable, the wide layout intact, and preserve existing widget appearance and data across upgrades.

## Quran Radio, 24 December 2026

- Put Makkah first and restore Cairo using the official live broadcast, with a same-station relay fallback. Preserve saved selections, favorites and recents.

## Stable scanned Mushaf fit, 24 December 2026

- Keep the colored, Madina 1441 and Tajweed scans at their enlarged fit when the audio player or header changes visibility. Scroll the remaining lines and page number above the player instead of shrinking the image. Brown and green border zoom remains unchanged.

## Floating player on Back, 24 December 2026

- In the Android app, Back on the audio and radio pages always keeps the sound and shows the floating player, also while it is still connecting.
- Back at home over a playing recitation asks before exiting.

## Player widgets, two rows, 24 December 2026

- One row, one tall row and two row layouts no longer clip; artwork and titles read from the right.
- The layout follows the portrait size, and both widgets resize further. The wrapper sync upgrades all known previous widget layouts without overwriting local edits.

## Scanned Mushaf zoom, 24 December 2026

- Lock the reader viewport and keep the colored, Madina 1441, and Tajweed scans at their enlarged calibrated fit. The brown and green editions retain a single border-removal zoom level.

## Haramain reader, 24 December 2026

- Saved books now scroll continuously, zoom by pinch or double tap, hide the bars on a tap, and reopen where you stopped.
- A page slider and night pages were added.

## Compact player widgets, 24 December 2026

- Use size-aware horizontal layouts with prominent reciter/radio artwork, compact controls, light/dark adjustable backgrounds and expanded audio progress. Existing widget instance preferences and actions remain intact.

## Android pre-wrap fixes, 24 December 2026

- Audio and Radio widgets open their page under the live site's address, not the host root.
- `sync-prewrap` accepts an existing wrapper under its own Java namespace and its live-site data-transfer hook.

## Haramain library shortcut, 24 December 2026

- Open the Haramain library directly from the home page using a compact theme-aware banner under Hadith & Its Sciences.

## Android pre-wrap readiness, 24 December 2026

- Respect all four safe-area edges, including physical left/right notch clearance and navigation-bar clearance. Carry these measurements into continuous audio frames.
- Verify native camera permission, optional hardware features and browser-to-app transfer integration in the existing wrapper before rebuilding.

## Global status-bar safety, 24 December 2026

- Use the same live safe-area measurement on every app route, including the Quran readers and continuous audio frames. Refresh native insets on page entry/resume; normal browser tabs retain their original spacing.

## Android player widgets, 23 December 2026

- Add compact resizable 4×1 Quran Audio and Radio launcher widgets, individual light/dark and transparency settings, and real player transport controls through the existing Android WebView. The browser remains unchanged.

## Audio sepia, 23 December 2026

- Soften the background and restore ivory glass surfaces, muted bronze controls and stronger text contrast in both audio layouts. Leave light and dark modes unchanged.

## Compact book headers, 23 December 2026

- Use the same shorter full-width artwork with a transparent lower fade on Hisn al-Muslim, Dua, Nawawi, Qudsi, Arabic grammar and Tajweed. Preserve authors, reading controls, notes and audio.

## Hadith library, 23 December 2026

- Halve the library hero with a natural crop above the mosque skyline, a bold title, and no redundant branding. Keep book browsing and search unchanged.

## Quran Radio, 23 December 2026

- Keep the radio header and station picker clear of the Android status bar, matching the audio player. The normal browser retains its original spacing.

## Hadith library, 21 December 2026

- The library shows the six main collections as book covers and adapts the waterfront artwork to the selected theme.
- Search opens directly from the library. Book filters appear above the daily hadith, which hides during searches.
- The reader places the hadith number, grade and actions above the narration.

## Rescue mission, 19-20 December 2026

### Added
- Added a dialog explaining why microphone access is needed before the first request in Tasmee, with options to retry or keep reading if refused (#191).
- Added a cancel button during the Tasmee speech model download, a retry option after failure, and a plain message when the model cannot load offline (#192).
- Added page swipes in the main Mushaf’s Tasmee mode: swipe right for the next page or left for the previous page (#194).

### Fixed
- Limited service-worker cache cleanup to Zad Al-Muslim’s own caches so that cleanup leaves other apps’ offline caches alone (#180).
- Shortened prayer notification expiry and skipped stale events to prevent late alerts after reconnecting (#181).
- Stopped using Cairo times when no location is chosen so prayer times, alerts, and the adhan wait until a city or location is selected (#182).
- Kept the Tasmee dashboard and review headers below the status bar on edge-to-edge screens (#183).
- Clarified the Tasmee offline model download prompt to show the download size and offer a later button (#186).
- Prevented landscape audio and radio players from overflowing one screen and stopped the Arabic video maker header from clipping (#187).
- Updated notifications page text and cards to meet AA contrast in light and dark modes (#189).

### Internal
- Added an issue tracker plan page (#184).
- Configured Playwright to run with 4 workers (#185).
- Configured Playwright to retry once (#188).
- Stabilised video and sticker tests (#190, #195, #196).
- Updated the release checklist and separated shipped changes from outstanding device checks (#193).
- Redesigned the rescue tracker and preserved saved checklist edits (#200).
