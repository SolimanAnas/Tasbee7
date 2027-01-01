# Android launcher prayer widget

Tasbee7 is the source for the JavaScript bridge and prayer calculations. The
[paired Android wrapper change](https://github.com/SolimanAnas/Zad-Al-Muslim/pull/4)
registers the native provider and launcher layout.

- The browser, installed PWA, and older Android wrapper do not load the bridge.
- When available, Zad passes 14 days of display times to the Android widget.
  These use the configured location, calculation method, Asr setting and individual minute adjustments.
  The shared snapshot does not contain coordinates.
- Run the [pre-wrap sync](android-release.md) to add **Prayer times · Vertical**
  alongside the original horizontal layout. Both providers use the same
  schedule and transition alarm. The vertical widget follows Android light
  and dark mode and keeps Fajr at the top in both reading directions.
- Use the updated Tasbee7 files in the wrapper's bundled `www/`, then run
  `npx cap sync android` in the wrapper and rebuild. A web deploy alone does
  not add a launcher widget. Keep both changes together in the Android build.
- Confirm on the target phone: add **Prayer times / مواقيت الصلاة**, compare
  all six times, test waking Zad from the widget, resize it, and verify the
  transparent space around the frame against the current wallpaper.

Test both layouts together, remove one, and check that the remaining widget
updates at the next prayer. Repeat in the opposite order. Test a location
change and compare adjusted times with the home page.

Focused test: `node tests/node/native-prayer-widget.test.cjs`.
