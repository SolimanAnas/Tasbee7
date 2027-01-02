# Shared glass choice sheets (v327)

The scoped enhancement covers the 29 previously native dropdowns on seven
active pages: eight text-reader, two image-reader, eight prayer settings
(including sunrise), seven notification settings, one Thabat surah, one Qibla
unit and two Video Maker sticker timing controls. Existing Adhan, image-reader
reciter, Masbaha and Video Maker surah/reciter pickers remain unchanged.

The actual select elements retain their option values, validity, disabled
states, form behavior and existing change/input listeners. The shared sheet
reads the live options, supports search for longer lists, visible selection,
keyboard navigation, localized labels, focus return, safe-area-aware
sizing, dark/light/sepia/OLED themes and reduced motion/transparency. Back
closes the innermost sheet; stale Forward entries are consumed. If the dialog
API is unavailable, the native controls remain usable. Date/time/color and
OS-level permissions are deliberately not changed.

The two shared assets are in the offline shell, with saved Hadith cache
migration retained. No changes to notification scheduling, settings formats,
Qur'an/audio data or native Android code; no wrapper rebuild is required for
the hosted web update.
