// Add the storage bridge to the existing wrapper, never change package/signing.
const fs=require('node:fs'),path=require('node:path');
const java=require('./android-wrapper.cjs');
const file='java/com/solimananas/zad/ZadMushafStoragePlugin.java';
function sync(wrapper,check=false){
  const root=path.resolve(wrapper,'android/app/src/main');
  const {activityFile,activity,pkg}=java.locate(root);
  const anchor='super.onCreate(savedInstanceState);';
  if(activity.split(anchor).length!==2)throw new Error('Unexpected MainActivity onCreate; no native edits made');
  const updated=/registerPlugin\s*\(\s*ZadMushafStoragePlugin\.class\s*\)/.test(activity)?activity:activity.replace(anchor,'registerPlugin(ZadMushafStoragePlugin.class);\n        '+anchor);
  const target=java.target(root,file,pkg),bytes=java.adapt(fs.readFileSync(path.resolve(__dirname,'../native/mushaf',file)),file,pkg);
  const changes=[];
  if(fs.existsSync(target)){
    const lf=b=>b.toString('utf8').replace(/\r\n/g,'\n');
    if(lf(fs.readFileSync(target))!==lf(bytes))throw new Error('Unexpected native Mushaf storage source; no native edits made');
  }else changes.push({target,bytes});
  if(updated!==activity)changes.push({target:activityFile,bytes:Buffer.from(updated)});
  if(!check)for(const c of changes){fs.mkdirSync(path.dirname(c.target),{recursive:true});fs.writeFileSync(c.target,c.bytes);}
  return changes.length;
}
module.exports={sync};
