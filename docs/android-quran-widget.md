# Android Quran continue-reading widget

Tasbee7 supplies the Android launcher widget with display-only reading progress
from the Quran hero and both Quran readers. The browser and existing PWA do not
load the launcher bridge. Only the matching Capacitor app registers the plugin.

The launcher tile uses the existing hero artwork. Tapping resumes the saved
page in the same scanned or text reader. With no reading position, the app
uses its regular Quran entry action.

Bundle this Tasbee7 revision in the paired Zad Android wrapper before
`npx cap sync android` and rebuild. Do not substitute the new app ID as an
update to the existing Play listing.

Focused test: `node tests/node/native-quran-widget.test.cjs`. Device checks:
advance a page in each reader, go to the launcher without revisiting the home
screen, read the widget values, tap from a warm and a cold app, then resize.
Verify it also opens the Quran entry action on a clean profile.

## Small launcher widgets

- **أذكار اليوم** chooses morning, evening, or bedtime by device time. Tapping
  opens the displayed list. The tile counts completed items rather than
  repetitions, and hides progress until a current-day read is available.
- **المسبحة** adds one «سبحان الله» directly on the launcher. The count appears
  immediately; a durable import merges launcher taps into Zad’s existing daily
  history without changing the user’s active dhikr or replaying totals.

Run `node tests/node/native-adhkar-widget.test.cjs` and
`node tests/node/native-tasbih-widget.test.cjs`. On a phone, verify the selected
adhkar list, compare completed items after a partial repetition, and test
offline Tasbih taps, reopening Zad, and the day boundary.
