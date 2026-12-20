# Changelog

## Rescue mission, 19-20 December 2026

### Added
- Added a dialog explaining why microphone access is needed before the first request in Tasmee, with options to retry or keep reading if refused (#191).
- Added a cancel button during the Tasmee speech model download, a retry option after failure, and a plain message when the model cannot load offline (#192).
- Added left and right swipe gestures to turn pages in Tasmee (#194).

### Fixed
- Limited PWA cache cleanup to Zad Al-Muslim so other apps on the same github.io origin no longer lose their offline caches (#180).
- Dropped stale prayer notifications instead of delivering them late after reconnecting (#181).
- Stopped using Cairo times when no location is chosen so prayer times, alerts, and the adhan wait until a city or location is selected (#182).
- Kept the Tasmee dashboard and review headers below the status bar on edge-to-edge screens (#183).
- Clarified the Tasmee offline model download prompt to show the download size and offer a later button (#186).
- Prevented landscape audio and radio players from overflowing one screen and stopped the Arabic video maker header from clipping (#187).
- Updated notifications page text and cards to meet AA contrast in light and dark modes (#189).

### Internal
- Added an issue tracker plan page (#184).
- Configured Playwright to run with 4 workers (#185).
- Configured Playwright to retry once (#188).
- Stabilised video and sticker tests (#190, #195, #196).
- Added a release checklist plan (#193).
