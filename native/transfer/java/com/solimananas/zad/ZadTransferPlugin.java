package com.solimananas.zad;

import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.FileInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;

/**
 * Brings the reader's saved data over from the first public version (1.0.x). That version showed
 * the site inside the browser, so its counters and bookmarks live in the browser's storage, which
 * this app cannot read. The app opens pages/transfer.html in that same browser; the page hands the
 * data back through a zadtransfer: link, which is accepted only with the one-time code sent along.
 */
@CapacitorPlugin(name = "ZadTransfer")
public class ZadTransferPlugin extends Plugin {
    // Written by the old version's launcher library (android-browser-helper); survives the update.
    private static final String LEGACY_PREFS = "TrustedWebActivityLauncherPrefs";
    private static final String LEGACY_BROWSER = "KEY_PROVIDER_PACKAGE";

    private static final String PREFS = "zad_transfer";
    private static final String CODE = "code";
    private static final String DONE = "done";
    private static final String UPDATED = "updated_from_browser_version";
    private static final String SCHEME = "zadtransfer";
    private static final int MAX_CHARS = 200_000;

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static File inbox(Context context) {
        return new File(context.getNoBackupFilesDir(), "zad-transfer.txt");
    }

    /**
     * The old library leaves no browser name when the default browser only supports plain Custom
     * Tabs. Those phones are recognised on the first start: the app was updated, yet it has never
     * had a WebView of its own. Call before the WebView is created.
     */
    static void noteFirstStart(Context context) {
        if (prefs(context).contains(UPDATED)) return;
        boolean updated = false;
        try {
            PackageInfo info = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
            updated = info.lastUpdateTime > info.firstInstallTime && !new File(context.getDataDir(), "app_webview").exists();
        } catch (PackageManager.NameNotFoundException impossible) {
            // our own package is always installed
        }
        prefs(context).edit().putBoolean(UPDATED, updated).commit();
    }

    /** Handles a zadtransfer: link. Returns true when valid data arrived and the home page should load. */
    static boolean receive(Context context, Intent intent) {
        if (intent == null || intent.getData() == null || !SCHEME.equals(intent.getData().getScheme())) return false;
        String code = intent.getStringExtra("n");
        String data = intent.getStringExtra("d");
        intent.setData(null);
        intent.removeExtra("n");
        intent.removeExtra("d");
        String expected = prefs(context).getString(CODE, null);
        if (expected == null || !expected.equals(code) || data == null || data.isEmpty() || data.length() > MAX_CHARS) return false;
        try (FileOutputStream out = new FileOutputStream(inbox(context))) {
            out.write(data.getBytes(StandardCharsets.UTF_8));
        } catch (IOException error) {
            return false;
        }
        prefs(context).edit().remove(CODE).commit();
        return true;
    }

    @PluginMethod public void status(PluginCall call) {
        Context context = getContext();
        JSObject result = new JSObject();
        result.put("legacy", legacyBrowser(context) != null || prefs(context).getBoolean(UPDATED, false));
        result.put("done", prefs(context).getBoolean(DONE, false));
        File file = inbox(context);
        if (file.exists()) {
            try (FileInputStream in = new FileInputStream(file);
                 ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[4096];
                int count;
                while ((count = in.read(buffer)) != -1) {
                    bytes.write(buffer, 0, count);
                    if (bytes.size() > MAX_CHARS) throw new IOException("Transfer too large");
                }
                result.put("data", new String(bytes.toByteArray(), StandardCharsets.UTF_8));
            } catch (IOException error) {
                call.reject("Could not read the transferred data", error);
                return;
            }
        }
        call.resolve(result);
    }

    @PluginMethod public void start(PluginCall call) {
        byte[] random = new byte[16];
        new SecureRandom().nextBytes(random);
        StringBuilder code = new StringBuilder();
        for (byte b : random) code.append(String.format("%02x", b));
        prefs(getContext()).edit().putString(CODE, code.toString()).commit();

        // Read the browser storage from the original TWA origin, not the bundled WebView URL.
        Uri page = Uri.parse("https://solimananas.github.io/Tasbee7/pages/transfer.html").buildUpon()
            .encodedFragment("n=" + code + "&lang=" + Uri.encode(call.getString("lang", "ar"))).build();
        Intent view = new Intent(Intent.ACTION_VIEW, page);
        // A null session is what makes a browser show the page as a Custom Tab over the app.
        Bundle extras = new Bundle();
        extras.putBinder("android.support.customtabs.extra.SESSION", null);
        view.putExtras(extras);
        view.setPackage(legacyBrowser(getContext())); // null: the default browser, as the old version did
        getActivity().runOnUiThread(() -> {
            try {
                getActivity().startActivity(view);
                call.resolve();
            } catch (ActivityNotFoundException missing) {
                // The data lives only in that browser, so another one would find nothing.
                call.reject("The browser used by the old version is not available", "NO_BROWSER");
            }
        });
    }

    /** The page has saved the data: forget the copy and stop offering the transfer. */
    @PluginMethod public void finish(PluginCall call) {
        prefs(getContext()).edit().putBoolean(DONE, true).commit();
        inbox(getContext()).delete();
        call.resolve();
    }

    /** The received copy could not be read; drop it so that the reader can try again. */
    @PluginMethod public void discard(PluginCall call) {
        inbox(getContext()).delete();
        call.resolve();
    }

    private static String legacyBrowser(Context context) {
        return context.getSharedPreferences(LEGACY_PREFS, Context.MODE_PRIVATE).getString(LEGACY_BROWSER, null);
    }
}
