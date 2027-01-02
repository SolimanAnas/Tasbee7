# Wrapping Tasbee7 for Android

Tasbee7 is the web source. Use its current main for the Capacitor web assets.
Native Android files live outside the web root and need explicit synchronization
into the Android project. Do not change the existing application ID or signing
key just to wrap a new web version.

After setting up or updating your existing Capacitor Android project with
`@capacitor/android`, `@capacitor/app` and `@capacitor/local-notifications`,
run from the Tasbee7 checkout:

```sh
node scripts/sync-prewrap.cjs /path/to/existing-wrapper
node scripts/sync-prewrap.cjs /path/to/existing-wrapper --check
```

Use `.` as the wrapper path if Android is already in this checkout. The first
command validates and applies the release assets, notification/exact-alarm,
microphone and optional-camera permissions, vertical prayer times, updated dhikr and player widgets,
browser-to-app data-transfer bridge, and native full-Mushaf audio storage. It copies the approved launcher PNGs
and the full Adhan into Android’s `res/raw/azan.mp3`, along with the two
optional Adhan and Dua recordings from `native/release/res/raw/`. It does not create an app,
install plugins, alter the package ID/signing/version, or replace the web root.
The second command checks the files without modifying them. For an unexpected
manifest or missing plugin, fix that wrapper setup first.

For the existing Zad widget implementation, see
[Masbaha and Daily Athkar](android-dhikr-widgets.md),
[Prayer times](android-prayer-widget.md), and
[Continue reading](android-quran-widget.md), and
[Audio and Radio players](android-player-widgets.md). The launcher providers and their
Capacitor bridges must be present in the native project; copying web files
alone cannot install Android widgets.

Copy the current web assets into the wrapper's configured webDir, preserving
the chosen offline asset strategy. Run `npx cap sync android` in the wrapper,
then build; native resources and permissions are not delivered by a PWA update.

Before release, check on a physical Android device:

- Notification permission, selected location and Alarms & reminders; schedule a
  prayer and check that the full adhan begins with the app closed. Android may
  preserve old channel settings; check the current adhan channel's sound.
- In notification settings, preview both Dua voices and try each with the screen
  locked. The Android channel plays one continuous recording. Check playback
  through the end, then dismiss an alert early and confirm that no separate
  Dua starts. Select Off and check that the original Adhan channel returns.
- Enable one post-Adhan reminder, verify its separate notification channel, then
  disable it and confirm the phone removes the reminder. The delay starts at
  the adjusted prayer time, independent of audio playback.
- System Back from multiple routes and launcher widget deep links.
- Tasmee microphone allow/deny, Qibla camera allow/deny, and recordings.
- In-place upgrade from the existing Play package, with browser data transfer if needed.
- All seven widgets and the new launcher icon under different launcher masks.
- Package ID, signing identity and increasing Android version code before Play.

Local resource regressions: `node tests/node/android-release.test.cjs` and
`node tests/node/native-transfer-sync.test.cjs`. The public reference wrapper
uses a development application ID; the production update must keep
`io.github.solimananas.twa` and the existing signing identity. Never substitute
the reference development ID or recreate the existing app.

### All four safe-area edges

All app pages opt into the same viewport behavior and use `--zad-status-top`,
`--zad-safe-bottom`, `--zad-safe-left` and `--zad-safe-right`. Hardware
left/right are physical edges even in RTL.
It resolves the larger of the WebView's reported inset and the native CSS
inset, not their sum; zero remains valid when the WebView has native padding.
`js/safe-area.js` requests a fresh measurement from Capacitor Android's
SystemBars interface after document entry/resume and shares the resolved
insets with the full-screen continuous-player iframe.

Verify on a physical device by navigating Home → Quran → Audio → Radio,
with and without continuous playback, returning with Back, folding/rotating,
and resuming from the launcher. Check both gesture and three-button navigation
on Android versions with and without edge-to-edge WebView support. No fixed
status-bar height should be needed. Browser tabs with zero inset must retain
their original spacing. The simulated regression suite is
`tests/safe-area-global.spec.js`; it cannot replace a real Android test.

### Persistent full-Mushaf audio

The existing pre-wrap sync adds `ZadMushafStorage` without a new dependency,
package/signing change, broad storage permission, or database. The bridge uses
Android's app-private `getNoBackupFilesDir()/mushafs/` (normally
`/data/user/0/<applicationId>/no_backup/mushafs/`). Recording URL hashes identify
files independently of catalog ordering; the original URL is kept in a small
sidecar. The web downloader streams bounded chunks directly to a temporary
file and publishes only a complete recording. Browser/TWA and old APKs still
use `quran-audio-offline-v1`. No changes to individual-surah downloads.

