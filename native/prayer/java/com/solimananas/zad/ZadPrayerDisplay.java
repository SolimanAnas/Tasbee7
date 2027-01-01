package com.solimananas.zad;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.graphics.Typeface;
import android.os.Build;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.StyleSpan;
import org.json.JSONException;
import org.json.JSONObject;

public final class ZadPrayerDisplay extends BroadcastReceiver {
    private static final String CHANNEL = "zad_prayer_display_v1";
    private static final int ID = 2658;

    static synchronized void configure(Context context, JSONObject options) {
        context.getSharedPreferences(CHANNEL, Context.MODE_PRIVATE).edit()
            .putString("options", options.optBoolean("enabled") ? options.toString() : null).apply();
        refresh(context);
    }

    @Override public void onReceive(Context context, Intent intent) {
        refresh(context);
    }

    private static synchronized void refresh(Context context) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        PendingIntent tick = PendingIntent.getBroadcast(context, ID,
            new Intent(context, ZadPrayerDisplay.class), PendingIntent.FLAG_IMMUTABLE);
        try {
            String raw = context.getSharedPreferences(CHANNEL, Context.MODE_PRIVATE).getString("options", null);
            if (raw != null && manager.areNotificationsEnabled()) {
                JSONObject options = new JSONObject(raw);
                long now = System.currentTimeMillis();
                ZadPrayerWidget.Display d = new ZadPrayerWidget.Display(options.optJSONObject("schedule"), now);
                if (d.transition > now && post(context, manager, options, d)) {
                    if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) {
                        try {
                            alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, d.transition, tick);
                            return;
                        } catch (SecurityException denied) { /* Access may have changed. */ }
                    }
                    alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, d.transition, tick);
                    return;
                }
            }
        } catch (JSONException | SecurityException ignored) {
            // A corrupt snapshot or revoked permission must never leave old times visible.
        }
        alarms.cancel(tick);
        manager.cancel(CHANNEL, ID);
    }

    private static boolean post(Context context, NotificationManager manager, JSONObject options,
                                ZadPrayerWidget.Display d) {
        Notification.Builder builder;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL,
                options.optString("title", "Prayer times"), NotificationManager.IMPORTANCE_LOW);
            channel.setSound(null, null);
            channel.enableVibration(false);
            channel.setShowBadge(false);
            manager.createNotificationChannel(channel);
            if (manager.getNotificationChannel(CHANNEL).getImportance() == NotificationManager.IMPORTANCE_NONE)
                return false;
            builder = new Notification.Builder(context, CHANNEL);
            builder.setTimeoutAfter(d.transition - System.currentTimeMillis() + 60000);
        } else {
            builder = new Notification.Builder(context).setPriority(Notification.PRIORITY_LOW);
        }
        Intent open = new Intent(context, MainActivity.class)
            .setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(ZadPrayerWidget.OPEN_KEY, true);
        SpannableStringBuilder body = new SpannableStringBuilder();
        for (int i = 0; i < d.names.length; i++) {
            if (i > 0) body.append(i % 2 == 0 ? "\n" : "    ·    ");
            int start = body.length();
            body.append(d.rtl ? "\u200f" : "\u200e").append(d.names[i]).append(" ").append(d.times[i]);
            if (i == d.highlight && options.optBoolean("highlight", true))
                body.setSpan(new StyleSpan(Typeface.BOLD), start, body.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        }
        boolean countdown = options.optBoolean("countdown", true);
        if (options.optBoolean("city") && !d.city.isEmpty()) builder.setSubText(d.city);
        builder.setSmallIcon(R.drawable.zad_notification_small)
            .setContentIntent(PendingIntent.getActivity(context, ID, open, PendingIntent.FLAG_IMMUTABLE))
            .setVisibility(Notification.VISIBILITY_PUBLIC).setCategory(Notification.CATEGORY_STATUS)
            .setOngoing(true).setOnlyAlertOnce(true).setShowWhen(countdown)
            .setWhen(d.nextEpoch).setUsesChronometer(countdown).setChronometerCountDown(countdown)
            .setContentTitle(d.nextLabel + "  " + d.nextTime)
            .setContentText(body.toString().replace("\n", "   "))
            .setStyle(new Notification.BigTextStyle().bigText(body));
        manager.notify(CHANNEL, ID, builder.build());
        return true;
    }
}
