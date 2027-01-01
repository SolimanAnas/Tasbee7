package com.solimananas.zad;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;

@CapacitorPlugin(name = "ZadPrayerDisplay")
public final class ZadPrayerDisplayPlugin extends Plugin {
    @PluginMethod public void update(PluginCall call) {
        JSONObject options = call.getObject("options");
        if (options == null || options.toString().length() > 24000) {
            call.reject("Invalid lock screen settings");
            return;
        }
        ZadPrayerDisplay.configure(getContext(), options);
        call.resolve();
    }
}