On the next in-place upgrade, download state is reconstructed from actual files
and the old cache. Existing cached tracks migrate without network access;
only a completed file whose nonzero, bounded byte-range response exactly matches
independently read native bytes permits removal of the old copy. The dedicated
WebView client fixes Capacitor 8.3.1’s local-file range handler for these
recordings only; every other request stays with Capacitor. Low space, failed transfer, interruption or unsupported local routes
leave the old copy intact. A normal temporary-cache clear or service-worker
update does not delete completed native audio. Uninstall or clear app data does.

Before Play submission, install over the current signed APK, save a small
recitation, restart in airplane mode, seek to a nonzero position (verify exact bounded range bytes), switch both audio layouts, confirm
media controls and next track, clear only temporary cache, then repeat. Test
interrupted downloads, low disk, old-cache migration with no connection,
explicit deletion, and a second in-place upgrade. Do not remove old downloads
from the device manually. The reference-wrapper compile and browser/mock
bridge tests cannot replace those physical checks.

## Dua recordings

The web player uses `assets/dua_shaarawi.mp3` and `assets/dua_mishary.mp3`.
The Android resources combine the complete Adhan with a 600 ms pause and the
selected Dua. A device that limits notification sound duration can cut off
playback. Rebuild the wrapper when the sounds change. Android keeps existing
channel settings, so use new channel IDs when changing channel sound URIs.

To regenerate the two Android files after replacing the source recordings,
run the following from the Tasbee7 root with FFmpeg installed.

```sh
for voice in shaarawi mishary; do
  ffmpeg -i assets/azan.mp3 -i "assets/dua_${voice}.mp3" \
    -filter_complex '[0:a]aformat=sample_rates=44100:channel_layouts=mono,apad=pad_dur=0.6[a];[1:a]aformat=sample_rates=44100:channel_layouts=mono[b];[a][b]concat=n=2:v=0:a=1[out]' \
    -map '[out]' -map_metadata -1 -c:a libmp3lame -b:a 96k \
    "native/release/res/raw/azan_${voice}.mp3"
done
```

## Featured Adhans

The pre-wrap sync reads `js/featured-adhans.js` and writes three sounds per
recording to `res/raw`. It copies the call and creates two variants by appending
one of the matching Dua segments from `native/adhan/`. These add about 31 MiB
of Android resources before compression. The web recordings add about 9 MiB.
Only selected combinations get notification channels.

Keep all featured calls and Dua segments in the same frame format when
replacing audio. Use headerless, constant-rate mono MP3 at 24 kHz and
32 kbps with no Xing or ID3 tags. The Dua segments include a leading
600 ms pause. Run `node tests/node/android-release.test.cjs` to verify
the joins. Test the original sound, a shared selection, a Fajr override
and both Dua variants on a phone with the screen locked.

## Phone and SD card imports

The existing pre-wrap command registers ZadAdhanFiles and its non-exported
provider. Rebuild the wrapper for Android 8+ notification channels. Older native builds keep the original bundled Adhan for background alerts; web
previews and prayer settings remain usable, and new native audio choices are
activated only after the next planned wrapper update. The audio picker uses the system file
chooser and requires no shared-storage permissions.

The web app stores the selected audio and name in IndexedDB on the device.
The Android bridge also writes 24 kHz mono WAV files to the private
no-backup directory. It creates the variant with the selected Dua on first
use. Removing the original file or ejecting the card leaves the copy intact.
Deleting the import removes the local copies and corresponding channels.
A missing prayer override uses the default. A missing default uses the original
Adhan. Changing devices requires importing the file again.

On a phone, test the file picker with internal storage and a removable card,
then disconnect the card. Preview, rename and assign an import. Check the
next alarm with the screen locked, with and without a Dua, and after reboot.
Delete the import and confirm the next scheduled sound uses the fallback.

The optional lock-screen display refresh is best-effort and never requests a
wake-up/while-idle alarm. This leaves Android's idle-alarm quota for actual
prayer alerts. Test prayer/reminder delivery with the screen locked in Doze,
then unlock and verify the next-prayer countdown refreshes.


### Ramadan and the Umm al-Qura calculation method

The shared calculation uses a 90-minute Isha interval normally and 120
minutes for Ramadan evenings using the Umm al-Qura calendar. The evening
before Ramadan day 1 is included; the evening before Shawwal day 1 is not.
These calendar estimates may differ from the officially announced moon
sighting. Existing manual offsets are applied once, on top of the calculated
base; clear any older +30-minute offset that was only meant for Ramadan.
Other prayer calculation methods are unaffected.

Before the next signed build, verify the first and last Ramadan evenings
against the current official local timetable, including a one-day sighting
difference. Compare the home countdown, timetable, pre/post reminders and
widget on a physical Android device with the screen locked, after reboot,
and with a saved offset. Verify the return to the normal interval after
Ramadan. If the system cannot provide the Umm al-Qura calendar, use the
existing manual offset.

References: [Adhan calculation methods](https://github.com/batoulapps/adhan-js/blob/develop/METHODS.md)
and [Saudi mosque guidance](https://www.spa.gov.sa/1505281).
