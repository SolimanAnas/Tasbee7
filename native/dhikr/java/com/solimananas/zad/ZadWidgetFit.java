package com.solimananas.zad;

import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.res.Configuration;
import android.os.Bundle;
import android.widget.RemoteViews;

final class ZadWidgetFit {
    static int[] apply(Context context, AppWidgetManager manager, int widgetId, RemoteViews views, int frameId, float ratio) {
        Bundle options = manager.getAppWidgetOptions(widgetId);
        boolean landscape = context.getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE;
        int width = options == null ? 0 : options.getInt(
            landscape ? AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH : AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
        int height = options == null ? 0 : options.getInt(
            landscape ? AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
        float density = context.getResources().getDisplayMetrics().density;
        if (width <= 0 || height <= 0) {
            views.setViewPadding(frameId, 0, 0, 0, 0);
            return new int[]{
                Math.max(1, Math.round(160f * density)),
                Math.max(1, Math.round(160f * density / ratio))
            };
        }
        int padX = 0;
        int padY = 0;
        if (width / (float) height > ratio) {
            padX = Math.round((width - height * ratio) * density / 2f);
        } else {
            padY = Math.round((height - width / ratio) * density / 2f);
        }
        views.setViewPadding(frameId, padX, padY, padX, padY);
        return new int[]{
            Math.max(1, Math.round(width * density) - padX * 2),
            Math.max(1, Math.round(height * density) - padY * 2)
        };
    }
}
