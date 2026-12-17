# Home page: refined glass look

What changed on `index.html`, and why.

## Background

- The purple dark theme draws a vibrant CSS mesh gradient (magenta on the left,
  violet at the top, cyan at the bottom, deep navy corners) in place of
  `images/Background-dark.webp`.
  It has no image to download and no animation, and stays fixed while the page scrolls.
- `--bg-base` stays `#0F172A`, so the first paint is unchanged.
- Light, sepia and black keep their own backgrounds and cards.

## Cards and grid

- Grid view (`body.home-compact`) is 3 cards per row, icons on top (40 to 56 px),
  compact padding, labels that wrap without being cut. It is the default for everyone:
  the choice is saved under a new key, `homeGridView`, so a list view saved by the
  earlier layout doesn't carry over. In the 2-per-row list, الأربعون القدسية is hidden
  since الحديث الشريف holds it.
- تسميع القرآن is a thin bar across the whole row under the six Quran cards, drawn
  like a banner in every theme (a light teal to indigo to violet gradient, a lavender edge), with a
  large gold microphone (`icons/home/tasmee.webp`), the line «اختبر حفظك وراجع
  تلاوتك» and a chevron. Any other card left alone on the last row sits in the middle
  column.
- In the purple theme the cards are frosted glass (a 135° white gradient from 10 % to
  2.5 %, 16 px blur, saturate 125 %, a light edge with inner highlights). Without `backdrop-filter`, or with reduced transparency, they
  fall back to a solid `rgba(29, 34, 62, 0.88–0.94)`.
- Hover lifts a card by 2 px, a press scales it to 0.97, keyboard focus shows a violet
  outline; none of it moves under reduced motion.

## Sections

1. القرآن والتلاوة: الاستماع، الإذاعة، التحفيظ، الرقية، الختمة، تعلم التجويد، تسميع
2. الأذكار والأدعية: الصباح، المساء، حصن المسلم، النوم، بعد الصلاة، بستان الدعاء
3. الحديث وعلومه: موسوعة الحديث، الأربعون النووية، الأربعون القدسية
4. أدوات وخدمات: المسبحة، اتجاه القبلة، ثبات، تعلم النحو، صانع الفيديو، مركز التحميل

Each heading has a short cyan to violet bar in the purple theme.

## New features

The red «جديد» badges are gone. A new feature can carry
`<span class="new-dot" data-new="<id>" aria-hidden="true"></span>`: a small gold dot
that disappears for good once the card is opened (`localStorage` key `seen_new_<id>`).

## Continue-reading card

The label keeps «لا تهجر القرآن ، واصل القراءة», and the time since the last page uses
natural Arabic forms: منذ قليل، منذ دقيقتين، منذ ٣ دقائق، منذ ساعة، منذ ساعتين،
منذ ٣ ساعات، بالأمس، منذ يومين … (keys `quran_hero_*` in every locale).

## Bottom bar and status bar

- The bottom bar has five items: القرآن، المسبحة، الأذكار، إنجازاتي، الإعدادات.
  المسبحة (a bead icon) takes the place of اللغة, which stays in the settings sheet.
  الأذكار takes the place of المواقيت and opens a small sheet with أذكار الصباح،
  المساء، النوم، بعد الصلاة، حصن المسلم and بستان الدعاء; the prayer card still opens
  the prayer times. In the purple theme the bar uses the same frosted glass with a
  lavender active tab.
- The prayer card and prayer times show a saved city in the app language: «Dubai»
  reads «دبي» in Arabic, matched by coordinates in `data/cities.js`.
- The status bar colour (`theme-color`) follows the theme: `#0b1020` in purple.

## Mushaf picker

«طريقة عرض المصحف» shows two rows, each with an icon, a name and a one-line hint
(مصحف المدينة: pages as in the printed mushaf; المصحف النصي: clear text you can enlarge),
and a switch to remember the choice.

Settings has a «طريقة عرض المصحف» row that shows the saved choice («يسألك عند كل
فتح» when nothing is saved). Tapping it opens the same picker: picking a mushaf with
the switch on saves it, and turning the switch off clears it, without opening the
mushaf.

## Not touched

Prayer times calculation and artwork, the Quran reader, audio, the database and the
other pages.
