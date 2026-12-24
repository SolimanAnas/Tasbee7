package com.solimananas.zad;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import org.json.JSONObject;
import java.io.File;
import java.io.InputStream;

/** System notification, lock screen and headset transport controls.
 * Actual playback remains in the current WebView. No second audio engine. */
public class ZadMediaSessionService extends Service {
    private static final String CHANNEL="zad_media_playback";
    private static final int ID=63211;
    // All bridge and service operations are serialized on the main looper.
    private static ZadMediaSessionService instance;
    private static JSONObject latest;
    private static boolean starting;
    private MediaSession session;
    private final Handler main=new Handler(Looper.getMainLooper());
    private final Runnable idle=()->clear(this);
    private final Runnable watchdog=this::checkActive;
    private final Runnable shutdown=()->{if(latest==null)stopSelf();};
    private boolean foreground;
    private Bitmap art;
    private String artKey="";
    private boolean portraitLoaded;

    static void update(Context context,JSONObject state){
        if(!state.optBoolean("active")){clear(context);return;}
        if(latest==null&&!state.optBoolean("playing")&&!state.optBoolean("buffering"))return;
        latest=state;
        if(instance!=null){instance.render(state);return;}
        // A never-started/paused player is not grounds for a foreground service.
        if(starting||(!state.optBoolean("playing")&&!state.optBoolean("buffering")))return;
        if(!ZadMediaSessionPlugin.connected())return;
        starting=true;
        Intent i=new Intent(context,ZadMediaSessionService.class);
        try{
            if(Build.VERSION.SDK_INT>=26)context.startForegroundService(i);
            else context.startService(i);
        }catch(RuntimeException e){starting=false;throw e;}
    }
    static void clear(Context context){
        latest=null;
        if(instance!=null){instance.finish();return;}
        // If a start request is in flight, let onStartCommand satisfy the
        // foreground deadline and then stop immediately instead of racing it.
        if(!starting)context.stopService(new Intent(context,ZadMediaSessionService.class));
    }
    @Override public void onCreate(){
        super.onCreate();
        instance=this;
        if(Build.VERSION.SDK_INT>=26){
            NotificationChannel channel=new NotificationChannel(CHANNEL,"Media playback",NotificationManager.IMPORTANCE_LOW);
            channel.setSound(null,null);
            getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }
        session=new MediaSession(this,"Zad Al-Muslim");
        session.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS|MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
        session.setSessionActivity(openApp());
        session.setCallback(new MediaSession.Callback(){
            @Override public void onPlay(){command("play",0);}
            @Override public void onPause(){command("pause",0);}
            @Override public void onStop(){command("stop",0);}
            @Override public void onSkipToPrevious(){command("previoustrack",0);}
            @Override public void onSkipToNext(){command("nexttrack",0);}
            @Override public void onSeekTo(long pos){command("seekto",pos/1000d);}
        },main);
    }
    @Override public int onStartCommand(Intent intent,int flags,int startId){
        starting=false;
        JSONObject state=latest;
        if(state==null||!ZadMediaSessionPlugin.connected()){
            // Started via startForegroundService: satisfy its deadline even
            // when navigation or process loss invalidated the pending state.
            if(!foreground)promote(notification(new JSONObject()));
            finish();
            return START_NOT_STICKY;
        }
        render(state);
        // An explicit immutable action intent, never an exported receiver.
        if(intent!=null&&ZadMediaSessionPlugin.validAction(intent.getAction()))
            command(intent.getAction(),0);
        return START_NOT_STICKY;
    }
    private void command(String action,double seek){
        if(latest==null){finish();return;}
        ZadMediaSessionPlugin.dispatch(action,seek,handled->{
            if(!handled||"stop".equals(action))clear(this);
        });
    }
    private PendingIntent openApp(){
        Intent intent=new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(this,ID,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    private PendingIntent control(String name,int code){
        Intent intent=new Intent(this,ZadMediaSessionService.class).setAction(name);
        return PendingIntent.getService(this,code,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    private static long millis(JSONObject state,String key){
        double n=state.optDouble(key,0);
        return Double.isFinite(n)?Math.round(Math.max(0,Math.min(86400,n))*1000):0;
    }
    private static String label(JSONObject st,String key,String fallback){
        String value=st.optString(key,fallback);
        return value.substring(0,Math.min(240,value.length()));
    }
    private Bitmap artwork(JSONObject st){
        String key=st.optString("art");
        boolean portrait=key.matches("images/reciters/[a-zA-Z0-9_-]+\\.webp");
        File cached=portrait?new File(getCacheDir(),"zad-player-"+key.substring(key.lastIndexOf('/')+1)):null;
        if(art!=null&&key.equals(artKey)&&(!portrait||portraitLoaded||!cached.isFile()))return art;
        artKey=key;portraitLoaded=false;Bitmap b=null;
        if(portrait){
            try(InputStream in=getAssets().open("public/"+key)){b=BitmapFactory.decodeStream(in);}catch(Exception ignored){}
            if(b==null&&cached.isFile())b=BitmapFactory.decodeFile(cached.getPath());
            portraitLoaded=b!=null;
        }
        if(b==null)b=BitmapFactory.decodeResource(getResources(),("images/album.png".equals(key)?R.drawable.zad_player_radio_album:R.drawable.zad_player_audio_art));
        if(b!=null&&Math.max(b.getWidth(),b.getHeight())>512){
            float factor=512f/Math.max(b.getWidth(),b.getHeight());
            b=Bitmap.createScaledBitmap(b,Math.max(1,Math.round(b.getWidth()*factor)),Math.max(1,Math.round(b.getHeight()*factor)),true);
        }
        art=b;return b;
    }
    private Notification notification(JSONObject st){
        boolean active=st.optBoolean("playing")||st.optBoolean("buffering");
        Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,CHANNEL):new Notification.Builder(this);
        b.setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle(label(st,"title","Zad Al-Muslim"))
            .setContentText(label(st,"artist",""))
            .setLargeIcon(artwork(st)).setContentIntent(openApp())
            .setVisibility(Notification.VISIBILITY_PUBLIC).setShowWhen(false)
            .setOnlyAlertOnce(true).setOngoing(active)
            .setCategory(Notification.CATEGORY_TRANSPORT)
            .setDeleteIntent(control("stop",ID+4));
        int count=0;
        if(st.optBoolean("previous")){b.addAction(android.R.drawable.ic_media_previous,getString(R.string.zad_player_previous),control("previoustrack",ID+1));count++;}
        b.addAction(active?android.R.drawable.ic_media_pause:android.R.drawable.ic_media_play,getString(active?R.string.zad_player_pause:R.string.zad_player_play),control(active?"pause":"play",ID+2));count++;
        if(st.optBoolean("next")){b.addAction(android.R.drawable.ic_media_next,getString(R.string.zad_player_next),control("nexttrack",ID+3));count++;}
        int[] compact=new int[count];for(int i=0;i<count;i++)compact[i]=i;
        b.setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(compact));
        return b.build();
    }
    private void promote(Notification notification){
        if(Build.VERSION.SDK_INT>=29)startForeground(ID,notification,ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        else startForeground(ID,notification);
        foreground=true;
    }
    private void checkActive(){
        JSONObject expected=latest;
        if(expected==null)return;
        ZadMediaSessionPlugin.checkActive(active->{
            if(instance!=this||latest!=expected)return;
            if(!active)clear(this);
            else main.postDelayed(watchdog,30000);
        });
    }
    private void render(JSONObject st){
        if(session==null)return;
        main.removeCallbacks(idle);main.removeCallbacks(shutdown);main.removeCallbacks(watchdog);
        main.postDelayed(watchdog,30000);
        boolean playing=st.optBoolean("playing"), buffering=st.optBoolean("buffering");
        long duration=millis(st,"duration"), position=Math.min(duration,millis(st,"position"));
        float speed=playing?(float)Math.max(.25,Math.min(4,st.optDouble("rate",1))):0;
        long actions=PlaybackState.ACTION_PLAY|PlaybackState.ACTION_PAUSE|PlaybackState.ACTION_PLAY_PAUSE|PlaybackState.ACTION_STOP;
        if(st.optBoolean("previous"))actions|=PlaybackState.ACTION_SKIP_TO_PREVIOUS;
        if(st.optBoolean("next"))actions|=PlaybackState.ACTION_SKIP_TO_NEXT;
        if(st.optBoolean("seek")&&duration>0)actions|=PlaybackState.ACTION_SEEK_TO;
        MediaMetadata.Builder m=new MediaMetadata.Builder()
            .putString(MediaMetadata.METADATA_KEY_TITLE,label(st,"title","Zad Al-Muslim"))
            .putString(MediaMetadata.METADATA_KEY_ARTIST,label(st,"artist",""))
            .putString(MediaMetadata.METADATA_KEY_ALBUM,label(st,"album","Zad Al-Muslim"));
        if(duration>0)m.putLong(MediaMetadata.METADATA_KEY_DURATION,duration);
        Bitmap picture=artwork(st);if(picture!=null)m.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART,picture);
        session.setMetadata(m.build());
        session.setPlaybackState(new PlaybackState.Builder().setActions(actions)
            .setState(playing?PlaybackState.STATE_PLAYING:buffering?PlaybackState.STATE_BUFFERING:PlaybackState.STATE_PAUSED,
                duration>0?position:PlaybackState.PLAYBACK_POSITION_UNKNOWN,speed,SystemClock.elapsedRealtime()).build());
        session.setActive(true);
        Notification n=notification(st);
        if(!foreground)promote(n);
        else getSystemService(NotificationManager.class).notify(ID,n);
        if(!playing&&!buffering)main.postDelayed(idle,600000);
    }
    private void finish(){
        main.removeCallbacks(idle);main.removeCallbacks(watchdog);
        if(session!=null)session.setActive(false);
        if(foreground){stopForeground(STOP_FOREGROUND_REMOVE);foreground=false;}
        getSystemService(NotificationManager.class).cancel(ID);
        main.removeCallbacks(shutdown);main.postDelayed(shutdown,1000);
    }
    @Override public IBinder onBind(Intent intent){return null;}
    @Override public void onTaskRemoved(Intent rootIntent){
        ZadMediaSessionPlugin.dispatch("pause",0,ignored->{});
        clear(this);
    }
    @Override public void onDestroy(){
        main.removeCallbacks(idle);main.removeCallbacks(shutdown);main.removeCallbacks(watchdog);
        if(session!=null){session.release();session=null;}
        if(instance==this){instance=null;latest=null;starting=false;}
        super.onDestroy();
    }
}
