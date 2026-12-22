# Masbaha and Daily Athkar

Tasbee7 keeps the native Android launcher resources and providers under
`native/dhikr`. The matching [Zad wrapper](https://github.com/SolimanAnas/Zad-Al-Muslim)
provides the plugin registrations, manifest, storage bridges and Android build.
The browser and PWA use their existing screens.

## Build

From the Tasbee7 root, with the wrapper checked out beside it, run

```sh
node scripts/sync-dhikr-widgets.cjs ../Zad-Al-Muslim
node scripts/sync-dhikr-widgets.cjs ../Zad-Al-Muslim --check
```

The script checks all destinations against the original ffc4bec widget files or
the exact updated sources before writing. It stops on a conflicting edit.
The second command is read-only and exits with 1 if changes are pending.
The wrapper already matches if it includes Zad-Al-Muslim PR #6 unchanged.

Bundle the current Tasbee7 web files in the wrapper’s www directory as usual,
then run `npx cap sync android` there and rebuild the Android app. A web
deployment alone cannot update installed launcher widgets.

Run all three focused tests from Tasbee7

```sh
node tests/node/dhikr-widgets.test.cjs
node tests/node/native-tasbih-widget.test.cjs
node tests/node/native-adhkar-widget.test.cjs
```
- Tap the gold Masbaha button to add one Subhan Allah. Tap the display to open the reader. The circular arrow starts a session at zero until the local date changes. It leaves the daily total and unsynced batches intact.
- Daily Athkar shows morning from 05:00, evening from 16:00 and bedtime from 22:00, using local time at each widget refresh. Android may defer periodic refreshes.
- Use the arrows to cycle through three short morning or evening entries and two bedtime entries. The gold control counts up to the displayed target. Quick counts are shared between launcher instances, scoped by period and day, and independent of the full reader. Tap the text to open the full category. The thin bar reflects full-list progress when supplied by the app.

## Verification


On a device, add both widgets at 2×2 and resize. Verify the transparent corners, Arabic text, English labels, touch feedback and TalkBack. Tap rapidly, reset the session, and check the original total after sync. Navigate away and back to a partially counted entry. Check that the target caps the count and that switching periods or days never transfers a tap to another entry.
