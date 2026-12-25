package com.solimananas.zad;

import android.Manifest;
import android.content.Context;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationManager;
import android.os.CancellationSignal;
import android.os.SystemClock;
import androidx.core.content.ContextCompat;
import androidx.core.location.LocationCompat;
import androidx.core.location.LocationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * One approximate position from GPS. With approximate permission only, Android never turns GPS on
 * for a web page, so phones without Google's network location would get no position at all.
 * Android 11 and older allow GPS only with precise permission: the call is rejected there and the
 * page keeps the network position.
 *
 * Android gives such an app a new GPS position only every 10 minutes and leaves requests in between
 * unanswered, so a recent position is returned at once.
 */
@CapacitorPlugin(name = "ZadLocation")
public class ZadLocationPlugin extends Plugin {
    private static final long RECENT_MS = 15 * 60 * 1000;

    @PluginMethod
    public void current(PluginCall call) {
        Context context = getContext();
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            call.reject("Location is not allowed", "DENIED");
            return;
        }
        LocationManager manager = (LocationManager) context.getSystemService(Context.LOCATION_SERVICE);
        try {
            Location last = manager.getLastKnownLocation(LocationManager.GPS_PROVIDER);
            if (last != null && SystemClock.elapsedRealtime() - LocationCompat.getElapsedRealtimeMillis(last) < RECENT_MS) {
                resolve(call, last);
                return;
            }
            LocationManagerCompat.getCurrentLocation(manager, LocationManager.GPS_PROVIDER, (CancellationSignal) null,
                ContextCompat.getMainExecutor(context), (Location location) -> {
                    if (location == null) {
                        call.reject("No position", "UNAVAILABLE");
                        return;
                    }
                    resolve(call, location);
                });
        } catch (SecurityException | IllegalArgumentException e) {
            call.reject("GPS is not available", "UNAVAILABLE");
        }
    }

    private static void resolve(PluginCall call, Location location) {
        JSObject result = new JSObject();
        result.put("latitude", location.getLatitude());
        result.put("longitude", location.getLongitude());
        result.put("accuracy", location.getAccuracy());
        call.resolve(result);
    }
}
