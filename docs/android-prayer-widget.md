# Android launcher prayer widget

Tasbee7 is the source for the JavaScript bridge and prayer calculations. The
[paired Android wrapper change](https://github.com/SolimanAnas/Zad-Al-Muslim/pull/4)
registers the native provider and launcher layout.

- The browser, installed PWA, and older Android wrapper do not load the bridge.
- When available, Zad passes 14 days of display times to the Android widget.
  These use the configured location, calculation method, and Asr setting.
  The shared snapshot does not contain coordinates.
- Use the updated Tasbee7 files in the wrapper's bundled `www/`, then run
  `npx cap sync android` in the wrapper and rebuild. A web deploy alone does
  not add a launcher widget. Keep both changes together in the Android build.
- Confirm on the target phone: add **Prayer times / مواقيت الصلاة**, compare
  all six times, test waking Zad from the widget, resize it, and verify the
  transparent space around the frame against the current wallpaper.

Focused test: `node tests/node/native-prayer-widget.test.cjs`.
