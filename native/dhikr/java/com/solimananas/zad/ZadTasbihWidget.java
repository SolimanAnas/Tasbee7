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
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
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
    private static final String ROLLOVER = "com.solimananas.zad.WIDGET_TASBIH_ROLLOVER";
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
            state.put("active", active);
            state.remove("queue");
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
            if (value < Integer.MAX_VALUE) queue.put(today, value + 1);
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
        if (INCREMENT.equals(action) || RESET.equals(action)) {
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            if (manager.getAppWidgetIds(new ComponentName(context, ZadTasbihWidget.class)).length == 0) return;
            try {
                if (RESET.equals(action)) {
                    // A session offset never changes the app snapshot or pending batches.
                    synchronized (LOCK) {
                        String day = dayKey();
                        JSONObject state = read(context);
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

    // A small transparent seven-segment strip, scaled by the launcher ImageView.
    private static Bitmap digits(long number) {
        String text = Long.toString(number);
        Bitmap image = Bitmap.createBitmap(text.length() * 48, 78, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(image);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(0xFFF8FCFF);
        paint.setStrokeWidth(7);
        paint.setStrokeCap(Paint.Cap.ROUND);
        int[] masks = {63, 6, 91, 79, 102, 109, 125, 7, 127, 111};
        int[][] bars = {{10,6,38,6}, {41,11,41,34}, {41,44,41,67}, {10,72,38,72},
            {7,44,7,67}, {7,11,7,34}, {10,39,38,39}};
        for (int i = 0; i < text.length(); i++) {
            int mask = masks[text.charAt(i) - '0'];
            for (int j = 0; j < bars.length; j++) {
                int[] b = bars[j];
                if ((mask & (1 << j)) != 0) canvas.drawLine(b[0], b[1], b[2], b[3], paint);
            }
            canvas.translate(48, 0);
        }
        return image;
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
        Bitmap display = digits(shown);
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
            views.setTextViewText(R.id.zad_tasbih_open, label);
            views.setImageViewBitmap(R.id.zad_tasbih_count, display);
            views.setTextViewText(R.id.zad_tasbih_phrase, localized.getString(R.string.zad_subhan));
            views.setContentDescription(R.id.zad_tasbih_open, localized.getString(R.string.zad_tasbih_open));
            views.setContentDescription(R.id.zad_tasbih_count, session ? label + " " + shown + ", " + description : description);
            views.setContentDescription(R.id.zad_tasbih_increment, localized.getString(R.string.zad_tasbih_increment));
            views.setContentDescription(R.id.zad_tasbih_reset, localized.getString(R.string.zad_reset_session));
            views.setOnClickPendingIntent(R.id.zad_tasbih_reset, receiver(context, RESET, 2664));
            views.setOnClickPendingIntent(R.id.zad_tasbih_phrase, add);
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
