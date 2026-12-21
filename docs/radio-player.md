# Quran Radio player

The station title appears once. Cairo, Makkah and Sharjah use a city line when the translated name contains the city separator. Other stations show their category. The station list, search, favorites, media session and floating player retain the full station name.

The bars animate when the audio player enters the live state. They are decorative and do not measure audio amplitude. Tap the album to pause decorative movement. The page also respects the operating system’s reduced motion setting. The elapsed timer uses the existing playback clock.

Run `npx playwright test tests/radio-player.spec.js tests/landscape-players.spec.js` to check narrow phones, station controls and the two-column player. The UI test simulates the playing event. For a live check, start a station, switch stations, stop playback, then check timer and favorites behavior after reopening the page.
