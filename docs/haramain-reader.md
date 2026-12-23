# Haramain offline PDF reader

v289 opens a saved PDF directly inside the library instead of delegating to a new browser window. It renders one page at a time using the vendored, version-pinned PDF.js 6.5.438 legacy browser build (Apache-2.0; see ATTRIBUTION.md).

- Existing offline cache keys and the R2 download/publisher fallback are unchanged.
- The renderer and worker are precached; already-saved content opens without a connection.
- Page navigation, page number entry, zoom, Back/close and saving the original file are supported.
- PDF rendering tests include a genuine two-page test PDF and a real service-worker offline test. Physical Android verification remains necessary after updating the wrapper.
