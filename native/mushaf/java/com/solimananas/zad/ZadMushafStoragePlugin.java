package com.solimananas.zad;

import android.net.Uri;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/** Durable, narrowly scoped storage for full recitations. No shared-storage permission,
 * arbitrary file path, network access, or backup of re-downloadable audio. */
@CapacitorPlugin(name="ZadMushafStorage")
public class ZadMushafStoragePlugin extends Plugin {
    private static final long MAX_BYTES = 1024L * 1024 * 1024;
    private static final int MAX_CHUNK = 256 * 1024;
    private final Map<String, Transfer> active = new HashMap<>();
    private File root;
    private static final class Transfer {
        final String url, key; final File part; final long expected; long bytes, touched=android.os.SystemClock.elapsedRealtime();
        Transfer(String u, String k, File p, long n) { url=u; key=k; part=p; expected=n; }
    }
    @Override public void load() {
        root = new File(getContext().getNoBackupFilesDir(), "mushafs");
        File[] files = root.listFiles();
        if (files != null) for (File file : files) if (file.getName().endsWith(".part")) file.delete();
    }
    private void ensureRoot() throws IOException {
        if (!root.isDirectory() && !root.mkdirs()) throw new IOException("Storage unavailable");
    }
    private static String key(String url) throws Exception {
        if (url == null || url.length() > 2048) throw new IllegalArgumentException("Invalid recording URL");
        Uri uri = Uri.parse(url);
        if (!"https".equals(uri.getScheme()) || uri.getHost() == null || uri.getUserInfo() != null)
            throw new IllegalArgumentException("Invalid recording URL");
        byte[] hash = MessageDigest.getInstance("SHA-256").digest(url.getBytes(StandardCharsets.UTF_8));
        StringBuilder out = new StringBuilder();
        for (byte b : hash) out.append(String.format(java.util.Locale.ROOT, "%02x", b & 255));
        return out.toString();
    }
    private File audio(String key) { return new File(root, key + ".mp3"); }
    private File meta(String key) { return new File(root, key + ".url"); }
    private JSObject entry(String url, String key) {
        File f = audio(key); JSObject result = new JSObject();
        result.put("url", url); result.put("uri", Uri.fromFile(f).toString()); result.put("bytes", f.length());
        return result;
    }
    private static String readUrl(File file) throws IOException {
        if (!file.isFile() || file.length() <= 0 || file.length() > 8192) throw new IOException("Invalid catalog entry");
        try (java.io.FileInputStream in = new java.io.FileInputStream(file)) {
            byte[] bytes = new byte[(int)file.length()]; int at = 0;
            while (at < bytes.length) { int n = in.read(bytes, at, bytes.length-at); if (n < 0) throw new IOException("Truncated catalog entry"); at += n; }
            return new String(bytes, StandardCharsets.UTF_8);
        }
    }
    private void expireTransfers() {
        long now=android.os.SystemClock.elapsedRealtime();
        java.util.Iterator<Map.Entry<String,Transfer>> it=active.entrySet().iterator();
        while(it.hasNext()) {
            Map.Entry<String,Transfer> e=it.next();
            if(now-e.getValue().touched>120000L) { e.getValue().part.delete(); new File(root,e.getKey()+"-url.part").delete(); it.remove(); }
        }
    }
    @PluginMethod public synchronized void list(PluginCall call) {
        try {
            ensureRoot(); expireTransfers(); JSArray entries = new JSArray(); File[] files = root.listFiles();
            if (files == null) throw new IOException("Storage unavailable");
            for (File f : files) if (f.getName().matches("[a-f0-9]{64}\\.url")) {
                try { String url=readUrl(f); String k=key(url); if (f.equals(meta(k)) && audio(k).isFile() && audio(k).length()>0) entries.put(entry(url,k)); }
                catch (Exception ignored) { /* malformed metadata is not a saved track */ }
            }
            JSObject result = new JSObject(); result.put("entries",entries); result.put("free",root.getUsableSpace()); call.resolve(result);
        } catch (Exception e) { call.reject("Storage unavailable",e); }
    }
    @PluginMethod public synchronized void sample(PluginCall call) {
        try {
            String k=key(call.getString("url")); File file=audio(k);
            long total=file.length(); if(total<2)throw new IOException("Recording missing or too short");
            long start=Math.max(1,total/2),end=Math.min(total-1,start+15);
            byte[] bytes=new byte[(int)(end-start+1)];
            try(java.io.RandomAccessFile input=new java.io.RandomAccessFile(file,"r")){input.seek(start);input.readFully(bytes);}
            JSObject result=new JSObject();result.put("start",start);result.put("end",end);result.put("total",total);result.put("data",Base64.encodeToString(bytes,Base64.NO_WRAP));call.resolve(result);
        }catch(Exception e){call.reject("Cannot verify recording bytes",e);}
    }
    @PluginMethod public synchronized void begin(PluginCall call) {
        try {
            ensureRoot(); expireTransfers(); String url=call.getString("url"), k=key(url); long expected=call.getData().optLong("bytes",0L);
            if (expected < 0 || expected > MAX_BYTES || active.size() >= 4) throw new IOException("Invalid transfer size");
            if (expected > root.getUsableSpace()) { call.reject("Insufficient space", "NO_SPACE"); return; }
            for (Transfer t : active.values()) if (t.key.equals(k)) throw new IOException("Recording transfer already active");
            String token=UUID.randomUUID().toString(); File part=new File(root, token+".part");
            if (!part.createNewFile()) throw new IOException("Cannot stage recording");
            active.put(token,new Transfer(url,k,part,expected)); JSObject result=new JSObject(); result.put("token",token); call.resolve(result);
        } catch (Exception e) { call.reject("Cannot begin recording",e); }
    }
    @PluginMethod public synchronized void append(PluginCall call) {
        try {
            Transfer t=active.get(call.getString("token")); String b64=call.getString("data");
            if (t==null || b64==null || b64.length()>((MAX_CHUNK+2)/3)*4) throw new IOException("Invalid chunk");
            byte[] bytes=Base64.decode(b64,Base64.NO_WRAP);
            if (bytes.length==0 || bytes.length>MAX_CHUNK || t.bytes+bytes.length>MAX_BYTES || (t.expected>0 && t.bytes+bytes.length>t.expected)) throw new IOException("Invalid chunk size");
            if (bytes.length>root.getUsableSpace()) { call.reject("Insufficient space", "NO_SPACE"); return; }
            try (FileOutputStream out=new FileOutputStream(t.part,true)) { out.write(bytes); }
            t.bytes+=bytes.length; t.touched=android.os.SystemClock.elapsedRealtime(); call.resolve();
        } catch (Exception e) { call.reject("Cannot write recording",e); }
    }
    @PluginMethod public synchronized void finish(PluginCall call) {
        String token=call.getString("token"); Transfer t=active.get(token);
        try {
            if (t==null || t.bytes<=0 || t.part.length()!=t.bytes || (t.expected>0 && t.bytes!=t.expected) || call.getData().optLong("bytes",-1L)!=t.bytes) throw new IOException("Incomplete recording");
            File stage=new File(root,token+"-url.part");
            try (FileOutputStream out=new FileOutputStream(stage)) { out.write(t.url.getBytes(StandardCharsets.UTF_8)); out.getFD().sync(); }
            // Publish the audio only after the identity is durable. A lone metadata file is ignored.
            if (!stage.renameTo(meta(t.key))) throw new IOException("Cannot publish recording identity");
            try (FileOutputStream out=new FileOutputStream(t.part,true)) { out.getFD().sync(); }
            if (!t.part.renameTo(audio(t.key))) throw new IOException("Cannot publish recording");
            active.remove(token); call.resolve(entry(t.url,t.key));
        } catch (Exception e) { call.reject("Cannot finish recording",e); }
    }
    @PluginMethod public synchronized void abort(PluginCall call) {
        String token=call.getString("token"); Transfer t=active.remove(token);
        if(t!=null){t.part.delete();new File(root,token+"-url.part").delete();} call.resolve();
    }
    @PluginMethod public synchronized void remove(PluginCall call) {
        try { String k=key(call.getString("url")); for(Transfer t:active.values())if(t.key.equals(k))throw new IOException("Recording transfer active");
            File f=audio(k); if(f.exists()&&!f.delete())throw new IOException("Cannot remove recording");
            meta(k).delete(); call.resolve();
        } catch (Exception e) { call.reject("Cannot remove recording",e); }
    }
    @Override protected synchronized void handleOnDestroy() {
        for(Transfer t:active.values())t.part.delete(); active.clear(); super.handleOnDestroy();
    }
}
