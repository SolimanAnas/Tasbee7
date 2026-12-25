const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {install}=require('../../js/native-location.js');
const {sync}=require('../../scripts/sync-location.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function makeWin(current,available=true){
  const calls=[];
  const geo={getCurrentPosition:(ok,no,o)=>calls.push(['get',o]),watchPosition:(ok,no,o)=>{calls.push(['watch',o]);return 7;},clearWatch:id=>calls.push(['clear',id])};
  return {calls,geo,navigator:{geolocation:geo},Capacitor:{isPluginAvailable:()=>available,Plugins:{ZadLocation:{current}}}};
}
const place={latitude:24.47,longitude:39.61,accuracy:2000};
(async()=>{
  assert.equal(install({navigator:{geolocation:{}}}),false,'web and PWA untouched');
  const old=makeWin(async()=>place,false), before=old.geo.getCurrentPosition;
  assert.equal(install(old),false);assert.equal(old.geo.getCurrentPosition,before,'app without the plugin untouched');

  let w=makeWin(async()=>place);assert.equal(install(w),true);assert.equal(install(w),false,'installed once');
  w.geo.getCurrentPosition(()=>{},()=>{},{enableHighAccuracy:false});
  assert.deepEqual(w.calls,[['get',{enableHighAccuracy:false}]],'ordinary requests stay with the browser');
  let got=null;w.geo.getCurrentPosition(p=>got=p,()=>{},{enableHighAccuracy:true,timeout:500});
  await wait(5);assert.equal(got.coords.latitude,24.47);assert.equal(got.coords.accuracy,2000);assert.equal(w.calls.length,1);

  // Not allowed yet: waits for the answer to the browser's question instead of reporting a refusal.
  let allowed=false,errors=[];got=null;
  w=makeWin(async()=>{if(!allowed)throw new Error('DENIED');return place;});install(w);
  w.geo.getCurrentPosition(p=>got=p,e=>errors.push(e.code),{enableHighAccuracy:true,timeout:4000});
  await wait(20);allowed=true;await wait(1100);
  assert.ok(got);assert.deepEqual(errors,[]);
  // Never allowed, or no answer at all: one time-out.
  got=null;w=makeWin(()=>new Promise(()=>{}));install(w);
  w.geo.getCurrentPosition(p=>got=p,e=>errors.push(e.code),{enableHighAccuracy:true,timeout:30});
  await wait(60);assert.equal(got,null);assert.deepEqual(errors,[3]);

  // A watch also gets one GPS position, unless it was stopped first.
  let seen=0;w=makeWin(()=>wait(10).then(()=>place));install(w);
  assert.equal(w.geo.watchPosition(()=>seen++,()=>{},{enableHighAccuracy:true}),7);await wait(30);assert.equal(seen,1);
  w.geo.watchPosition(()=>seen++,()=>{},{enableHighAccuracy:true});w.geo.clearWatch(7);await wait(30);assert.equal(seen,1);

  for(const pkg of ['com.solimananas.zad','io.github.solimananas.twa']){
    const root=fs.mkdtempSync(path.join(os.tmpdir(),'zad-location-sync-'));
    try{
      const main=path.join(root,'android/app/src/main'),java=path.join(main,'java',pkg.replace(/\./g,'/'));
      fs.mkdirSync(java,{recursive:true});
      const mf=path.join(main,'AndroidManifest.xml'),af=path.join(java,'MainActivity.java');
      const manifest='<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n    <application />\n    <uses-permission android:name="android.permission.CAMERA" />\n    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />\n    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />\n</manifest>\n';
      const activity='package '+pkg+'; class MainActivity extends BridgeActivity { void onCreate(Bundle savedInstanceState){registerPlugin(ExistingPlugin.class);super.onCreate(savedInstanceState);}}';
      fs.writeFileSync(mf,manifest);fs.writeFileSync(af,activity);
      assert.equal(sync(root,true),4);assert.equal(fs.readFileSync(mf,'utf8'),manifest);assert.equal(fs.readFileSync(af,'utf8'),activity);
      assert.equal(sync(root),4);assert.equal(sync(root,true),0);
      const m=fs.readFileSync(mf,'utf8'),a=fs.readFileSync(af,'utf8');
      assert.equal(m,manifest.replace(/.*FINE_LOCATION.*\n/,''),'only the precise-location line is removed');
      assert.ok(a.indexOf('registerPlugin(ZadLocationPlugin.class)')<a.indexOf('super.onCreate'));
      assert.ok(a.indexOf('new ZadWebChromeClient(bridge)')>a.indexOf('super.onCreate'));
      assert.ok(a.includes('registerPlugin(ExistingPlugin.class)'));
      const f=path.join(java,'ZadLocationPlugin.java');
      assert.ok(fs.readFileSync(f,'utf8').startsWith('package '+pkg+';'));
      fs.appendFileSync(f,'\n// owner change');assert.throws(()=>sync(root),/Unexpected native location source/);
      fs.unlinkSync(f);fs.writeFileSync(af,activity.replace('super.onCreate(savedInstanceState);','super.onCreate(savedInstanceState);view.setWebChromeClient(mine);'));
      assert.throws(()=>sync(root),/another WebChromeClient/);assert.ok(!fs.existsSync(f));
    }finally{fs.rmSync(root,{recursive:true,force:true});}
  }
  console.log('Approximate location: GPS bridge, permission wait, web isolation and guarded sync passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
