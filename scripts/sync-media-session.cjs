// Add only the native media-session bridge to the existing wrapper.
const fs=require('node:fs'),path=require('node:path');
const wrapperJava=require('./android-wrapper.cjs');
const source=path.resolve(__dirname,'../native/media');
const plugin='ZadMediaSessionPlugin', service='ZadMediaSessionService';
const files=[plugin+'.java',service+'.java'].map(n=>'java/com/solimananas/zad/'+n);
function sync(wrapper,check=false){
  const root=path.resolve(wrapper,'android/app/src/main');
  const {activityFile,activity,pkg}=wrapperJava.locate(root);
  const manifestFile=path.join(root,'AndroidManifest.xml'), original=fs.readFileSync(manifestFile,'utf8');
  if(original.split('</application>').length!==2||original.split('</manifest>').length!==2)
    throw new Error('Unexpected wrapper manifest; no native edits made');
  let manifest=original;
  for(const permission of ['FOREGROUND_SERVICE','FOREGROUND_SERVICE_MEDIA_PLAYBACK']){
    if(!new RegExp('<uses-permission\\b[^>]*android:name=["\']android.permission.'+permission+'["\']').test(manifest))
      manifest=manifest.replace('</manifest>','    <uses-permission android:name="android.permission.'+permission+'" />\n</manifest>');
  }
  if(!manifest.includes(service))
    manifest=manifest.replace('</application>','    <service android:name="'+pkg+'.'+service+'" android:exported="false" android:foregroundServiceType="mediaPlayback" />\n    </application>');
  else {
    const tag=(manifest.match(/<service\b[^>]*>/g)||[]).find(x=>x.includes(service));
    if(!tag||!tag.includes('android:exported="false"')||!tag.includes('android:foregroundServiceType="mediaPlayback"'))
      throw new Error('Unexpected existing media service; no native edits made');
  }
  let updated=activity;
  if(!new RegExp('registerPlugin\\s*\\(\\s*'+plugin+'\\.class\\s*\\)').test(updated)){
    const anchor='super.onCreate(savedInstanceState);';
    if(updated.split(anchor).length!==2)throw new Error('Unexpected MainActivity onCreate; no native edits made');
    updated=updated.replace(anchor,'registerPlugin('+plugin+'.class);\n        '+anchor);
  }
  const changes=[];
  for(const file of files){
    const target=wrapperJava.target(root,file,pkg), bytes=wrapperJava.adapt(fs.readFileSync(path.join(source,file)),file,pkg);
    if(fs.existsSync(target)){
      const old=fs.readFileSync(target);
      if(old.equals(bytes)||old.toString('utf8').replace(/\r\n/g,'\n')===bytes.toString('utf8'))continue;
      throw new Error('Unexpected native media source; no native edits made: '+file);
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
  if(!wrapper||wrapper.startsWith('-')||(flag&&flag!=='--check'))throw new Error('Usage: node scripts/sync-media-session.cjs WRAPPER_ROOT [--check]');
  const count=sync(wrapper,flag==='--check');
  console.log(count,flag?'native media files pending':'native media files updated');
  if(flag&&count)process.exitCode=1;
}
module.exports={sync};
