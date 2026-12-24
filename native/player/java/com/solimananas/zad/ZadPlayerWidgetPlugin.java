package com.solimananas.zad;

import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;
import java.lang.ref.WeakReference;

@CapacitorPlugin(name="ZadPlayerWidget")
public class ZadPlayerWidgetPlugin extends Plugin {
    private static WeakReference<WebView> web = new WeakReference<>(null);
    private static final Handler main = new Handler(Looper.getMainLooper());
    interface Result { void done(boolean handled); }
    @Override public void load() {
        web = new WeakReference<>(getBridge().getWebView());
        ZadPlayerWidget.disconnected(getContext());
    }
    @Override protected void handleOnDestroy() {
        if (web.get() == getBridge().getWebView()) {
            web.clear(); ZadPlayerWidget.disconnected(getContext());
        }
        super.handleOnDestroy();
    }
    @PluginMethod public void update(PluginCall call) {
        JSONObject state=call.getObject("state");
        String kind=state==null?"":state.optString("kind");
        if (!ZadPlayerWidget.valid(kind)||state.toString().length()>4096) {
            call.reject("Invalid player widget state");return;
        }
        main.post(()->{ZadPlayerWidget.save(getContext(),kind,state);ZadPlayerWidget.prepareArtwork(getContext(),kind,state.optString("art"),getBridge().getServerUrl());call.resolve();});
    }
    static boolean command(String action) { return "toggle".equals(action)||"previous".equals(action)||"next".equals(action); }
    static boolean connected() { return web.get()!=null; }
    static void dispatch(String kind,String action,Result result) {
        if(!ZadPlayerWidget.valid(kind)||!command(action)){result.done(false);return;}
        main.post(()->{
            WebView view=web.get();
            if(view==null){result.done(false);return;}
            // Only fixed command strings are interpolated. No remote URLs or
            // user-provided JavaScript are evaluated.
            final boolean[] completed={false};
            Result once=handled->{if(!completed[0]){completed[0]=true;result.done(handled);}};
            // Do not replay a command if the WebView has merely been slow.
            main.postDelayed(()->once.done(true),1500);
            try {
                view.evaluateJavascript("Boolean(window.ZadNativePlayerDispatch && window.ZadNativePlayerDispatch("+JSONObject.quote(kind)+","+JSONObject.quote(action)+"))",
                    value->once.done("true".equals(value)));
            } catch (RuntimeException ignored) {once.done(false);}
        });
    }
    static boolean openFromIntent(MainActivity activity,Bridge bridge,Intent intent) {
        if(bridge==null||intent==null)return false;
        String kind=intent.getStringExtra(ZadPlayerWidget.KIND), action=intent.getStringExtra(ZadPlayerWidget.ACTION);
        if(!ZadPlayerWidget.valid(kind)||!("open".equals(action)||command(action))||!ZadPlayerWidget.authorized(activity,intent))return false;
        intent.removeExtra(ZadPlayerWidget.KIND);intent.removeExtra(ZadPlayerWidget.ACTION);
        // A wrapper that loads the live site has its pages under server.url
        // (…/Tasbee7/); getLocalUrl() keeps only the host.
        String base=bridge.getServerUrl()!=null?bridge.getServerUrl():bridge.getLocalUrl();
        String url=base.replaceAll("/+$","")+"/pages/"+kind+".html";
        // Warm activity clicks (including the title) should not destroy a
        // running WebView; the existing continuous player can navigate.
        WebView view=bridge.getWebView();
        if(command(action)) {
            dispatch(kind,action,handled->{if(!handled)view.loadUrl(url+"?widgetAction="+action);});
        } else {
            view.evaluateJavascript("(function(){var p='/pages/"+kind+".html';"
                +"if(location.pathname.endsWith(p)||(p==='/pages/audio.html'&&location.pathname.endsWith('/pages/audio-new.html'))){if(window.ZadShell && ZadShell.isOpen())ZadShell.closeFrame();return true;}"
                +"if(window.ZadShell && ZadShell.shouldFrame()){ZadShell.navigate("+JSONObject.quote(url)+");return true;}return false;})()",
                value->{if(!"true".equals(value))view.loadUrl(url);});
        }
        return true;
    }
}
