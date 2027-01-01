// Register the private Adhan store without adding shared storage permissions.
const fs = require("node:fs");
const path = require("node:path");
const java = require("./android-wrapper.cjs");

function sync(wrapper, check = false) {
  const root = path.resolve(wrapper, "android/app/src/main");
  const { activityFile, activity, pkg } = java.locate(root);
  const manifestFile = path.join(root, "AndroidManifest.xml");
  const manifest = fs.readFileSync(manifestFile, "utf8");
  const anchor = "super.onCreate(savedInstanceState);";
  if (
    activity.split(anchor).length !== 2 ||
    manifest.split("</application>").length !== 2
  ) {
    throw new Error("Unexpected Adhan wrapper structure");
  }
  const changes = new Map();
  const provider = `<provider android:name="${pkg}.ZadAdhanProvider"
            android:authorities="\${applicationId}.adhanfiles"
            android:exported="false" android:grantUriPermissions="true" />`;
  if (!manifest.includes(provider)) {
    if (/ZadAdhanProvider|\.adhanfiles/.test(manifest))
      throw new Error("Unexpected Adhan provider");
    changes.set(
      manifestFile,
      manifest.replace(
        "</application>",
        "    " + provider + "\n    </application>",
      ),
    );
  }
  if (!/registerPlugin\s*\(\s*ZadAdhanFilesPlugin\.class\s*\)/.test(activity)) {
    changes.set(
      activityFile,
      activity.replace(
        anchor,
        "registerPlugin(ZadAdhanFilesPlugin.class);\n        " + anchor,
      ),
    );
  }
  for (const name of ["ZadAdhanProvider", "ZadAdhanFilesPlugin"]) {
    const file = "java/com/solimananas/zad/" + name + ".java";
    const target = java.target(root, file, pkg);
    const bytes = java.adapt(
      fs.readFileSync(path.resolve(__dirname, "../native/imports", file)),
      file,
      pkg,
    );
    if (!fs.existsSync(target)) changes.set(target, bytes);
    else if (
      fs.readFileSync(target, "utf8").replaceAll("\r\n", "\n") !==
      bytes.toString().replaceAll("\r\n", "\n")
    ) {
      throw new Error("Unexpected local changes in " + name);
    }
  }
  if (!check)
    for (const [file, bytes] of changes) fs.writeFileSync(file, bytes);
  return changes.size;
}
module.exports = { sync };
