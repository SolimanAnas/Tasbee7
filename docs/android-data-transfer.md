# Moving data from the first Android version

The first public app (1.0.x) was a Trusted Web Activity: it showed the site inside
the phone's browser, so counters, bookmarks, khatma and settings are in that
browser's storage. The Capacitor app has its own storage and starts empty.

1. On the first start after an update, `js/native-transfer.js` offers the transfer
   before the language picker. It stays in Settings if the reader picks Later.
2. The `ZadTransfer` plugin (`native/transfer/`) opens `pages/transfer.html` in the
   browser the old app used, with a one-time code.
3. The page packs only recognized Zad settings/progress keys from shared-origin `localStorage` and the `tasmeePro` database and returns them with a
   `zadtransfer:` link addressed to the app's package. The app ignores any link
   without the current code.
4. `js/data-transfer-core.js` adds the data to what the app already holds. Totals are
   summed, lists are joined, and one copy is never counted twice.

Downloaded audio and pages are not moved. One link carries about 100,000 characters
after compression; beyond that the largest items are left out and the reader is told.

## Wrapper setup

Use the guarded pre-wrap command in [Android release](android-release.md), or
run `node scripts/sync-data-transfer.cjs /path/to/existing-wrapper` and
`node scripts/sync-data-transfer.cjs /path/to/existing-wrapper --check`.
The installer uses the namespace of the existing MainActivity, registers the
plugin and startup/intent hooks, and adds the `zadtransfer` intent filter.
It refuses unexpected native edits and never changes the package ID or signing.

The transfer always opens the original HTTPS Tasbee7 origin, even with bundled web files.
The site must be deployed before the app is released: the browser loads the page from it.

Test a Play-signed upgrade over 1.0.x with existing data, without uninstalling
or clearing storage; confirm the existing package identity and try Android 7.

Tests: `node tests/node/data-transfer.test.cjs` and
`npx playwright test tests/data-transfer.spec.js`.
