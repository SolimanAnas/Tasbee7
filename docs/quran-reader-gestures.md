# Image Mushaf gestures

A horizontal swipe moves the current page with the finger and reveals the adjacent scan, with a subtle edge shadow. Release commits a sufficiently long drag or flick in the existing Arabic reading direction; short and canceled drags snap back. At the first or last page the sheet resists instead of navigating past the scan range. Reduced-motion mode turns without an animation. Vertical scrolling and the separate text reader are unchanged.

The image viewport prevents native browser pinch zoom within the scan. Only the green and framed Madina image editions have a two-state pinch action: show the printed frame or fit the text inside it. The crop is relative to the scan, not any particular screen, and the overlay shares it. The illustrated opening spread is exempt so a decorative crop cannot remove its text. Browser zoom outside the scan remains available.

The Settings switch **صوت تقليب الصفحات** defaults on and can be turned off per device. It plays a soft, short synthesized paper sound for committed swipes, but not for canceled drags or while recitation is playing or being recorded. It makes no network request.

Local Chromium touch checks covered snap-back and committed swipes, viewport zoom suppression, both framed editions' one-step zoom, preserved overlay alignment, and persistence of the sound toggle. Sampled 320 × 568, 412 × 891, 600 × 960, and 844 × 390 viewports. Physical-device testing remains outstanding. No scanned Quran asset, verse, or database entry was changed.
