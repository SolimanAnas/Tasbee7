# Tasmee page: Quran marks, text size and the mistakes list

The live tasmee screen (`pages/quran.html?tasmee=1`, `js/quran/tasmee-pro-v2.js`, `css/tasmee-pro-v2.css`).

## Quran marks

The page is drawn in the KFGQPC font UthmanicHafs, which is made for the King Fahd Complex "QPC Hafs" encoding. The words used to come from `data/quran.json` (Tanzil encoding), and that font draws Tanzil's small high rounded zero (U+06DF, as in كَانُوا۟ and أُو۟لَٰٓئِكَ) as a black dotted circle.

The page now draws each word from `data/quran-qpc.json`, as the text mushaf and Takrar do. `QuranTextSource.qpcTokens` (`js/quran-text-source.js`) gives one QPC string for each `quran.json` word, so the layout rects and the recitation matching stay as they were: matching still uses the `quran.json` words. The two texts differ in three ways the function handles:

- QPC keeps a pause mark on its word, Tanzil writes it as a word of its own. That rect is left empty.
- Six ayahs split a word differently (بَعْدَمَا / بَعۡدَ مَا in 2:181, لَوْ مَا / لَوۡمَا in 15:7, مَا لِىَ / مَالِيَ in 27:20, and 8:6, 13:37, 36:22).
- Anything else that does not have exactly the same letters is refused, and that ayah keeps its `quran.json` words.

`tests/node/quran-text-source.test.cjs` checks all 6,236 ayahs.

## Text size

`_v2FitFont` used to size the text from the row height (52 % of it), which on a phone left the words small with wide gaps between lines. It now measures the widest line and makes the text as large as that line allows, up to 70 % of the row height. When the rows are still much taller than the text needs (short pages, wide screens), the page closes its rows up (`.compact`) and centres itself. The page and stage margins are smaller, and words on a line sit a little closer (0.14 em, was 0.18 em).

## Mistakes list

Both mistakes counts (in the header and in the bottom bar) are buttons. They open a list of this session's mistakes:

- One row for each ayah with words that were not recited, with each word as a button. Tapping a word closes the list and makes that word glow on the page. Words from an earlier page show the page number.
- One row for each passage that was recited from another place.

The count is now the length of that list. A missed word that is hidden again with the back buttons, to be recited again, leaves the list.
