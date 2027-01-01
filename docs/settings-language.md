# Settings and language recovery

- The first control in Home Settings is always the globe and `Language · اللغة`, with the current native language name and badge. It stays recognizable when the rest of the interface is unfamiliar.
- The picker keeps a fixed order and native language names, with English labels. Tapping an option only stages it. The check-mark button displaying the selected native name commits it; Cancel, outside tap, Escape, browser Back and Android Back discard an uncommitted choice.
- The app will not replace the selected language if its dictionary cannot load. The shared first-run language selector remains unchanged.
- Theme, Quran, audio, prayer, notification, offline and other existing controls retain their settings. An available web update is shown within Settings while it is open and returns to its home banner when Settings closes.
- The service-worker build is v321; existing downloaded Hadith books and saved translations are preserved. Native app builds are not part of this web update.

Regression coverage: `tests/settings-language.spec.js`, `tests/settings-refresh.spec.js`, `tests/update-check.spec.js`, and `tests/native-back.spec.js`. The tests cover recovery, persistence, cancel, unavailable dictionaries, all twelve language badges, narrow and landscape layouts, update notifications, and browser/native Back behavior.
