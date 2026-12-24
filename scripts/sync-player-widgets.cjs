// Install into the existing Zad Capacitor Android project; never create a
// project, change signing/package identity, or replace existing widget files.
const fs = require('node:fs');
const path = require('node:path');
const source = path.resolve(__dirname, '../native/player');
const wrapperJava = require('./android-wrapper.cjs');
const crypto = require('node:crypto');
// Earlier released files that may be replaced (LF, reference package for text;
// exact bytes for binary resources).
const previous = {
  'res/drawable-nodpi/zad_player_audio_preview.webp': ['ab7f9106d97adfc694944d1159fc18999bad70c07aa98a2afe830fe54a5a4fa5'],
  'res/layout/zad_player_widget_compact.xml': ['8f3f6dfa4f105d1158208d4961ec1a47400de85f9e28c5d2e06cfc4b2dddeb95'],
  'res/layout/zad_player_widget_expanded.xml': ['c09921c76eabdb39b88f11565d51d2df811d9334ea80d1602b55681b045c5193'],
  'java/com/solimananas/zad/ZadPlayerWidgetPlugin.java': ['ebe6d49d65e0a74fbc38657851d29e5468d1ae6c66fca0969762d556816fb48b','7fe46468927327eb24de636a16180f450c8889db84c494f2dab47227944dc370'],
  'java/com/solimananas/zad/ZadPlayerWidget.java': ['f9046156dad78e13b0608d17df3ca72686445133be1cc1a2975d5c12c10e2bd3','7bed9f0bd807eab5dc43381432e49368c00cedd4d2366c90a76c2dd7f737c20d','899ca906e34da3c07e41d41034be6b524ccd6958dc48c3a45518fb019017a43f','e5b09d925e0a48e27704296ef6a11d7c62633cef4327145577443d700a18d622'],
  'res/xml/zad_audio_player_widget.xml': ['abd96ee89c1e0e52a8117b081befbbca6d054ee3bdff381e4ded68252e0698dd','e5b0de8ccb0acf4e29f82b7dd56a37bf99f487f180abe980004c2a202836548f','91c4dcab17fa3d9a5895b49a431a085769b2443546011cbec04e1f41a5878214'],
  'res/xml/zad_radio_player_widget.xml': ['abd96ee89c1e0e52a8117b081befbbca6d054ee3bdff381e4ded68252e0698dd','e5b0de8ccb0acf4e29f82b7dd56a37bf99f487f180abe980004c2a202836548f','91c4dcab17fa3d9a5895b49a431a085769b2443546011cbec04e1f41a5878214'],
  'res/layout/zad_player_widget.xml': ['288ce67ead0d45dfee59c4c08197bc2d9a48415577f9006543ec2fa847319e98','c0db48d9aa5668118e31404a57723aef58f8410b3bb423d3238ca23e0c6676c7','9f60baaab13cdbb3d8555b59918666d38446dfe93ec21df3014a7447bc57029e'],
};
const plugin = 'ZadPlayerWidgetPlugin';
const registrations = [
  ['receiver','ZadPlayerWidget$Audio','@string/zad_audio_widget_name','zad_audio_player_widget'],
  ['receiver','ZadPlayerWidget$Radio','@string/zad_radio_widget_name','zad_radio_player_widget'],
  ['activity','ZadPlayerWidget$Appearance','@string/zad_player_appearance',null],
];
function files(dir, prefix='') {
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()
    ? files(path.join(dir,e.name),prefix+e.name+'/') : [prefix+e.name]);
}
function addOnce(input, marker, anchor, addition) {
  if (input.includes(marker)) return input;
  if (input.split(anchor).length !== 2) throw new Error('Unexpected wrapper activity; no files changed: '+anchor);
  return input.replace(anchor,anchor+addition);
}
function sync(wrapper, check=false) {
  const root=path.resolve(wrapper,'android/app/src/main');
  const manifestFile=path.join(root,'AndroidManifest.xml');
  const {activityFile,activity,pkg}=wrapperJava.locate(root);
  const original=fs.readFileSync(manifestFile,'utf8');
  if(!/<\/application>/.test(original))
    throw new Error('Expected existing Zad Android wrapper; no files changed');
  let manifest=original;
  for(const [tag,name,label,resource] of registrations){
    if(manifest.includes(name))continue;
    const full=pkg+'.'+name;
    const entry=tag==='receiver'
      ? `    <receiver android:name="${full}" android:exported="false" android:label="${label}">
      <intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter>
      <meta-data android:name="android.appwidget.provider" android:resource="@xml/${resource}" />
    </receiver>\n`
      : `    <activity android:name="${full}" android:exported="true" android:label="${label}" />\n`;
    manifest=manifest.replace('</application>',entry+'    </application>');
  }
  let updated=activity;
  if(updated.split('super.onCreate(savedInstanceState);').length!==2)throw new Error('Unexpected wrapper onCreate; no files changed');
  if(!updated.includes('registerPlugin('+plugin+'.class);')){
    updated=updated.replace('super.onCreate(savedInstanceState);','registerPlugin('+plugin+'.class);\n        super.onCreate(savedInstanceState);');
  }
  updated=addOnce(updated,'ZadPlayerWidgetPlugin.openFromIntent(this, bridge, getIntent())','super.onCreate(savedInstanceState);','\n        ZadPlayerWidgetPlugin.openFromIntent(this, bridge, getIntent());');
  updated=addOnce(updated,'ZadPlayerWidgetPlugin.openFromIntent(this, bridge, intent)','setIntent(intent);','\n        if (ZadPlayerWidgetPlugin.openFromIntent(this, bridge, intent)) return;');
  const changes=[];
  for(const file of files(source)){
    const target=wrapperJava.target(root,file,pkg), bytes=wrapperJava.adapt(fs.readFileSync(path.join(source,file)),file,pkg);
    if(fs.existsSync(target)){
      const current=fs.readFileSync(target);
      if(current.equals(bytes))continue;
      const text=/\.(java|xml)$/.test(file);
      const lf=data=>data.toString('utf8').replace(/\r\n/g,'\n');
      if(text && lf(current)===lf(bytes))continue;
      // Refuse to replace an unexpected native file; only known earlier
      // releases are updated, never user edits.
      const canonical=text?lf(current).replaceAll(pkg,wrapperJava.reference):current;
      if(!(previous[file]||[]).includes(crypto.createHash('sha256').update(canonical).digest('hex')))
        throw new Error('Unexpected native file revision; no files changed: '+file);
    }
    changes.push({target,bytes});
  }
  if(manifest!==original)changes.push({target:manifestFile,bytes:Buffer.from(manifest)});
  if(updated!==activity)changes.push({target:activityFile,bytes:Buffer.from(updated)});
  if(!check)for(const {target,bytes} of changes){fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);}
  return changes.length;
}
if(require.main===module){
  const [,,wrapper,flag]=process.argv;
  if(!wrapper||wrapper.startsWith('-')||(flag&&flag!=='--check'))throw new Error('Usage: node scripts/sync-player-widgets.cjs WRAPPER_ROOT [--check]');
  const count=sync(wrapper,flag==='--check');
  console.log(count,flag?'native player files pending':'native player files updated');
  if(flag&&count)process.exitCode=1;
}
module.exports={sync};
