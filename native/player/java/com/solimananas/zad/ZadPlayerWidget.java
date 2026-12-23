package com.solimananas.zad;

import android.app.Activity;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.RemoteViews;
import android.widget.SeekBar;
import android.widget.Switch;
import android.widget.TextView;
import org.json.JSONObject;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

public abstract class ZadPlayerWidget extends AppWidgetProvider {
    static final String KIND = "zadPlayerKind", ACTION = "zadPlayerAction";
    private static final Map<String, JSONObject> live = new HashMap<>();
    public static class Audio extends ZadPlayerWidget { protected String kind() { return "audio"; } }
    public static class Radio extends ZadPlayerWidget { protected String kind() { return "radio"; } }
    protected abstract String kind();
    static boolean valid(String kind) { return "audio".equals(kind) || "radio".equals(kind); }
    static Class<?> provider(String kind) { return "radio".equals(kind) ? Radio.class : Audio.class; }
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("zad_player_widgets", Context.MODE_PRIVATE); }
    private static int dp(Context c, float d) { return Math.round(d * c.getResources().getDisplayMetrics().density); }
    static int label(String kind) { return "radio".equals(kind) ? R.string.zad_radio_widget_name : R.string.zad_audio_widget_name; }
    static void save(Context c, String kind, JSONObject state) {
        live.put(kind, state);
        // Only metadata survives process death; playback truth never does.
        prefs(c).edit().putString("state_" + kind, state.toString()).apply();
        refresh(c, kind);
    }
    static void disconnected(Context c) {
        live.clear();
        refresh(c, "audio"); refresh(c, "radio");
    }
    private static JSONObject snapshot(Context c, String kind) {
        JSONObject active = live.get(kind);
        if (active != null) return active;
        try {
            JSONObject last = new JSONObject(prefs(c).getString("state_" + kind, "{}"));
            last.put("playing", false); last.put("busy", false); last.put("attached", false);
            return last;
        } catch (Exception ignored) { return new JSONObject(); }
    }
    static void refresh(Context c, String kind) {
        AppWidgetManager manager = AppWidgetManager.getInstance(c);
        for (int id : manager.getAppWidgetIds(new ComponentName(c, provider(kind)))) {
            render(c, manager, id, kind);
        }
    }
    private static void render(Context c, AppWidgetManager manager, int id, String kind) {
        SharedPreferences p = prefs(c);
        Bundle size = manager.getAppWidgetOptions(id);
        manager.updateAppWidget(id, views(c, id, kind, p.getBoolean(id+"_dark", true),
            p.getBoolean(id+"_system", true), p.getInt(id+"_transparency", 40),
            size.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 70) >= 105, true));
    }
    @Override public void onUpdate(Context c, AppWidgetManager manager, int[] ids) {
        for (int id : ids) render(c, manager, id, kind());
    }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager manager, int id, Bundle options) {
        render(c, manager, id, kind());
    }
    @Override public void onDeleted(Context c, int[] ids) {
        SharedPreferences.Editor e = prefs(c).edit();
        for (int id : ids) e.remove(id+"_dark").remove(id+"_system").remove(id+"_transparency");
        e.apply();
    }
    private static String token(Context c) {
        SharedPreferences p=prefs(c);String token=p.getString("launch_token",null);
        if(token==null){token=java.util.UUID.randomUUID().toString();p.edit().putString("launch_token",token).commit();}
        return token;
    }
    static boolean authorized(Context c,Intent i) { return token(c).equals(i.getStringExtra("zadPlayerToken")); }
    static Intent openIntent(Context c, String kind, String action) {
        return new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP)
            .putExtra(KIND, kind).putExtra(ACTION, action).putExtra("zadPlayerToken",token(c));
    }
    private static PendingIntent intent(Context c, int id, String kind, String action, boolean activity, Class<?> target) {
        Intent i = new Intent(c, target).setData(Uri.parse("zad-player://widget/"+id+"/"+kind+"/"+action))
            .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id).putExtra(KIND, kind).putExtra(ACTION, action).putExtra("zadPlayerToken",token(c));
        if (activity) i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | (target == MainActivity.class ? Intent.FLAG_ACTIVITY_CLEAR_TOP : 0));
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        return activity ? PendingIntent.getActivity(c, id, i, flags) : PendingIntent.getBroadcast(c, id, i, flags);
    }
    @Override public void onReceive(Context c, Intent i) {
        super.onReceive(c, i);
        String action = i.getStringExtra(ACTION);
        if (!kind().equals(i.getStringExtra(KIND)) || !ZadPlayerWidgetPlugin.command(action)) return;
        int id = i.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, -1);
        AppWidgetManager manager = AppWidgetManager.getInstance(c);
        if (id < 0 || manager.getAppWidgetInfo(id) == null ||
            !new ComponentName(c, provider(kind())).equals(manager.getAppWidgetInfo(id).provider)) return;
        final PendingResult pending = goAsync();
        ZadPlayerWidgetPlugin.dispatch(kind(), action, handled -> {
            try {
                if (!handled) {
                    disconnected(c);
                    // User explicitly tapped the launcher control; if Android cannot
                    // resume the existing WebView, open the corresponding player.
                    try { c.startActivity(openIntent(c, kind(), action)); } catch (RuntimeException ignored) {}
                }
            } finally { pending.finish(); }
        });
    }
    private static Bitmap background(Context c, int color, int transparency) {
        int w=320, h=120;
        Bitmap b=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);
        Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(color); p.setAlpha(255*(100-Math.max(0,Math.min(100,transparency)))/100);
        new Canvas(b).drawRoundRect(new RectF(0,0,w,h),20,20,p);
        return b;
    }
    private static Bitmap icon(Context c, String icon, int color) {
        Bitmap b=Bitmap.createBitmap(dp(c,22),dp(c,22),Bitmap.Config.ARGB_8888);
        Canvas cv=new Canvas(b);cv.scale(b.getWidth()/24f,b.getHeight()/24f);
        Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);p.setColor(color);
        if ("pause".equals(icon)) { cv.drawRoundRect(5,3,10,21,1,1,p);cv.drawRoundRect(14,3,19,21,1,1,p); }
        else if ("settings".equals(icon)) {
            p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(2);cv.drawCircle(12,12,6,p);cv.drawCircle(12,12,2.3f,p);
            for(int n=0;n<8;n++){cv.save();cv.rotate(n*45,12,12);cv.drawLine(12,3,12,6,p);cv.restore();}
        } else {
            boolean previous="previous".equals(icon), next="next".equals(icon);
            if(previous){cv.translate(24,0);cv.scale(-1,1);}
            Path path=new Path();path.moveTo(5,3);path.lineTo(next||previous?17:21,12);path.lineTo(5,21);path.close();
            cv.drawPath(path,p);
            if(next||previous)cv.drawRoundRect(18,3,21,21,1,1,p);
        }
        return b;
    }
    private static Bitmap artwork(Context c, String requested) {
        String path = requested.matches("images/reciters/[a-zA-Z0-9_-]+\\.webp") ? requested : "images/album.png";
        for (String asset : new String[]{path,"images/album.png"}) {
            try (InputStream in = c.getAssets().open("public/"+asset)) {
                BitmapFactory.Options o=new BitmapFactory.Options(); o.inSampleSize=2;
                Bitmap b=BitmapFactory.decodeStream(in,null,o);
                if (b!=null) {
                    Bitmap scaled=Bitmap.createScaledBitmap(b,128,128,true);
                    Bitmap rounded=Bitmap.createBitmap(scaled.getWidth(),scaled.getHeight(),Bitmap.Config.ARGB_8888);
                    Canvas cv=new Canvas(rounded);Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
                    p.setShader(new android.graphics.BitmapShader(scaled,android.graphics.Shader.TileMode.CLAMP,android.graphics.Shader.TileMode.CLAMP));
                    cv.drawRoundRect(new RectF(0,0,rounded.getWidth(),rounded.getHeight()),16,16,p);
                    return rounded;
                }
            } catch (Exception ignored) {}
        }
        return null;
    }
    static RemoteViews views(Context c, int id, String kind, boolean dark, boolean system, int transparency, boolean tall, boolean clicks) {
        if(system) dark=(c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
        int text=dark?Color.WHITE:0xff18283a, accent=dark?0xffa5e8e3:0xff087c71;
        JSONObject state=snapshot(c,kind);
        boolean playing=state.optBoolean("playing"), busy=state.optBoolean("busy");
        boolean radio="radio".equals(kind);
        RemoteViews v=new RemoteViews(c.getPackageName(), R.layout.zad_player_widget);
        v.setImageViewBitmap(R.id.zad_player_background,background(c,dark?0xff111c30:0xfffff9ef,transparency));
        Bitmap art=artwork(c,state.optString("art"));
        if(art!=null)v.setImageViewBitmap(R.id.zad_player_art,art);
        else v.setImageViewResource(R.id.zad_player_art,R.mipmap.ic_launcher);
        v.setTextViewText(R.id.zad_player_title,state.optString("title",c.getString(label(kind))));
        String sub=radio?(playing?c.getString(R.string.zad_player_live):busy?c.getString(R.string.zad_player_connecting):c.getString(R.string.zad_player_stopped)):state.optString("subtitle",c.getString(R.string.zad_player_stopped));
        v.setTextViewText(R.id.zad_player_subtitle,sub);
        v.setTextColor(R.id.zad_player_title,text);v.setTextColor(R.id.zad_player_subtitle,radio&&playing?accent:text);
        v.setImageViewBitmap(R.id.zad_player_previous,icon(c,"previous",text));
        v.setImageViewBitmap(R.id.zad_player_toggle,icon(c,playing||busy?"pause":"play",accent));
        v.setImageViewBitmap(R.id.zad_player_next,icon(c,"next",text));
        v.setImageViewBitmap(R.id.zad_player_settings,icon(c,"settings",text));
        v.setContentDescription(R.id.zad_player_toggle,c.getString(playing||busy?R.string.zad_player_pause:R.string.zad_player_play));
        v.setViewVisibility(R.id.zad_player_progress,!radio&&tall?View.VISIBLE:View.GONE);
        v.setProgressBar(R.id.zad_player_progress,100,Math.max(0,Math.min(100,state.optInt("progress"))),false);
        if(tall) {
            v.setTextViewTextSize(R.id.zad_player_title,TypedValue.COMPLEX_UNIT_SP,17);
            v.setTextViewTextSize(R.id.zad_player_subtitle,TypedValue.COMPLEX_UNIT_SP,13);
            if(Build.VERSION.SDK_INT>=31)v.setViewLayoutWidth(R.id.zad_player_art,88,TypedValue.COMPLEX_UNIT_DIP);
        }
        if(clicks) {
            PendingIntent open=intent(c,id,kind,"open",true,MainActivity.class);
            v.setOnClickPendingIntent(R.id.zad_player_art,open);
            v.setOnClickPendingIntent(R.id.zad_player_title,open);
            v.setOnClickPendingIntent(R.id.zad_player_subtitle,open);
            v.setOnClickPendingIntent(R.id.zad_player_settings,intent(c,id,kind,"appearance",true,Appearance.class));
            // Warm playback runs on the existing page, without opening Zad. Cold
            // controls open Zad using an activity PendingIntent (launcher-safe).
            boolean warm=state.optBoolean("attached")&&ZadPlayerWidgetPlugin.connected();
            int[] buttons={R.id.zad_player_previous,R.id.zad_player_toggle,R.id.zad_player_next};
            String[] actions={"previous","toggle","next"};
            for(int n=0;n<buttons.length;n++) v.setOnClickPendingIntent(buttons[n],
                intent(c,id,kind,actions[n],!warm,warm?provider(kind):MainActivity.class));
        }
        return v;
    }
    public static class Appearance extends Activity {
        @Override public void onCreate(Bundle saved) {
            super.onCreate(saved);
            setResult(RESULT_CANCELED);
            int id=getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,-1);
            android.appwidget.AppWidgetProviderInfo info=AppWidgetManager.getInstance(this).getAppWidgetInfo(id);
            if(id<0||info==null){finish();return;}
            String kind=info.provider.equals(new ComponentName(this,Radio.class))?"radio":
                info.provider.equals(new ComponentName(this,Audio.class))?"audio":null;
            if(kind==null){finish();return;}
            SharedPreferences p=prefs(this);
            LinearLayout screen=new LinearLayout(this);screen.setOrientation(LinearLayout.VERTICAL);screen.setPadding(dp(this,20),dp(this,20),dp(this,20),dp(this,20));
            TextView title=new TextView(this);title.setText(label(kind));title.setTextSize(24);screen.addView(title);
            FrameLayout preview=new FrameLayout(this);screen.addView(preview,new LinearLayout.LayoutParams(-1,dp(this,86)));
            RadioGroup choice=new RadioGroup(this);
            RadioButton light=new RadioButton(this);light.setId(View.generateViewId());light.setText(R.string.zad_player_light);
            RadioButton dark=new RadioButton(this);dark.setId(View.generateViewId());dark.setText(R.string.zad_player_dark);
            choice.addView(light);choice.addView(dark);choice.check(p.getBoolean(id+"_dark",true)?dark.getId():light.getId());screen.addView(choice);
            Switch system=new Switch(this);system.setText(R.string.zad_player_system);system.setChecked(p.getBoolean(id+"_system",true));screen.addView(system);
            TextView transparency=new TextView(this);screen.addView(transparency);
            SeekBar slider=new SeekBar(this);slider.setMax(100);slider.setProgress(p.getInt(id+"_transparency",40));screen.addView(slider);
            Runnable redraw=()->{
                transparency.setText(getString(R.string.zad_player_transparency,slider.getProgress()));
                preview.removeAllViews();preview.addView(views(this,id,kind,choice.getCheckedRadioButtonId()==dark.getId(),system.isChecked(),slider.getProgress(),false,false).apply(this,preview));
                light.setEnabled(!system.isChecked());dark.setEnabled(!system.isChecked());
            };
            slider.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){
                public void onProgressChanged(SeekBar s,int value,boolean user){redraw.run();}
                public void onStartTrackingTouch(SeekBar s){}
                public void onStopTrackingTouch(SeekBar s){}
            });
            choice.setOnCheckedChangeListener((g,checked)->redraw.run());system.setOnCheckedChangeListener((b,checked)->redraw.run());
            LinearLayout row=new LinearLayout(this);row.setGravity(Gravity.END);
            Button cancel=new Button(this);cancel.setText(R.string.zad_player_cancel);cancel.setOnClickListener(v->finish());row.addView(cancel);
            Button save=new Button(this);save.setText(R.string.zad_player_save);save.setOnClickListener(v->{
                p.edit().putBoolean(id+"_dark",choice.getCheckedRadioButtonId()==dark.getId()).putBoolean(id+"_system",system.isChecked())
                    .putInt(id+"_transparency",slider.getProgress()).apply();
                render(this,AppWidgetManager.getInstance(this),id,kind);
                setResult(RESULT_OK,new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id));finish();
            });row.addView(save);screen.addView(row);
            android.widget.ScrollView scroll=new android.widget.ScrollView(this);scroll.addView(screen);setContentView(scroll);redraw.run();
        }
    }
}
