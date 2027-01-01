package com.solimananas.zad;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

// Both providers share the original schedule, time-change broadcasts and transition alarm.
public final class ZadVerticalPrayerWidget extends ZadPrayerWidget {
    private static final int[] ROWS = {R.id.zvp_row0, R.id.zvp_row1, R.id.zvp_row2,
        R.id.zvp_row3, R.id.zvp_row4, R.id.zvp_row5};
    private static final int[] LEFT = {R.id.zvp_left0, R.id.zvp_left1, R.id.zvp_left2,
        R.id.zvp_left3, R.id.zvp_left4, R.id.zvp_left5};
    private static final int[] RIGHT = {R.id.zvp_right0, R.id.zvp_right1, R.id.zvp_right2,
        R.id.zvp_right3, R.id.zvp_right4, R.id.zvp_right5};

    static RemoteViews vertical(Context context, Display d) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.zad_vertical_prayer);
        views.setTextViewText(R.id.zvp_city, d.city);
        views.setTextViewText(R.id.zvp_next, d.nextLabel);
        views.setTextViewText(R.id.zvp_time, d.nextTime);
        for (int i = 0; i < ROWS.length; i++) {
            views.setTextViewText(LEFT[i], d.rtl ? d.times[i] : d.names[i]);
            views.setTextViewText(RIGHT[i], d.rtl ? d.names[i] : d.times[i]);
            views.setInt(ROWS[i], "setBackgroundResource",
                i == d.highlight ? R.drawable.zvp_highlight : android.R.color.transparent);
        }
        Intent launch = new Intent(context, MainActivity.class)
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(OPEN_KEY, true);
        views.setOnClickPendingIntent(R.id.zvp_root, PendingIntent.getActivity(context, 2654, launch,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        return views;
    }
}
