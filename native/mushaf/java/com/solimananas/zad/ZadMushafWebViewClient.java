package com.solimananas.zad;

import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** Capacitor 8.3.1's local-file handler labels ranges but does not seek or
 * bound its stream. Intercept only our completed private recordings; all
 * other requests and bridge callbacks retain Capacitor's behavior. */
public final class ZadMushafWebViewClient extends BridgeWebViewClient {
    private static final String PREFIX="/_capacitor_file_";
    private final Bridge bridge;
    public ZadMushafWebViewClient(Bridge bridge){super(bridge);this.bridge=bridge;}
    private static boolean sameOrigin(Uri a,Uri b) {
        if(a.getScheme()==null||a.getHost()==null||b.getScheme()==null||b.getHost()==null)return false;
        return a.getScheme().equalsIgnoreCase(b.getScheme())&&a.getHost().equalsIgnoreCase(b.getHost())&&port(a)==port(b);
    }
    private static int port(Uri uri){return uri.getPort()!=-1?uri.getPort():"https".equalsIgnoreCase(uri.getScheme())?443:80;}
    private static Map<String,String> headers(){Map<String,String> h=new HashMap<>();h.put("Accept-Ranges","bytes");h.put("Cache-Control","no-store");return h;}
    private static WebResourceResponse empty(int status,String reason,Map<String,String> h){h.put("Content-Length","0");return new WebResourceResponse("audio/mpeg",null,status,reason,h,new ByteArrayInputStream(new byte[0]));}
    @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
        Uri url=request.getUrl();String path=url.getPath();
        File root=new File(view.getContext().getNoBackupFilesDir(),"mushafs");
        String base=PREFIX+root.getAbsolutePath()+"/";
        if(path==null||!path.startsWith(base)||!sameOrigin(url,Uri.parse(bridge.getLocalUrl())))return super.shouldInterceptRequest(view,request);
        String name=path.substring(base.length());Map<String,String> h=headers();
        // Never delegate malformed private paths to the broad file handler.
        if(!name.matches("[a-f0-9]{64}\\.mp3"))return empty(404,"Not Found",h);
        if(!"GET".equals(request.getMethod())&&!"HEAD".equals(request.getMethod()))return empty(405,"Method Not Allowed",h);
        File file=new File(root,name);
        try {
            if(!file.isFile()||file.length()<=0||!file.getCanonicalFile().getParentFile().equals(root.getCanonicalFile()))return empty(404,"Not Found",h);
            String range=null;for(Map.Entry<String,String> e:request.getRequestHeaders().entrySet())if("Range".equalsIgnoreCase(e.getKey()))range=e.getValue();
            ZadMushafRanges part;
            try {part=ZadMushafRanges.parse(range,file.length());}
            catch(IllegalArgumentException ex){h.put("Content-Range","bytes */"+file.length());return empty(416,"Range Not Satisfiable",h);}
            h.put("Content-Length",Long.toString(part.length()));
            if(part.partial)h.put("Content-Range",part.contentRange());
            return new WebResourceResponse("audio/mpeg",null,part.partial?206:200,part.partial?"Partial Content":"OK",h,"HEAD".equals(request.getMethod())?new ByteArrayInputStream(new byte[0]):part.open(file));
        }catch(IOException ex){return empty(404,"Not Found",headers());}
    }
}
