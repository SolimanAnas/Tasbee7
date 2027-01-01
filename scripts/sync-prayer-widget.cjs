// Extend the existing provider so both layouts share its schedule and transition alarm.
const fs = require("node:fs");
const path = require("node:path");
const android = require("./android-wrapper.cjs");
const source = path.resolve(__dirname, "../native/prayer");

function insertOnce(text, anchor, addition) {
  if (text.includes(anchor + addition)) return text;
  if (text.split(anchor).length !== 2 || text.includes(addition.trim())) {
    throw new Error("Unexpected prayer widget source near " + anchor);
  }
  return text.replace(anchor, anchor + addition);
}

function sync(wrapper, check = false) {
  const root = path.resolve(wrapper, "android/app/src/main");
  const { activityFile, activity, pkg } = android.locate(root);
  const provider = path.join(
    path.dirname(activityFile),
    "ZadPrayerWidget.java",
  );
  const manifest = path.join(root, "AndroidManifest.xml");
  const changes = new Map();
  const original = fs.readFileSync(provider, "utf8");
  let java = original.replaceAll("\r\n", "\n");
  if (
    !java.includes("class ZadPrayerWidget extends AppWidgetProvider") ||
    !java.includes("static final class Display")
  )
    throw new Error("Unsupported prayer widget provider");
  java = insertOnce(
    java,
    "public void onDisabled(Context context) {",
    `
        Class<?> other = getClass() == ZadPrayerWidget.class ? ZadVerticalPrayerWidget.class : ZadPrayerWidget.class;
        if (AppWidgetManager.getInstance(context).getAppWidgetIds(new ComponentName(context, other)).length > 0) return;`,
  );
  const guard = "if (ids.length == 0) return;";
  const combined = `int[] verticalIds = manager.getAppWidgetIds(new ComponentName(context, ZadVerticalPrayerWidget.class));
        if (ids.length == 0 && verticalIds.length == 0) return;`;
  if (!java.includes(combined)) {
    if (java.split(guard).length !== 2 || java.includes("verticalIds"))
      throw new Error("Unknown prayer widget refresh logic");
    java = java.replace(guard, combined);
  }
  java = insertOnce(
    java,
    "long transition = 0;",
    "\n        long nextEpoch = 0;",
  );
  java = insertOnce(java, "nextTime = time;", "\n            nextEpoch = at;");
  // Choose the nearest actual upcoming instant over neighboring dates, not
  // simply the first row on today's calendar. The snapshot includes yesterday
  // separately to keep its existing 14-day compatibility contract.
  const oldNext = `for (int k = 0; k < times.length; k++) {
                    long event = epochs.optLong(k, 0);
                    if (event > now) {
                        setNext(snapshot, k, times[k], event, now);
                        return;
                    }
                }
                JSONObject tomorrow = days.optJSONObject(i + 1);
                if (tomorrow != null) {
                    JSONArray futureTimes = tomorrow.optJSONArray("times");
                    JSONArray futureEpochs = tomorrow.optJSONArray("epochs");
                    if (futureTimes != null && futureEpochs != null && futureEpochs.optLong(0, 0) > now) {
                        times[0] = futureTimes.optString(0, times[0]);
                        setNext(snapshot, 0, times[0], futureEpochs.optLong(0), now);
                    }
                }`;
  const adjustedNext = `JSONObject previous = i == 0 ? snapshot.optJSONObject("previous") : days.optJSONObject(i - 1);
                JSONObject[] nearby = {previous, day, days.optJSONObject(i + 1)};
                long best = Long.MAX_VALUE;
                int next = -1;
                String nextValue = "";
                for (JSONObject candidate : nearby) {
                    if (candidate == null) continue;
                    JSONArray candidateEpochs = candidate.optJSONArray("epochs");
                    JSONArray candidateTimes = candidate.optJSONArray("times");
                    if (candidateEpochs == null || candidateTimes == null) continue;
                    for (int k = 0; k < times.length; k++) {
                        if (k == 1) continue; // sunrise is not a prayer
                        long event = candidateEpochs.optLong(k, 0);
                        if (event > now && event < best) {
                            best = event;
                            next = k;
                            nextValue = candidateTimes.optString(k, times[k]);
                        }
                    }
                }
                if (next >= 0) {
                    times[next] = nextValue;
                    setNext(snapshot, next, nextValue, best, now);
                }`;
  if (!java.includes(adjustedNext)) {
    const earlier = oldNext.replace(
      "long event = epochs.optLong(k, 0);",
      "long event = epochs.optLong(k, 0);\n                    if (k == 1) continue; // sunrise",
    );
    const old = java.includes(earlier) ? earlier : oldNext;
    if (java.split(old).length !== 2)
      throw new Error("Unknown upcoming prayer logic");
    java = java.replace(old, adjustedNext);
  }
  const registration = insertOnce(
    activity,
    "registerPlugin(ZadPrayerWidgetPlugin.class);",
    "\n        registerPlugin(ZadPrayerDisplayPlugin.class);",
  );
  if (registration !== activity) changes.set(activityFile, registration);

  // Keep the location on home widgets private on a keyguard host.
  const batch =
    "if (verticalIds.length > 0) manager.updateAppWidget(verticalIds, ZadVerticalPrayerWidget.vertical(context, display));";
  const single =
    "for (int id : ids) manager.updateAppWidget(id, render(context, manager.getAppWidgetOptions(id), display));";
  const render = `for (int id : verticalIds) {
            Bundle options = manager.getAppWidgetOptions(id);
            manager.updateAppWidget(id, ZadVerticalPrayerWidget.vertical(context, forHost(options, display, schedule, now)));
        }
        for (int id : ids) {
            Bundle options = manager.getAppWidgetOptions(id);
            manager.updateAppWidget(id, render(context, options, forHost(options, display, schedule, now)));
        }`;
  if (!java.includes(render)) {
    const previous = java.includes(batch)
      ? batch + "\n        " + single
      : single;
    const anchor = "Display display = new Display(schedule, now);\n        ";
    if (java.split(anchor + previous).length !== 2)
      throw new Error("Unknown widget rendering");
    java = java.replace(anchor + previous, anchor + render);
  }
  java = insertOnce(
    java,
    "public class ZadPrayerWidget extends AppWidgetProvider {",
    `
    private static Display forHost(Bundle options, Display display, JSONObject schedule, long now) {
        if ((options.getInt(AppWidgetManager.OPTION_APPWIDGET_HOST_CATEGORY) &
                android.appwidget.AppWidgetProviderInfo.WIDGET_CATEGORY_KEYGUARD) == 0) return display;
        Display locked = new Display(schedule, now);
        locked.city = "";
        return locked;
    }`,
  );
  if (java !== original.replaceAll("\r\n", "\n")) changes.set(provider, java);

  const xml = fs.readFileSync(manifest, "utf8");
  const receiver = `<receiver android:name="${pkg}.ZadVerticalPrayerWidget" android:exported="false"
            android:label="@string/zvp_title">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/zad_vertical_prayer" />
        </receiver>`;
  if (!xml.includes(receiver)) {
    if (
      xml.includes("ZadVerticalPrayerWidget") ||
      xml.split("</application>").length !== 2
    ) {
      throw new Error("Unexpected vertical prayer widget registration");
    }
    changes.set(
      manifest,
      xml.replace("</application>", "    " + receiver + "\n    </application>"),
    );
  }
  let updated = changes.get(manifest) || xml;
  const display = `<receiver android:name="${pkg}.ZadPrayerDisplay" android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
                <action android:name="android.intent.action.DATE_CHANGED" />
            </intent-filter>
        </receiver>`;
  if (!updated.includes(display)) {
    if (updated.includes("ZadPrayerDisplay"))
      throw new Error("Unknown prayer display receiver");
    updated = updated.replace(
      "</application>",
      "    " + display + "\n    </application>",
    );
  }
  if (!updated.includes("android.permission.RECEIVE_BOOT_COMPLETED")) {
    updated = updated.replace(
      "<application",
      '<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />\n    <application',
    );
  }
  if (updated !== xml) changes.set(manifest, updated);

  const home = 'android:widgetCategory="home_screen"';
  const both = 'android:widgetCategory="home_screen|keyguard"';
  const horizontal = path.join(root, "res/xml/zad_prayer_widget.xml");
  const meta = fs.readFileSync(horizontal, "utf8");
  if (!meta.includes(both)) {
    if (!meta.includes(home))
      throw new Error("Unknown horizontal widget category");
    changes.set(horizontal, meta.replace(home, both));
  }
  for (const file of fs.readdirSync(source, { recursive: true })) {
    const src = path.join(source, file);
    if (!fs.statSync(src).isFile()) continue;
    const relative = file.split(path.sep).join("/");
    const dest = android.target(root, relative, pkg);
    const bytes = android.adapt(fs.readFileSync(src), relative, pkg);
    if (!fs.existsSync(dest)) changes.set(dest, bytes);
    else if (
      fs.readFileSync(dest, "utf8").replaceAll("\r\n", "\n") !==
      bytes.toString().replaceAll("\r\n", "\n")
    ) {
      if (
        relative === "res/xml/zad_vertical_prayer.xml" &&
        fs
          .readFileSync(dest, "utf8")
          .replaceAll("\r\n", "\n")
          .replace(home, both) === bytes.toString()
      ) {
        changes.set(dest, bytes);
        continue;
      }
      throw new Error("Refusing to overwrite modified " + dest);
    }
  }
  if (!check)
    for (const [file, content] of changes) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, content);
    }
  return changes.size;
}
module.exports = { sync };
