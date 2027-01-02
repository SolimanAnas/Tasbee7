# Prayer timetable

The home prayer-times dialog uses one compact glass timetable, a smaller date
reel, and a clearer highlight for the next prayer. The existing date window,
Hijri/Gregorian labels, countdown, location flow and prayer calculation service
are unchanged. The adjustment button opens the existing prayer settings panel
with the minute adjustment section expanded. Back restores the selected date;
closing settings dismisses the flow. No independently stored prayer preferences
or second settings implementation.

The date reel uses focusable buttons and arrow navigation. The dialog traps Tab,
allows Escape dismissal, respects reduced motion and scrolls on short screens.
Both the settings shortcut and change-location action remain visible in the
normal portrait viewport.

Verify Arabic, English, Malayalam and Persian in all four themes, narrow and
landscape layouts, date navigation, adjustment persistence, return to the same
date, location transition and existing Hijri labels. No native rebuild or
database changes.
