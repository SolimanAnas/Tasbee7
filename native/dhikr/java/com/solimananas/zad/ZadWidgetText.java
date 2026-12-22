package com.solimananas.zad;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Rect;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextDirectionHeuristics;
import android.text.TextPaint;
import androidx.core.content.res.ResourcesCompat;

final class ZadWidgetText {
    static Bitmap draw(Context context, CharSequence text, int fontRes, int color,
                       int width, int height, int maxLines, float maxTextPx) {
        int w = Math.max(1, width);
        int h = Math.max(1, height);
        Bitmap bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        if (text == null || text.length() == 0) return bitmap;
        TextPaint paint = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(color);
        paint.setTypeface(ResourcesCompat.getFont(context, fontRes));
        String trimmed = text.toString().trim();
        String[] words = trimmed.isEmpty() ? new String[0] : trimmed.split("\\s+");
        float start = Math.max(6f, maxTextPx);
        StaticLayout chosen = null;
        for (float size = start; size >= 6f; size -= 0.5f) {
            paint.setTextSize(size);
            if (!wordsFit(paint, words, w)) continue;
            StaticLayout layout = buildLayout(text, paint, w);
            if (layout.getHeight() <= h && layout.getLineCount() <= maxLines) {
                chosen = layout;
                break;
            }
        }
        if (chosen == null) {
            paint.setTextSize(6f);
            chosen = buildLayout(text, paint, w);
        }
        Canvas canvas = new Canvas(bitmap);
        canvas.translate(0f, (h - chosen.getHeight()) / 2f);
        chosen.draw(canvas);
        return bitmap;
    }

    static Bitmap digits(Context context, long number, int width, int height) {
        int w = Math.max(1, width);
        int h = Math.max(1, height);
        Bitmap bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        String text = Long.toString(number);
        int cells = Math.max(3, text.length());
        StringBuilder sb = new StringBuilder(cells);
        for (int i = 0; i < cells; i++) sb.append('8');
        String mask = sb.toString();
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        paint.setTypeface(ResourcesCompat.getFont(context, R.font.zad_dseg7));
        paint.setTextAlign(Paint.Align.RIGHT);
        Rect bounds = new Rect();
        float chosenSize = 6f;
        float maskW = 0f;
        float start = Math.max(6f, h * 1.5f);
        for (float size = start; size >= 6f; size -= 0.5f) {
            paint.setTextSize(size);
            float measured = paint.measureText(mask);
            paint.getTextBounds("8", 0, 1, bounds);
            if (measured <= w && bounds.height() <= h) {
                chosenSize = size;
                maskW = measured;
                break;
            }
        }
        if (maskW == 0f) {
            paint.setTextSize(chosenSize);
            maskW = paint.measureText(mask);
            paint.getTextBounds("8", 0, 1, bounds);
        }
        Canvas canvas = new Canvas(bitmap);
        float x = (w + maskW) / 2f;
        float y = h / 2f - (bounds.top + bounds.bottom) / 2f;
        paint.setColor(0x16FFE9B8);
        canvas.drawText(mask, x, y, paint);
        paint.setColor(0xFFFFE9B8);
        paint.setShadowLayer(chosenSize * 0.10f, 0f, 0f, 0x99FFB84D);
        canvas.drawText(text, x, y, paint);
        return bitmap;
    }

    private static boolean wordsFit(TextPaint paint, String[] words, int width) {
        for (String word : words) {
            if (paint.measureText(word) > width) return false;
        }
        return true;
    }

    private static StaticLayout buildLayout(CharSequence text, TextPaint paint, int width) {
        return StaticLayout.Builder.obtain(text, 0, text.length(), paint, width)
            .setAlignment(Layout.Alignment.ALIGN_CENTER)
            .setIncludePad(true)
            .setTextDirection(TextDirectionHeuristics.FIRSTSTRONG_LTR)
            .build();
    }
}
