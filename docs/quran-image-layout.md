# Image Mushaf layout

The page number used a fixed overlay while the image was scaled independently, so shorter screens let the decoration cover a verse. The same ornament, font, size and page picker now sit in their own footer. The image uses the largest size that fits the remaining width and height without being cropped. Hiding the toolbar gives that space back to the image while leaving room above for editions with surah and juz ornaments. The older image-reader entry point shares the same fix. No Quran content, image asset or database changed.

Regression coverage includes the five image editions at 19 Chromium viewport sizes (280–1920 CSS px), portrait and landscape, the 699/700 px breakpoint, fit-width and two-page modes, the page picker, and page 462 with the phone toolbar hidden. Physical devices were not used.

A separate Chromium touch test emulated the Galaxy S26 Ultra at 412 × 891 CSS px portrait and 891 × 412 landscape, plus 412 × 805 and 891 × 350 for reduced browser space. All five editions passed on page 462. The original ornament stayed below the image, its page picker opened by touch, and the colored edition filled the full width in portrait reading mode.

The brown and green editions previously hid both the footer ornament and the footer number via rules intended for their printed headers. The exception now applies only to the top ornaments. The regression test checks the footer ink and ornament are visible, not just that the box exists.

The image is centered on both axes inside the reading area. The footer stays at its original bottom position; it is not pulled up when a width-limited page leaves spare height. The image and annotation layer share the same centered transform and the same CSS box. The layer does not wait for a ResizeObserver to catch up when the toolbar hides. Fit-width remains top-aligned and scrollable.

Rechecked real verse geometry on page 462 with the existing coordinate data: Az-Zumar 39:35 follows the same position on the scan when the toolbar is hidden and the screen is resized or rotated. All five editions were checked at four representative sizes. The overlay box stayed within 0.03 CSS px of the image bounds in that run. The colored edition's two-line highlight was also visually checked against the scan.

## Madina 1441 and Tajweed calibration

These editions have 2,340-pixel-tall scans with extra blank padding. Normal single-page mode masks 6.5% top and bottom in Madina 1441 and 8.5% in Tajweed, then fits the remaining area to the live reading frame. A read-only ink-boundary check across all 604 scans per edition found at least 8.0% and 10.2% blank padding respectively. No horizontal trim is applied. Fit-width and two-page modes keep the entire original scan. No assets or database records were modified.

For standard pages, highlight rectangles use the measured image-relative transform from equivalent printed lines across pages 3, 50, 100, 250, 462 and 604. The opening spread retains its separate existing calibration. Reviewed Az-Zumar 39:35 visually on page 462 in both editions; no claim is made that every verse in every scan has been visually inspected. The overlay and image stay in lockstep when resized or rotated. At the Galaxy S26 Ultra portrait size, the two image widths increased from about 351 to 408 and 340 to 412 CSS pixels respectively.

Device testing used 17 responsive viewport sizes, including 320 × 568, 375 × 812, 390 × 844, 402 × 874, 412 × 891, and 440 × 956, plus reduced-height, landscape, tablet and desktop cases. Chromium passed the matrix for all five editions. Headless WebKit also passed the matrix for both revised editions. These emulate sizes and browser engines, not physical devices.

The device-gallery capture surfaced stale overlay measurements during toolbar hide on compact WebKit viewports and a 600 CSS px Chromium viewport. The current single-page and fit-width overlays now fill the shared CSS container directly. The resize observer still adjusts the audio player only.

The final portrait gallery contains all five image editions and the separate text reader at page 462: two iPhone-sized WebKit viewports, two Galaxy-sized Chromium viewports, and three representative Huawei-sized Chromium viewports. All 35 image-reader captures passed the badge clearance and image/overlay boundary checks. The eight reader layout regression tests also passed. Huawei screen diagonals are illustrative classes, not claims about a specific physical model.
