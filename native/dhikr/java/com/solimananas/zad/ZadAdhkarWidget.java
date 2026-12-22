package com.solimananas.zad;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;

public final class ZadAdhkarWidget extends AppWidgetProvider {
    private static final String PREFS = "zad_adhkar_widget";
    private static final String EXTRA = "zad.adhkarWidgetCategory";
    private static final int CLICK_ID = 2656;

    private static final String NEXT = "com.solimananas.zad.ADH_NEXT";
    private static final String PREVIOUS = "com.solimananas.zad.ADH_PREVIOUS";
    private static final String REPEAT = "com.solimananas.zad.ADH_REPEAT";

    // Only short, complete entries from the bundled lists fit the launcher.
    static final class Entry {
        final String text;
        final int target;
        Entry(String text, int target) { this.text = text; this.target = target; }
    }
    private static final Entry[] DAILY = {
        new Entry("سُبْحَانَ اللَّهِ وَبِحَمْدِهِ.", 100),
        new Entry("أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِن شَرِّ مَا خَلَقَ.", 3),
        new Entry("اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ.", 10)
    };
    private static final Entry[] BEDTIME = {
        new Entry("بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا", 1),
        new Entry("اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ", 1)
    };

    private static PendingIntent button(Context context, String action, String token) {
        Intent intent = new Intent(context, ZadAdhkarWidget.class).setAction(action)
            .setData(android.net.Uri.parse("zad://adhkar/" + token));
        return PendingIntent.getBroadcast(context, 0, intent,
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static boolean isCategory(String type) {
        return "morning".equals(type) || "night".equals(type) || "sleeping".equals(type);
    }

    static String currentCategory(int hour) {
        return hour < 5 || hour >= 22 ? "sleeping" : hour < 16 ? "morning" : "night";
    }

    static String takeRoute(Intent intent) {
        if (intent == null) return null;
        String type = intent.getStringExtra(EXTRA);
        if (!isCategory(type)) return null;
        intent.removeExtra(EXTRA);
        return "/pages/azkar.html?type=" + type;
    }

    static void save(Context context, String type, String day, int completed, int total) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString(type + "_day", day).putInt(type + "_done", completed)
            .putInt(type + "_total", total).apply();
        repaint(context);
    }

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) { repaint(context); }

