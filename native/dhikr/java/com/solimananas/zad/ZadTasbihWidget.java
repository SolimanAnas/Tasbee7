package com.solimananas.zad;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.os.Bundle;
import android.widget.RemoteViews;
import java.text.NumberFormat;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import java.util.UUID;
import org.json.JSONException;
import org.json.JSONObject;

public class ZadTasbihWidget extends AppWidgetProvider {
    static final String OPEN_KEY = "zad.openTasbihWidget";
    private static final String RESET = "com.solimananas.zad.WIDGET_TASBIH_RESET";
    private static final String INCREMENT = "com.solimananas.zad.WIDGET_TASBIH_INCREMENT";
    private static final String CHANGE = "com.solimananas.zad.WIDGET_TASBIH_CHANGE";
    private static final String ROLLOVER = "com.solimananas.zad.WIDGET_TASBIH_ROLLOVER";
    // Short phrases only, so they fit; ids match the in-app tasbih.
    private static final String[] DHIKR = {"subhan","hamd","takbeer","tahleel","subhanwabihamdih"};
    private static final int[] LABELS = {R.string.zad_subhan, R.string.zad_hamd, R.string.zad_takbeer, R.string.zad_tahleel, R.string.zad_subhanwabihamdih};
    private static final String PREFS = "zad_tasbih_widget";
    private static final String STATE = "counter_v1";
    private static final int FLAGS = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
    private static final Object LOCK = new Object();

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static JSONObject read(Context context) {
        try {
            return new JSONObject(prefs(context).getString(STATE, "{}"));
        } catch (JSONException ignored) {
            return new JSONObject();
        }
    }

    private static void save(Context context, JSONObject state) throws JSONException {
        // A launcher tap must be durable even if Android kills the receiver process.
        if (!prefs(context).edit().putString(STATE, state.toString()).commit()) {
            throw new JSONException("Could not save widget counter");
        }
    }

    private static String dayKey() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    static int dhikrIndex(JSONObject state) {
        String id = state.optString("dhikr");
        for (int i = 0; i < DHIKR.length; i++) {
            if (DHIKR[i].equals(id)) return i;
        }
        return 0;
    }

    /*
     * The pending batch and the new-tap queue live in the same transaction.
     * Retrying a fetch returns the same ID; a late ack never removes fresh taps.
     */
    static JSONObject getBatch(Context context) throws JSONException {
        synchronized (LOCK) {
            JSONObject state = read(context);
            JSONObject active = state.optJSONObject("active");
            if (active != null) return active;
            JSONObject queue = state.optJSONObject("queue");
            if (queue == null || queue.length() == 0) return new JSONObject();
            active = new JSONObject().put("id", UUID.randomUUID().toString()).put("days", queue);
            JSONObject queueDhikr = state.optJSONObject("queueDhikr");
            if (queueDhikr != null) active.put("dhikr", queueDhikr);
            state.put("active", active);
            state.remove("queue");
            state.remove("queueDhikr");
            save(context, state);
            return active;
        }
    }

    static void report(Context context, String batchId, String snapshotDay, long todayCount, String language) throws JSONException {
        synchronized (LOCK) {
            JSONObject state = read(context);
            JSONObject active = state.optJSONObject("active");
            if (active != null && batchId.equals(active.optString("id"))) state.remove("active");
            if (dayKey().equals(snapshotDay)) {
                state.put("appDay", snapshotDay);
                state.put("appToday", Math.max(0L, todayCount));
            }
            if (language.matches("[a-z]{2,3}")) state.put("lang", language);
            save(context, state);
        }
        refresh(context);
    }

    private static void increment(Context context) throws JSONException {
        synchronized (LOCK) {
            JSONObject state = read(context);
            JSONObject queue = state.optJSONObject("queue");
            if (queue == null) queue = new JSONObject();
            String today = dayKey();
            long value = queue.optLong(today);
            if (value < Integer.MAX_VALUE) {
                queue.put(today, value + 1);
                JSONObject queueDhikr = state.optJSONObject("queueDhikr");
                if (queueDhikr == null) queueDhikr = new JSONObject();
                JSONObject dayDhikr = queueDhikr.optJSONObject(today);
                if (dayDhikr == null) dayDhikr = new JSONObject();
                String id = DHIKR[dhikrIndex(state)];
                dayDhikr.put(id, dayDhikr.optLong(id) + 1);
                queueDhikr.put(today, dayDhikr);
                state.put("queueDhikr", queueDhikr);
            }
            state.put("queue", queue);
            save(context, state);
        }
        refresh(context);
    }

    private static long value(JSONObject map, String day) {
        return map == null ? 0 : Math.max(0, map.optLong(day));
    }

    static long total(Context context, String day) {
        synchronized (LOCK) {
            JSONObject state = read(context);
            JSONObject active = state.optJSONObject("active");
            long merged = day.equals(state.optString("appDay")) ? state.optLong("appToday") : 0;
            return merged + value(state.optJSONObject("queue"), day)
                + value(active == null ? null : active.optJSONObject("days"), day);
        }
    }

    private static PendingIntent receiver(Context context, String action, int code) {
        return PendingIntent.getBroadcast(context, code,
            new Intent(context, ZadTasbihWidget.class).setAction(action), FLAGS);
    }

