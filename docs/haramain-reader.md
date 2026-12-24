# Haramain offline PDF reader

v289 opens a saved PDF directly inside the library instead of delegating to a new browser window. It renders one page at a time using the vendored, version-pinned PDF.js 6.5.438 legacy browser build (Apache-2.0; see ATTRIBUTION.md).

- Existing offline cache keys and the R2 download/publisher fallback are unchanged.
- The renderer and worker are precached; already-saved content opens without a connection.
- v290: pages scroll continuously and only those around the screen are rendered. Pinch or double-tap zooms, one tap hides the bars, a slider and a page field jump between pages, night pages invert the paper, and each book reopens on the page where it was left (`localStorage` `zad-reader-pos`). The reader lives in `js/pdf-reader.js`.
- PDF rendering tests include a genuine two-page test PDF and a real service-worker offline test. Physical Android verification remains necessary after updating the wrapper.
