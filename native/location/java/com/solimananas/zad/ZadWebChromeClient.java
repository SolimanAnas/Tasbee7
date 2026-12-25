package com.solimananas.zad;

import android.Manifest;
import android.content.pm.PackageManager;
import android.webkit.GeolocationPermissions;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebChromeClient;

/**
 * Asks for approximate location only. Capacitor's own client asks for precise location too, and on
 * Android 11 and older refuses the page when precise location is missing.
 */
public class ZadWebChromeClient extends BridgeWebChromeClient {
    private final Bridge bridge;
    private final ActivityResultLauncher<String> launcher;
    private String origin;
    private GeolocationPermissions.Callback pending;

    public ZadWebChromeClient(Bridge bridge) {
        super(bridge);
        this.bridge = bridge;
        launcher = bridge.registerForActivityResult(new ActivityResultContracts.RequestPermission(), this::answer);
    }

    private void answer(boolean granted) {
        GeolocationPermissions.Callback callback = pending;
        pending = null;
        if (callback != null) callback.invoke(origin, granted, false);
    }

    @Override
    public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
        if (ContextCompat.checkSelfPermission(bridge.getContext(), Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
            callback.invoke(origin, true, false);
            return;
        }
        answer(false);
        this.origin = origin;
        pending = callback;
        launcher.launch(Manifest.permission.ACCESS_COARSE_LOCATION);
    }

    @Override
    public void onGeolocationPermissionsHidePrompt() {
        pending = null;
        super.onGeolocationPermissionsHidePrompt();
    }
}