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
import java.io.File;
import java.io.FileOutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import java.util.HashMap;
import java.util.Map;

public abstract class ZadPlayerWidget extends AppWidgetProvider {
    static final String KIND = "zadPlayerKind", ACTION = "zadPlayerAction";
    private static final Map<String, JSONObject> live = new HashMap<>();
    private static final ExecutorService artWorker=Executors.newSingleThreadExecutor();
    private static final Set<String> fetching=new HashSet<>();
    private static final Map<String,Long> retryAfter=new HashMap<>();
    private static boolean portrait(String path) {return path!=null&&path.matches("images/reciters/[a-zA-Z0-9_'-]+\\.webp");}
    private static File portraitFile(Context c,String path){return new File(c.getCacheDir(),"zad-player-"+path.substring(path.lastIndexOf('/')+1));}
    // Live-site wrappers have no bundled reciter images. Fetch only a known
    // relative portrait on the configured HTTPS origin, never a supplied URL.
    // The launcher is updated immediately with dedicated fallback artwork, then
    // refreshed once the bounded, decoded image has been cached.
    static void prepareArtwork(Context c,String kind,String path,String base) {
        if(!"audio".equals(kind)||!portrait(path)||base==null)return;
        Context app=c.getApplicationContext();
        try(InputStream in=app.getAssets().open("public/"+path)){return;}catch(Exception ignored){}
        File target=portraitFile(app,path);
        if(target.isFile())return;
        synchronized(fetching){
            long now=System.currentTimeMillis();
            if(retryAfter.getOrDefault(path,0L)>now||!fetching.add(path))return;
            retryAfter.put(path,now+300000L);
        }
        artWorker.execute(()->{
            boolean ready=false;File tmp=new File(target.getPath()+".tmp");HttpURLConnection con=null;
            try{
                URL root=new URL(base), url=new URL(base.replaceAll("/+$","")+"/"+path);
                if(!"https".equals(root.getProtocol())||!root.getHost().equals(url.getHost())||root.getPort()!=url.getPort())return;
                con=(HttpURLConnection)url.openConnection();con.setInstanceFollowRedirects(false);
                con.setConnectTimeout(6000);con.setReadTimeout(6000);
                if(con.getResponseCode()!=200||con.getContentLength()>524288)return;
                try(InputStream in=con.getInputStream();FileOutputStream out=new FileOutputStream(tmp)){
                    byte[] buf=new byte[8192];int n,total=0;
                    while((n=in.read(buf))!=-1){total+=n;if(total>524288)throw new java.io.IOException("Portrait too large");out.write(buf,0,n);}
                }
                BitmapFactory.Options opts=new BitmapFactory.Options();opts.inJustDecodeBounds=true;
                BitmapFactory.decodeFile(tmp.getPath(),opts);
                if(opts.outWidth>0&&opts.outHeight>0&&opts.outWidth<=1024&&opts.outHeight<=1024)ready=tmp.renameTo(target);
            }catch(Exception ignored){}finally{
                if(con!=null)con.disconnect();tmp.delete();synchronized(fetching){fetching.remove(path);}
                if(ready)new android.os.Handler(android.os.Looper.getMainLooper()).post(()->refresh(app,"audio"));
            }
        });
    }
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
        int[] size = size(c, manager.getAppWidgetOptions(id));
        manager.updateAppWidget(id, views(c, id, kind, p.getBoolean(id+"_dark", true),
            p.getBoolean(id+"_system", true), p.getInt(id+"_transparency", 40),
            size[0], size[1], true));
    }
    // Launchers report a range: portrait is the narrow, tall end; landscape the
    // wide, short one. Reading the minimum height in portrait would hide two rows.
    private static int[] size(Context c, Bundle o) {
        boolean land = c.getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE;
        int width = o.getInt(land ? AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH : AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
        int height = o.getInt(land ? AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
        return new int[]{width > 0 ? width : 300, height > 0 ? height : 70};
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
    private static Bitmap background(int width,int height,int color,int transparency) {
        // The bitmap follows the host's proportions, so corners do not stretch.
        float scale=Math.min(2f,720f/Math.max(1,Math.max(width,height)));
        int w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
        Bitmap b=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);
        Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(color);p.setAlpha(255*(100-Math.max(0,Math.min(100,transparency)))/100);
        float radius=Math.min(h/2f,22f*scale);
        new Canvas(b).drawRoundRect(new RectF(0,0,w,h),radius,radius,p);
        return b;
    }
    private static Bitmap icon(Context c,String icon,int foreground,int fill,int size) {
        int n=dp(c,size);
        Bitmap b=Bitmap.createBitmap(n,n,Bitmap.Config.ARGB_8888);
        Canvas cv=new Canvas(b);cv.scale(n/24f,n/24f);
        Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
        if(fill!=0){p.setColor(fill);cv.drawCircle(12,12,11.8f,p);}
        p.setColor(foreground);
        if("settings".equals(icon)){
            p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(1.8f);cv.drawCircle(12,12,5.5f,p);cv.drawCircle(12,12,2,p);
            for(int i=0;i<8;i++){cv.save();cv.rotate(i*45,12,12);cv.drawLine(12,3,12,6,p);cv.restore();}
        }else{
            cv.translate(12,12);cv.scale(.52f,.52f);cv.translate(-12,-12);
            if("pause".equals(icon)){cv.drawRoundRect(5,3,10,21,1,1,p);cv.drawRoundRect(14,3,19,21,1,1,p);}
            else{
                boolean previous="previous".equals(icon),next="next".equals(icon);
                if(previous){cv.translate(24,0);cv.scale(-1,1);}
                Path path=new Path();path.moveTo(5,3);path.lineTo(next||previous?17:21,12);path.lineTo(5,21);path.close();cv.drawPath(path,p);
                if(next||previous)cv.drawRoundRect(18,3,21,21,1,1,p);
            }
        }
        return b;
    }
    private static Bitmap artwork(Context c,String kind,String path) {
        Bitmap b=null;boolean dedicated=!"radio".equals(kind);
        if("audio".equals(kind)&&portrait(path)){
            try(InputStream in=c.getAssets().open("public/"+path)){b=BitmapFactory.decodeStream(in);}catch(Exception ignored){}
            if(b==null)b=BitmapFactory.decodeFile(portraitFile(c,path).getPath());
            dedicated=b==null;
        }else if("audio".equals(kind)&&(path==null||path.isEmpty())){
            // Nothing opened yet: play starts the default reciter, so show them.
            b=BitmapFactory.decodeResource(c.getResources(),R.drawable.zad_player_default_reciter);
            dedicated=b==null;
        }
        if(b==null)b=BitmapFactory.decodeResource(c.getResources(),"radio".equals(kind)?R.drawable.zad_player_radio_album:R.drawable.zad_player_audio_art);
        if(b==null)return null;
        int n=320;
        Bitmap rounded=Bitmap.createBitmap(n,n,Bitmap.Config.ARGB_8888);
        Canvas cv=new Canvas(rounded);Paint p=new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
        RectF card=new RectF(0,0,n,n);
        Path clip=new Path();clip.addRoundRect(card,48,48,Path.Direction.CW);cv.clipPath(clip);
        if(dedicated){
            p.setShader(new android.graphics.LinearGradient(0,0,n,n,0xff244759,0xff102533,android.graphics.Shader.TileMode.CLAMP));
            cv.drawRect(card,p);p.setShader(null);
            cv.drawBitmap(b,null,new RectF(40,40,n-40,n-40),p);
        }else{
            int side=Math.min(b.getWidth(),b.getHeight()),x=(b.getWidth()-side)/2,y=(b.getHeight()-side)/2;
            cv.drawBitmap(b,new android.graphics.Rect(x,y,x+side,y+side),card,p);
        }
        return rounded;
    }
    private static Bitmap track(int accent,int rail,int progress) {
        Bitmap b=Bitmap.createBitmap(320,12,Bitmap.Config.ARGB_8888);
        Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);Canvas cv=new Canvas(b);
        p.setColor(rail);cv.drawRoundRect(0,2,320,10,5,5,p);
        p.setColor(accent);float end=320*Math.max(0,Math.min(100,progress))/100f;
        if(end>0)cv.drawRoundRect(0,2,end,10,5,5,p);
        return b;
    }
    private static Bitmap wave(int color) {
        Bitmap b=Bitmap.createBitmap(128,36,Bitmap.Config.ARGB_8888);
        Canvas cv=new Canvas(b);Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);p.setColor(color);
        int[] heights={6,16,25,12,30,18,8,24,16,32,12,22,7};
        for(int i=0;i<heights.length;i++){float x=5+i*9,h=heights[i];cv.drawRoundRect(x,(36-h)/2f,x+4,(36+h)/2f,2,2,p);}
        return b;
    }
    private static String time(int seconds){
        int s=Math.max(0,Math.min(86400,seconds));
        return String.format(java.util.Locale.ROOT,"%d:%02d",s/60,s%60);
    }
    static RemoteViews views(Context c,int id,String kind,boolean dark,boolean system,int transparency,int width,int height,boolean clicks) {
        if(system)dark=(c.getResources().getConfiguration().uiMode&Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;
        int text=dark?0xfffff9ee:0xff162d36,accent=dark?0xffe8c279:0xff05766f,
            muted=dark?0xffbbccce:0xff52635c,button=dark?0xff263b48:0xffdfe7dd,rail=dark?0xff45555c:0xffd7caad;
        JSONObject state=snapshot(c,kind);
        boolean playing=state.optBoolean("playing"),busy=state.optBoolean("busy"),radio="radio".equals(kind);
        // Three shapes: one row, one tall row, and two rows with the controls
        // under the artwork and title.
        boolean expanded=height>=140, compact=!expanded&&height>=88, row=!expanded&&!compact;
        boolean shortRow=row&&height<52;
        int layout=expanded?R.layout.zad_player_widget_expanded:compact?R.layout.zad_player_widget_compact:R.layout.zad_player_widget;
        RemoteViews v=new RemoteViews(c.getPackageName(),layout);
        v.setImageViewBitmap(R.id.zad_player_background,background(width,height,dark?0xff122633:0xfff6eede,transparency));
        Bitmap art=artwork(c,kind,state.optString("art"));
        if(art!=null)v.setImageViewBitmap(R.id.zad_player_art,art);
        else v.setImageViewResource(R.id.zad_player_art,R.mipmap.ic_launcher);
        if(Build.VERSION.SDK_INT>=31){
            int side=expanded?Math.max(48,Math.min(104,height-112)):compact?Math.max(56,Math.min(96,height-16)):Math.max(28,Math.min(70,height-4));
            v.setViewLayoutWidth(R.id.zad_player_art,side,TypedValue.COMPLEX_UNIT_DIP);
            v.setViewLayoutHeight(R.id.zad_player_art,side,TypedValue.COMPLEX_UNIT_DIP);
            if(row)v.setViewLayoutHeight(R.id.zad_player_row_controls,Math.max(28,Math.min(48,height-4)),TypedValue.COMPLEX_UNIT_DIP);
        }
        // A narrow single row keeps play and next, and gives the title the space.
        if(row)v.setViewVisibility(R.id.zad_player_previous,width<280?View.GONE:View.VISIBLE);
        // Preserve the gear on wider rows; supported Android 12 hosts can
        // reopen appearance by long press when the narrow layout hides it.
        if(row)v.setViewVisibility(R.id.zad_player_settings,Build.VERSION.SDK_INT>=31&&width<320?View.GONE:View.VISIBLE);
        if(row){
            v.setTextViewTextSize(R.id.zad_player_title,TypedValue.COMPLEX_UNIT_SP,shortRow?12:14);
            v.setTextViewTextSize(R.id.zad_player_subtitle,TypedValue.COMPLEX_UNIT_SP,shortRow?10:11);
        }
        String title=state.optString("title","");if(title.trim().isEmpty())title=c.getString(label(kind));
        if(!radio)title=title.replaceFirst("^\\s*[0-9٠-٩]+\\s*[-–—.]\\s*","");
        String sub=state.optString("subtitle","");boolean arabic=title.matches(".*[\u0600-\u06ff].*");
        if(radio)sub=playing?(arabic?"● بث مباشر":"● "+c.getString(R.string.zad_player_live)):busy?(arabic?"جارٍ الاتصال…":c.getString(R.string.zad_player_connecting)):(arabic?"اضغط للاستماع":c.getString(R.string.zad_player_stopped));
        else if(sub.trim().isEmpty())sub=c.getString(R.string.zad_player_stopped);
        v.setTextViewText(R.id.zad_player_title,title);v.setTextViewText(R.id.zad_player_subtitle,sub);
        v.setTextColor(R.id.zad_player_title,text);v.setTextColor(R.id.zad_player_subtitle,radio&&playing?accent:muted);
        int small=expanded?42:compact?28:shortRow?24:28,big=expanded?52:compact?34:shortRow?30:40;
        v.setImageViewBitmap(R.id.zad_player_previous,icon(c,"previous",text,button,small));
        v.setImageViewBitmap(R.id.zad_player_toggle,icon(c,playing||busy?"pause":"play",dark?0xff122630:Color.WHITE,accent,big));
        v.setImageViewBitmap(R.id.zad_player_next,icon(c,"next",text,button,small));
        v.setImageViewBitmap(R.id.zad_player_settings,icon(c,"settings",muted,0,expanded?22:18));
        v.setContentDescription(R.id.zad_player_toggle,c.getString(playing||busy?R.string.zad_player_pause:R.string.zad_player_play));
        if(expanded){
            v.setViewVisibility(R.id.zad_player_timeline,radio?View.GONE:View.VISIBLE);
            v.setViewVisibility(R.id.zad_player_radio_activity,radio?View.VISIBLE:View.GONE);
            if(radio)v.setImageViewBitmap(R.id.zad_player_wave,wave(playing?accent:rail));
            else{
                v.setImageViewBitmap(R.id.zad_player_progress,track(accent,rail,state.optInt("progress")));
                v.setTextViewText(R.id.zad_player_elapsed,time(state.optInt("elapsed")));
                v.setTextViewText(R.id.zad_player_duration,time(state.optInt("duration")));
                v.setTextColor(R.id.zad_player_elapsed,muted);v.setTextColor(R.id.zad_player_duration,muted);
            }
        }
        if(row){
            boolean timed=!shortRow&&!radio&&state.optInt("duration")>0;
            v.setViewVisibility(R.id.zad_player_progress,timed?View.VISIBLE:View.GONE);
            if(timed)v.setImageViewBitmap(R.id.zad_player_progress,track(accent,rail,state.optInt("progress")));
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
            Bundle options=AppWidgetManager.getInstance(this).getAppWidgetOptions(id);
            int[] shown=size(this,options);int width=shown[0],height=shown[1];
            FrameLayout preview=new FrameLayout(this);screen.addView(preview,new LinearLayout.LayoutParams(-1,dp(this,Math.max(36,height))));
            RadioGroup choice=new RadioGroup(this);
            RadioButton light=new RadioButton(this);light.setId(View.generateViewId());light.setText(R.string.zad_player_light);
            RadioButton dark=new RadioButton(this);dark.setId(View.generateViewId());dark.setText(R.string.zad_player_dark);
            choice.addView(light);choice.addView(dark);choice.check(p.getBoolean(id+"_dark",true)?dark.getId():light.getId());screen.addView(choice);
            Switch system=new Switch(this);system.setText(R.string.zad_player_system);system.setChecked(p.getBoolean(id+"_system",true));screen.addView(system);
            TextView transparency=new TextView(this);screen.addView(transparency);
            SeekBar slider=new SeekBar(this);slider.setMax(100);slider.setProgress(p.getInt(id+"_transparency",40));screen.addView(slider);
            Runnable redraw=()->{
                transparency.setText(getString(R.string.zad_player_transparency,slider.getProgress()));
                preview.removeAllViews();preview.addView(views(this,id,kind,choice.getCheckedRadioButtonId()==dark.getId(),system.isChecked(),slider.getProgress(),width,height,false).apply(this,preview));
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
