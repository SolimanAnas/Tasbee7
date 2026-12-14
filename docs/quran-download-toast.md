# Mushaf download confirmation

The scanned Qur’an readers share a compact RTL success notice. It shows one checkmark and the saved edition for four seconds. It does not take focus or intercept taps. With the toolbar open it uses the title slot. In reading mode it fits between the upper ornaments; on cramped screens it gets a short, temporary lane so it does not cover the scan or page number.

The existing download, storage, edition switching, reader highlights, and page-number artwork are unchanged. The shell cache was bumped so installed clients pick up the new UI.

Regression coverage: `tests/quran-download-toast.spec.js` checks two phone sizes, the reader geometry, and automatic dismissal without downloading 604 pages.
