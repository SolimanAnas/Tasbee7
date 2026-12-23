// Locate the existing Java namespace; the Gradle applicationId and signing
// can differ from it and must never be changed for a Play update.
const fs = require('node:fs'), path = require('node:path');
const reference = 'com.solimananas.zad';
function files(dir) {
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);
}
function locate(root) {
  const found = files(path.join(root,'java')).filter(f=>path.basename(f)==='MainActivity.java');
  if(found.length!==1) throw new Error('Expected one existing MainActivity.java; no native edits made');
  const activityFile=found[0], activity=fs.readFileSync(activityFile,'utf8');
  const pkg=activity.match(/\bpackage\s+([\w.]+)\s*;/)?.[1];
  if(!pkg||!/^\w+(?:\.\w+)*$/.test(pkg)||!/extends\s+BridgeActivity\b/.test(activity))throw new Error('Expected existing Capacitor MainActivity; no native edits made');
  return {activityFile,activity,pkg};
}
function target(root,file,pkg) {
  return path.join(root,file.replace(/^java\/com\/solimananas\/zad\//,'java/'+pkg.replace(/\./g,'/')+'/'));
}
function adapt(bytes,file,pkg) {
  if(pkg===reference) return bytes;
  if(file.endsWith('.java')) return Buffer.from(bytes.toString('utf8').replace('package '+reference+';', 'package '+pkg+';'));
  if(file.endsWith('.xml')) return Buffer.from(bytes.toString('utf8').replaceAll(reference,pkg));
  return bytes;
}
module.exports={locate,target,adapt,reference};
