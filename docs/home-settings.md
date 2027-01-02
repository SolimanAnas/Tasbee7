# Home settings

The home menu keeps language recovery at the top and groups appearance,
recitation, notifications, prayer calculation and app services. Prayer calculation
opens a dedicated panel in the existing settings sheet, not a second overlay.
The original eight select controls retain their values, validation, localized
labels, notifications and native fallback. The shared glass picker still
enhances those selects. The prayer adjustment badge shows the number of
non-zero adjustments; the reset is disabled when all adjustments are zero.

The panel returns to the main settings list with a header Back button, Escape,
browser Back or Capacitor hardware Back. Closing the sheet resets the panel
without changing preferences. Browser history uses the existing home sentinel;
the nested glass picker continues to own its own history entry.

All four themes and existing language recovery flows are preserved. The shell
version advances to v328 and migrates saved content from v327 onward.
No native rebuild, prayer calculation algorithm, notification schedule,
data source or database change is required.

## Verification

- Main settings layout and all eight prayer settings through real UI interactions.
- Arabic, English, Malayalam, Persian and Bengali, including narrow/landscape
  screens and all four themes.
- Adjustment persistence, reset, glass picker history, focus return, native
  Back simulation and existing settings and notification tests.
- Physical Android/iOS device navigation remains a separate device check.
