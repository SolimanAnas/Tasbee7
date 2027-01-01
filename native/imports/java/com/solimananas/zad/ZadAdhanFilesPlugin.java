package com.solimananas.zad;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

@CapacitorPlugin(name="ZadAdhanFiles")
public final class ZadAdhanFilesPlugin extends Plugin {
    private static final int LIMIT = 48000 * 680 + 44; // 10 minutes plus the longer Dua
    private File file(String key) { return ZadAdhanProvider.sound(getContext(), key); }
    private File part(String key) { return new File(file(key).getPath() + ".part"); }
    private Uri uri(String key) {
        return new Uri.Builder().scheme("content").authority(getContext().getPackageName() + ".adhanfiles")
            .appendPath(key).build();
    }
    private void result(PluginCall call, boolean available) {
        JSObject obj = new JSObject();
        obj.put("available", available);
        call.resolve(obj);
    }
    @Override public void load() {
        File[] files = new File(getContext().getNoBackupFilesDir(), "adhan").listFiles();
        if (files != null) for (File f : files) if (f.getName().endsWith(".part")) f.delete();
    }
    @PluginMethod public void supported(PluginCall call) {
        result(call, Build.VERSION.SDK_INT >= 26);
    }
    @PluginMethod public void begin(PluginCall call) {
        try {
            File temp = part(call.getString("key"));
            File dir = temp.getParentFile();
            if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException();
            try (FileOutputStream out = new FileOutputStream(temp)) { out.write(new byte[44]); }
            call.resolve();
        } catch (Exception e) { call.reject("Adhan storage unavailable", e); }
    }
    @PluginMethod public void append(PluginCall call) {
        try {
            File temp = part(call.getString("key"));
            String data = call.getString("data");
            if (data == null || data.length() > 128000 || !temp.isFile()) throw new IOException();
            byte[] bytes = Base64.decode(data, Base64.NO_WRAP);
            if (bytes.length % 2 != 0 || temp.length() + bytes.length > LIMIT) throw new IOException();
            try (FileOutputStream out = new FileOutputStream(temp, true)) { out.write(bytes); }
            call.resolve();
        } catch (Exception e) { call.reject("Adhan write failed", e); }
    }
    @PluginMethod public void finish(PluginCall call) {
        try {
            String key = call.getString("key");
            File temp = part(key);
            int size = (int)temp.length() - 44;
            if (size <= 0) throw new IOException();
            ByteBuffer wav = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN);
            wav.putInt(0x46464952).putInt(size + 36).putInt(0x45564157).putInt(0x20746d66)
                .putInt(16).putShort((short)1).putShort((short)1).putInt(24000).putInt(48000)
                .putShort((short)2).putShort((short)16).putInt(0x61746164).putInt(size);
            try (RandomAccessFile out = new RandomAccessFile(temp, "rw")) { out.write(wav.array()); }
            if (!temp.renameTo(file(key))) throw new IOException();
            call.resolve();
        } catch (Exception e) { call.reject("Adhan save failed", e); }
    }
    @PluginMethod public void abort(PluginCall call) {
        try { part(call.getString("key")).delete(); call.resolve(); }
        catch (Exception e) { call.reject("Invalid recording", e); }
    }
    @PluginMethod public void channel(PluginCall call) {
        try {
            String key = call.getString("key");
            if (Build.VERSION.SDK_INT < 26 || !file(key).isFile()) { result(call, false); return; }
            Context context = getContext();
            Uri sound = uri(key);
            context.grantUriPermission("com.android.systemui", sound, Intent.FLAG_GRANT_READ_URI_PERMISSION);
            NotificationChannel channel = new NotificationChannel(key, call.getString("name"), NotificationManager.IMPORTANCE_HIGH);
            channel.enableVibration(true);
            channel.setSound(sound, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            context.getSystemService(NotificationManager.class).createNotificationChannel(channel);
            result(call, true);
        } catch (Exception e) { call.reject("Adhan channel unavailable", e); }
    }
    @PluginMethod public void remove(PluginCall call) {
        try {
            for (String suffix : new String[]{"off", "mishary", "shaarawi"}) {
                String key = "zad_" + call.getString("id") + "_" + suffix;
                File sound = file(key);
                if (Build.VERSION.SDK_INT >= 26)
                    getContext().getSystemService(NotificationManager.class).deleteNotificationChannel(key);
                getContext().revokeUriPermission(uri(key), Intent.FLAG_GRANT_READ_URI_PERMISSION);
                part(key).delete();
                if (sound.exists() && !sound.delete()) throw new IOException();
            }
            call.resolve();
        } catch (Exception e) { call.reject("Cannot delete Adhan", e); }
    }
}
