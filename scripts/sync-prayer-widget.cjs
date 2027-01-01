// Extend the existing provider so both layouts share its schedule and transition alarm.
const fs = require('node:fs');
const path = require('node:path');
const android = require('./android-wrapper.cjs');
const source = path.resolve(__dirname, '../native/prayer');

function insertOnce(text, anchor, addition) {
  if (text.includes(anchor + addition)) return text;
  if (text.split(anchor).length !== 2 || text.includes(addition.trim())) {
    throw new Error('Unexpected prayer widget source near ' + anchor);
  }
  return text.replace(anchor, anchor + addition);
}

function sync(wrapper, check = false) {
  const root = path.resolve(wrapper, 'android/app/src/main');
  const { activityFile, pkg } = android.locate(root);
  const provider = path.join(path.dirname(activityFile), 'ZadPrayerWidget.java');
  const manifest = path.join(root, 'AndroidManifest.xml');
  const changes = new Map();
  const original = fs.readFileSync(provider, 'utf8');
  let java = original.replaceAll('\r\n', '\n');
  if (!java.includes('class ZadPrayerWidget extends AppWidgetProvider') ||
      !java.includes('static final class Display')) throw new Error('Unsupported prayer widget provider');
  java = insertOnce(java, 'public void onDisabled(Context context) {', `
        Class<?> other = getClass() == ZadPrayerWidget.class ? ZadVerticalPrayerWidget.class : ZadPrayerWidget.class;
        if (AppWidgetManager.getInstance(context).getAppWidgetIds(new ComponentName(context, other)).length > 0) return;`);
  const guard = 'if (ids.length == 0) return;';
  const combined = `int[] verticalIds = manager.getAppWidgetIds(new ComponentName(context, ZadVerticalPrayerWidget.class));
        if (ids.length == 0 && verticalIds.length == 0) return;`;
  if (!java.includes(combined)) {
    if (java.split(guard).length !== 2 || java.includes('verticalIds')) throw new Error('Unknown prayer widget refresh logic');
    java = java.replace(guard, combined);
  }
  java = insertOnce(java, 'Display display = new Display(schedule, now);', `
        if (verticalIds.length > 0) manager.updateAppWidget(verticalIds, ZadVerticalPrayerWidget.vertical(context, display));`);
  if (java !== original.replaceAll('\r\n', '\n')) changes.set(provider, java);

  const xml = fs.readFileSync(manifest, 'utf8');
  const receiver = `<receiver android:name="${pkg}.ZadVerticalPrayerWidget" android:exported="false"
            android:label="@string/zvp_title">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/zad_vertical_prayer" />
        </receiver>`;
  if (!xml.includes(receiver)) {
    if (xml.includes('ZadVerticalPrayerWidget') || xml.split('</application>').length !== 2) {
      throw new Error('Unexpected vertical prayer widget registration');
    }
    changes.set(manifest, xml.replace('</application>', '    ' + receiver + '\n    </application>'));
  }
  for (const file of fs.readdirSync(source, { recursive: true })) {
    const src = path.join(source, file);
    if (!fs.statSync(src).isFile()) continue;
    const relative = file.split(path.sep).join('/');
    const dest = android.target(root, relative, pkg);
    const bytes = android.adapt(fs.readFileSync(src), relative, pkg);
    if (!fs.existsSync(dest)) changes.set(dest, bytes);
    else if (fs.readFileSync(dest, 'utf8').replaceAll('\r\n', '\n') !== bytes.toString().replaceAll('\r\n', '\n')) {
      throw new Error('Refusing to overwrite modified ' + dest);
    }
  }
  if (!check) for (const [file, content] of changes) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
  return changes.size;
}
module.exports = { sync };