    @Override public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) { repaint(context); }

    @Override public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent.getAction();
        if (NEXT.equals(action) || PREVIOUS.equals(action) || REPEAT.equals(action)) {
            render(context, intent);
        } else if (Intent.ACTION_DATE_CHANGED.equals(action) || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) repaint(context);
    }

    private static void repaint(Context context) { render(context, null); }

    private static void render(Context context, Intent tap) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, ZadAdhkarWidget.class));
        if (ids.length == 0) return;
        Calendar now = Calendar.getInstance();
        String type = currentCategory(now.get(Calendar.HOUR_OF_DAY));
        String day = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(now.getTime());
        var prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        int total = day.equals(prefs.getString(type + "_day", "")) ? prefs.getInt(type + "_total", 0) : 0;
        int done = total > 0 ? Math.max(0, Math.min(total, prefs.getInt(type + "_done", 0))) : 0;
        int label = "morning".equals(type) ? R.string.zad_adhkar_morning : "night".equals(type)
            ? R.string.zad_adhkar_evening : R.string.zad_adhkar_bedtime;
        CharSequence periodText = context.getText(label);
        Entry[] entries = "sleeping".equals(type) ? BEDTIME : DAILY;
        String prefix = "quick_" + type + "_";
        boolean fresh = day.equals(prefs.getString(prefix + "day", ""));
        int index = fresh ? Math.floorMod(prefs.getInt(prefix + "index", 0), entries.length) : 0;
        String token = day + "/" + type + "/";
        // Ignore a stale click after midnight, a period switch or navigation.
        if (tap != null && ("zad://adhkar/" + token + index).equals(tap.getDataString())) {
            SharedPreferences.Editor edit = prefs.edit();
            if (!fresh) {
                edit.putString(prefix + "day", day);
                for (int i = 0; i < entries.length; i++) edit.remove(prefix + i);
            }
            if (REPEAT.equals(tap.getAction())) {
                int value = fresh ? prefs.getInt(prefix + index, 0) : 0;
                value = Math.min(entries[index].target, value + 1);
                edit.putInt(prefix + index, value);
                // A finished dhikr moves on to the next unfinished one; stay when all are done.
                if (value == entries[index].target) {
                    for (int step = 1; step < entries.length; step++) {
                        int candidate = (index + step) % entries.length;
                        int counted = fresh ? prefs.getInt(prefix + candidate, 0) : 0;
                        if (counted < entries[candidate].target) { index = candidate; break; }
                    }
                }
            } else {
                int step = NEXT.equals(tap.getAction()) ? 1 : -1;
                index = Math.floorMod(index + step, entries.length);
            }
            edit.putInt(prefix + "index", index).apply();
            fresh = true;
        }
        Entry entry = entries[index];
        int count = fresh ? prefs.getInt(prefix + index, 0) : 0;
        String progress = String.format(Locale.getDefault(), "%d \u200E/\u200E %d", count, entry.target);
        String statusText = (count == entry.target ? "✓ " : "+ ") + progress;
        boolean rtl = context.getResources().getConfiguration().getLayoutDirection() == View.LAYOUT_DIRECTION_RTL;
        int next = rtl ? R.id.zad_adhkar_next : R.id.zad_adhkar_previous;
        int previous = rtl ? R.id.zad_adhkar_previous : R.id.zad_adhkar_next;
        PendingIntent nextIntent = button(context, NEXT, token + index);
        PendingIntent previousIntent = button(context, PREVIOUS, token + index);
        PendingIntent repeatIntent = button(context, REPEAT, token + index);
        Intent open = new Intent(context, MainActivity.class)
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(EXTRA, type);
        PendingIntent openIntent = PendingIntent.getActivity(context, CLICK_ID, open,
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        for (int id : ids) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.zad_adhkar_widget);
            int[] card = ZadWidgetFit.apply(context, manager, id, views, R.id.zad_adhkar_frame, 200f / 220f);
            int w = card[0];
            int h = card[1];
            views.setImageViewBitmap(R.id.zad_adhkar_period, ZadWidgetText.draw(
                context, periodText, R.font.zad_tajawal_bold, 0xFFFFE0A4,
                Math.round(0.80f * w), Math.round(0.15f * h), 1, 0.085f * h));
            views.setContentDescription(R.id.zad_adhkar_period, periodText);
            views.setInt(R.id.zad_adhkar_root, "setBackgroundResource",
                "morning".equals(type) ? R.drawable.zad_adhkar_surface : R.drawable.zad_adhkar_moon);
            // Keep full-list completion from the reader separate from launcher repetitions.
            views.setViewVisibility(R.id.zad_adhkar_progress, total > 0 ? View.VISIBLE : View.INVISIBLE);
            if (total > 0) {
                views.setProgressBar(R.id.zad_adhkar_progress, total, done, false);
                views.setContentDescription(R.id.zad_adhkar_progress,
                    context.getString(R.string.zad_adhkar_completed, done, total));
            }
            views.setImageViewBitmap(R.id.zad_adhkar_phrase, ZadWidgetText.draw(
                context, entry.text, R.font.zad_amiri_bold, 0xFFFFFFFF,
                Math.round(0.90f * w), Math.round(0.34f * h), 3, 0.115f * h));
            views.setContentDescription(R.id.zad_adhkar_phrase, entry.text);
            views.setImageViewBitmap(R.id.zad_adhkar_status, ZadWidgetText.draw(
                context, statusText, R.font.zad_tajawal_bold, 0xFF141D30,
                Math.round(0.42f * w), Math.round(0.15f * h), 1, 0.085f * h));
            views.setContentDescription(R.id.zad_adhkar_status, context.getString(R.string.zad_repeat_dhikr) + " " + progress);
            views.setContentDescription(next, context.getString(R.string.zad_next_dhikr));
            views.setContentDescription(previous, context.getString(R.string.zad_previous_dhikr));
            views.setOnClickPendingIntent(next, nextIntent);
            views.setOnClickPendingIntent(previous, previousIntent);
            views.setOnClickPendingIntent(R.id.zad_adhkar_status, repeatIntent);
            views.setOnClickPendingIntent(R.id.zad_adhkar_root, openIntent);
            manager.updateAppWidget(id, views);
        }
    }
}
