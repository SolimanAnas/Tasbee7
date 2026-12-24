package com.solimananas.zad;

import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;
import java.lang.ref.WeakReference;

/** One Android media session for the existing JavaScript players. */
@CapacitorPlugin(name="ZadMediaSession")
public class ZadMediaSessionPlugin extends Plugin {
    private static WeakReference<WebView> web = new WeakReference<>(null);
    private static final Handler main = new Handler(Looper.getMainLooper());

    @Override public void load() {
        web = new WeakReference<>(getBridge().getWebView());
        ZadMediaSessionService.clear(getContext());
    }
    @Override protected void handleOnDestroy() {
        if(web.get()==getBridge().getWebView()){
            web.clear();
            ZadMediaSessionService.clear(getContext());
        }
        super.handleOnDestroy();
    }

    @PluginMethod public void update(PluginCall call) {
        JSONObject input=call.getObject("state");
        if(input==null||input.toString().length()>4096){call.reject("Invalid media state");return;}
        main.post(()->{
            if(web.get()!=getBridge().getWebView()){call.resolve();return;}
            try{
                String art=input.optString("art");
                if(input.optBoolean("active")&&art.matches("images/reciters/[a-zA-Z0-9_-]+\\.webp"))
                    ZadPlayerWidget.prepareArtwork(getContext(),"audio",art,getBridge().getServerUrl());
                ZadMediaSessionService.update(getContext(),input);
                call.resolve();
            }catch(RuntimeException e){call.reject("Unable to update Android media controls",e);}
        });
    }
    interface Result {void done(boolean handled);}
    static boolean connected(){return web.get()!=null;}
    static void checkActive(Result result){
        WebView view=web.get();
        if(view==null){result.done(false);return;}
        try{view.evaluateJavascript("Boolean(window.ZadNativeMediaIsActive && window.ZadNativeMediaIsActive())",value->result.done("true".equals(value)));}
        catch(RuntimeException e){result.done(false);}
    }
    static boolean validAction(String action){
        return "play".equals(action)||"pause".equals(action)||"stop".equals(action)
            ||"previoustrack".equals(action)||"nexttrack".equals(action)||"seekto".equals(action);
    }
    static void dispatch(String action,double position,Result result){
        if(!validAction(action)){result.done(false);return;}
        main.post(()->{
            WebView view=web.get();
            if(view==null){result.done(false);return;}
            double safe=Double.isFinite(position)?Math.max(0,Math.min(86400,position)):0;
            try{
                view.evaluateJavascript("Boolean(window.ZadNativeMediaDispatch && window.ZadNativeMediaDispatch("
                    +JSONObject.quote(action)+","+Double.toString(safe)+"))",
                    value->result.done("true".equals(value)));
            }catch(RuntimeException e){result.done(false);}
        });
    }
}