    @Override public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent.getAction();
        if (INCREMENT.equals(action) || RESET.equals(action) || CHANGE.equals(action)) {
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            if (manager.getAppWidgetIds(new ComponentName(context, ZadTasbihWidget.class)).length == 0) return;
            try {
                if (RESET.equals(action) || CHANGE.equals(action)) {
                    // A session offset never changes the app snapshot or pending batches.
                    synchronized (LOCK) {
                        String day = dayKey();
                        JSONObject state = read(context);
                        if (CHANGE.equals(action)) {
                            state.put("dhikr", DHIKR[(dhikrIndex(state) + 1) % DHIKR.length]);
                        }
                        state.put("sessionDay", day).put("baseline", total(context, day));
                        save(context, state);
                    }
                    refresh(context);
                } else {
                    increment(context);
                }
            } catch (JSONException ignored) {
                // Do not show an increment that was not durably saved.
            }
        } else if (ROLLOVER.equals(action) || Intent.ACTION_TIME_CHANGED.equals(action)
            || Intent.ACTION_TIMEZONE_CHANGED.equals(action) || Intent.ACTION_DATE_CHANGED.equals(action)) {
            refresh(context);
        }
    }

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        refresh(context);
    }

    @Override public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        refresh(context);
    }

    @Override public void onDisabled(Context context) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (alarms != null) alarms.cancel(receiver(context, ROLLOVER, 2662));
    }

    private static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, ZadTasbihWidget.class));
        if (ids.length == 0) return;
        Locale fallback = context.getResources().getConfiguration().getLocales().get(0);
        String language = read(context).optString("lang", fallback.getLanguage());
        Locale widgetLocale = ("ar".equals(language) || "ckb".equals(language) || "ur".equals(language))
            ? Locale.forLanguageTag("ar") : Locale.ENGLISH;
        Configuration config = new Configuration(context.getResources().getConfiguration());
        config.setLocale(widgetLocale);
        Context localized = context.createConfigurationContext(config);
        String day = dayKey();
        JSONObject state = read(context);
        boolean session = day.equals(state.optString("sessionDay"));
        long today = total(context, day);
        long shown = session ? Math.max(0L, today - state.optLong("baseline")) : today;
        String phrase = localized.getString(LABELS[dhikrIndex(state)]);
        String label = localized.getString(session ? R.string.zad_session : R.string.zad_today);
        String description = localized.getString(R.string.zad_tasbih_today,
            NumberFormat.getIntegerInstance(widgetLocale).format(today));
        Intent launch = new Intent(context, MainActivity.class)
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(OPEN_KEY, true);
        PendingIntent open = PendingIntent.getActivity(context, 2663, launch, FLAGS);
        PendingIntent add = receiver(context, INCREMENT, 2661);
        for (int id : ids) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.zad_tasbih_widget);
            int[] card = ZadWidgetFit.apply(context, manager, id, views, R.id.zad_tasbih_frame, 160f / 210f);
            int w = card[0];
            int h = card[1];
            views.setImageViewBitmap(R.id.zad_tasbih_open, ZadWidgetText.draw(
                localized, label, R.font.zad_tajawal_bold, 0xFFFFF1D8,
                Math.round(0.60f * w), Math.round(0.062f * h), 1, 0.055f * h));
            views.setImageViewBitmap(R.id.zad_tasbih_count, ZadWidgetText.digits(
                localized, shown, Math.round(0.58f * w), Math.round(0.165f * h)));
            views.setImageViewBitmap(R.id.zad_tasbih_phrase, ZadWidgetText.draw(
                localized, phrase, R.font.zad_amiri_bold, 0xFFFFDA93,
                Math.round(0.56f * w), Math.round(0.128f * h), 1, 0.085f * h));
            boolean compact = w < 110 * context.getResources().getDisplayMetrics().density;
            views.setContentDescription(R.id.zad_tasbih_open, localized.getString(R.string.zad_tasbih_open));
            views.setContentDescription(R.id.zad_tasbih_count, session ? label + " " + shown + ", " + description : description);
            views.setContentDescription(R.id.zad_tasbih_phrase,
                compact ? phrase : phrase + ", " + localized.getString(R.string.zad_change_dhikr));
            views.setContentDescription(R.id.zad_tasbih_increment, phrase + " +1");
            // On a one-cell widget the reset key is too small to hit safely, so its area counts.
            views.setContentDescription(R.id.zad_tasbih_reset,
                compact ? phrase + " +1" : localized.getString(R.string.zad_reset_session));
            views.setOnClickPendingIntent(R.id.zad_tasbih_reset, compact ? add : receiver(context, RESET, 2664));
            views.setOnClickPendingIntent(R.id.zad_tasbih_phrase, compact ? add : receiver(context, CHANGE, 2665));
            views.setOnClickPendingIntent(R.id.zad_tasbih_open, open);
            views.setOnClickPendingIntent(R.id.zad_tasbih_count, open);
            views.setOnClickPendingIntent(R.id.zad_tasbih_increment, add);
            manager.updateAppWidget(id, views);
        }

        Calendar midnight = Calendar.getInstance();
        midnight.add(Calendar.DATE, 1);
        midnight.set(Calendar.HOUR_OF_DAY, 0);
        midnight.set(Calendar.MINUTE, 0);
        midnight.set(Calendar.SECOND, 0);
        midnight.set(Calendar.MILLISECOND, 0);
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (alarms != null) alarms.set(AlarmManager.RTC, midnight.getTimeInMillis() + 1000L,
            receiver(context, ROLLOVER, 2662));
    }
}
