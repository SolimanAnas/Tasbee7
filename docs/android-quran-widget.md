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
