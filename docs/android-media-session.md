# Android media controls

Chromium's Android WebView disables the web Media Session API. The existing
Quran, Audio, Radio, Takrar and book pages already set metadata and handlers
for Chrome/PWA. In a compatible Capacitor build, the new bridge adapts those
same handlers to a single Android MediaSession and media playback notification.
It only creates a session once an actual media element reaches playing;
metadata or an idle player alone does not create one. Opening another player,
switching tracks, pausing, seeking, page navigation and explicit stop update
the same session. Native transport actions call the current existing player,
not an additional playback engine. The PWA and older Android packages without
the plugin are untouched.

Sync the existing wrapper using the established guarded command:
```sh
node scripts/sync-prewrap.cjs /path/to/existing-wrapper
node scripts/sync-prewrap.cjs /path/to/existing-wrapper --check
```
Then run `npx cap sync android` in that wrapper and build a **local test APK**.
This requires a native build; it is not a web-only release. Preserve package,
signing, user data and all widget IDs. Do not publish an AAB until verified.

Release checks on a real Android device:
- Play classic and new Audio, Radio, scanned Quran and text Quran, Takrar and
  the book players. Check notification and lock-screen metadata and actual
  play/pause, next/previous and seek where applicable. Check radio shows no
  seek slider and the album image is correct.
- Compare wired/Bluetooth headset commands, background/screen-off operation,
  navigation via the floating player, widget controls, interruptions, and
  switching media sources. Pause and resume from the notification.
- Leave the page and stop playback, remove the app from Recents and force-stop
  it. Verify stale notifications do not remain or claim playback.
- Offline downloaded audio, native prayer alarms and exact-alarm permissions
  must remain independent.
- Test the existing Chrome/PWA controls without the Android bridge.

The Android service advertises the existing WebView playback and does not
own a separate native player. It does not promise playback after Android
kills the activity/WebView, and cannot control cross-origin embedded videos.
If fully independent process-lifetime playback is needed later, that is a
separate architectural change requiring explicit testing.
