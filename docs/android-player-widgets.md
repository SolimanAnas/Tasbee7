# Quran Audio and Radio launcher widgets

The two Android-only launcher providers share the existing Tasbee7 WebView
players. They do not add another streaming engine, change the station catalog,
replace the offline audio cache, or add new permissions. The PWA is unchanged.

- Default target: 4×1 launcher cells. Horizontal and vertical resize support
  allows 5×1, 4×2 and 5×2 on compatible launcher grids. The taller audio layout
  shows real track progress; radio shows a live/connecting indicator instead.
- Each placed instance has a gear (and launcher reconfigure where supported):
  light/dark, 0–100% transparency, optional system theme and Save/Cancel.
- While the existing WebView is alive, Previous, Play/Pause and Next use its
  own player; they work without bringing the app to the foreground. Switching
  between those players pauses the other one. Artwork and metadata come from
  the existing local assets.
- If Android has stopped the WebView or the player page is not loaded, a widget
  control opens that player and requests the corresponding action after loading
  the catalog. Android may still require an in-app tap to start audio on a cold
  start. This is not a separate persistent native playback service.

Install in **the existing** Capacitor wrapper (not a new Android project):

```sh
node scripts/sync-player-widgets.cjs /path/to/existing-wrapper
node scripts/sync-player-widgets.cjs /path/to/existing-wrapper --check
```

Copy the chosen web assets into the configured webDir, including
`js/native-player-widget.js`, both players and their existing artwork.
Run `npx cap sync android` in the wrapper and rebuild. The script adds only
the two widget registrations, appearance activity, player plugin registration
and corresponding source files; it preserves all existing widgets, app identity
and signing. It refuses unexpected modified native source files.

Physical-device release checks (not simulated launcher behavior):

1. Add each widget on a 4-column and 5-column launcher, resize both ways.
2. Set different colors/transparency on two instances and confirm Cancel
   leaves the previous settings intact. Test system light/dark and 0/100%.
3. From the app play a recitation, go home, pause, resume, next/previous.
   Repeat with radio, try a fallback station and a downloaded recitation.
4. Switch players without overlapping sound. Check expanded audio progress
   and live radio status; try continuous playback with other pages open.
5. Force-stop the app, tap the widget, check that the correct player opens
   and playback can be started. Confirm no stale claim of active playback.
6. Check Back and the four existing widgets after rebuilding.

The web-to-native bridge and wrapper synchronization can be tested with
`node tests/node/native-player-widget.test.cjs`. Native compilation and a real
launcher/device check are required before publishing the Android update.
