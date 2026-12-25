// Approximate location only: remove the precise-location permission from the existing wrapper and
// add the bridge that keeps location working without it.
const fs=require('node:fs'),path=require('node:path');
const wrapperJava=require('./android-wrapper.cjs');
const source=path.resolve(__dirname,'../native/location');
const files=['ZadLocationPlugin.java','ZadWebChromeClient.java'].map(n=>'java/com/solimananas/zad/'+n);
const permission=name=>new RegExp('[ \\t]*<uses-permission\\b[^>]*android:name\\s*=\\s*["\']android\\.permission\\.'+name+'["\'][^>]*/>[ \\t]*\\r?\\n?','g');
function sync(wrapper,check=false){
  const root=path.resolve(wrapper,'android/app/src/main');
  const {activityFile,activity,pkg}=wrapperJava.locate(root);
  const manifestFile=path.join(root,'AndroidManifest.xml'), original=fs.readFileSync(manifestFile,'utf8');
  if(original.split('</manifest>').length!==2)throw new Error('Unexpected wrapper manifest; no native edits made');
  let manifest=original.replace(permission('ACCESS_FINE_LOCATION'),'');
  if(manifest.includes('ACCESS_FINE_LOCATION'))throw new Error('Unexpected precise-location entry; no native edits made');
  if(!permission('ACCESS_COARSE_LOCATION').test(manifest))
    manifest=manifest.replace('</manifest>','    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />\n</manifest>');
  let updated=activity;
  const anchor='super.onCreate(savedInstanceState);';
  if(updated.split(anchor).length!==2)throw new Error('Unexpected MainActivity onCreate; no native edits made');
  if(!/registerPlugin\s*\(\s*ZadLocationPlugin\.class\s*\)/.test(updated))
    updated=updated.replace(anchor,'registerPlugin(ZadLocationPlugin.class);\n        '+anchor);
  if(!updated.includes('new ZadWebChromeClient(bridge)')){
    if(/setWebChromeClient\s*\(/.test(updated))throw new Error('MainActivity already sets another WebChromeClient; no native edits made');
    updated=updated.replace(anchor,anchor+'\n        bridge.getWebView().setWebChromeClient(new ZadWebChromeClient(bridge));');
  }
  const changes=[];
  for(const file of files){
    const target=wrapperJava.target(root,file,pkg), bytes=wrapperJava.adapt(fs.readFileSync(path.join(source,file)),file,pkg);
    if(fs.existsSync(target)){
      const lf=data=>data.toString('utf8').replace(/\r\n/g,'\n');
      if(lf(fs.readFileSync(target))===lf(bytes))continue;
      throw new Error('Unexpected native location source; no native edits made: '+file);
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
  if(!wrapper||wrapper.startsWith('-')||(flag&&flag!=='--check'))throw new Error('Usage: node scripts/sync-location.cjs WRAPPER_ROOT [--check]');
  const count=sync(wrapper,flag==='--check');
  console.log(count,flag?'native location files pending':'native location files updated');
  if(flag&&count)process.exitCode=1;
}
module.exports={sync};
