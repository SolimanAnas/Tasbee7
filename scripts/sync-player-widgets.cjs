// Install into the existing Zad Capacitor Android project; never create a
// project, change signing/package identity, or replace existing widget files.
const fs = require('node:fs');
const path = require('node:path');
const source = path.resolve(__dirname, '../native/player');
const packagePath = 'java/com/solimananas/zad/MainActivity.java';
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
  const activityFile=path.join(root,packagePath);
  const original=fs.readFileSync(manifestFile,'utf8');
  const activity=fs.readFileSync(activityFile,'utf8');
  if(!/package\s+com\.solimananas\.zad\s*;/.test(activity) ||
    !/<\/application>/.test(original) || !/extends\s+BridgeActivity/.test(activity))
    throw new Error('Expected existing Zad Android wrapper; no files changed');
  let manifest=original;
  for(const [tag,name,label,resource] of registrations){
    if(manifest.includes(name))continue;
    const full='com.solimananas.zad.'+name;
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
    const target=path.join(root,file), bytes=fs.readFileSync(path.join(source,file));
    if(fs.existsSync(target)){
      if(fs.readFileSync(target).equals(bytes))continue;
      // Refuse to replace an unexpected native file. Future releases can
      // explicitly accept prior hashes instead of overwriting user edits.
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
