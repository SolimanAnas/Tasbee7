const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {install,artPath}=require('../../js/native-media-session.js');
const {sync}=require('../../scripts/sync-media-session.cjs');
const sent=[];
class Events{
  constructor(){this.events={};}
  addEventListener(name,f){(this.events[name] ||= []).push(f);}
  fire(name,target=this){for(const f of this.events[name]||[])f({target});}
}
function makeWin(top=null,platform='android',available=true){
  class Media extends Events{
    constructor(){super();Object.assign(this,{paused:true,ended:false,error:null,readyState:4,duration:120,currentTime:8,playbackRate:1,seekable:{length:1}});}
    play(){this.paused=false;this.fire('play');return Promise.resolve();}
    pause(){this.paused=true;this.fire('pause');}
    start(){this.play();this.fire('playing');}
  }
  const win=new Events();
  win.document=new Events();win.document.title='Zad';
  win.location=new URL('https://example.test/Tasbee7/pages/audio.html');
  win.navigator={};win.HTMLMediaElement=Media;win.setTimeout=setTimeout;win.clearTimeout=clearTimeout;
  win.Capacitor={getPlatform:()=>platform,isPluginAvailable:()=>available,Plugins:{ZadMediaSession:{update:async ({state})=>sent.push(state)}}};
  win.top=top||win;return win;
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
  let w=makeWin(null,'web');install(w);assert.equal(w.navigator.mediaSession,undefined,'PWA untouched');
  w=makeWin(null,'android',false);install(w);assert.equal(w.navigator.mediaSession,undefined,'older wrapper untouched');
  w=makeWin();w.navigator.mediaSession={real:true};install(w);assert.equal(w.navigator.mediaSession.real,true);
  assert.equal(artPath('../images/reciters/test.webp','https://example.test/Tasbee7/pages/audio.html'),'images/reciters/test.webp');
  assert.equal(artPath('https://other.test/images/reciters/test.webp','https://example.test/Tasbee7/pages/audio.html'),'');
  w=makeWin();install(w);
  const audio=new w.HTMLMediaElement(), ms=w.navigator.mediaSession;
  w.ZadNativeMedia.attach(audio);
  let toggles=0,next=0;
  ms.metadata=new w.MediaMetadata({title:'الفاتحة',artist:'القارئ',artwork:[{src:'../images/reciters/test.webp'}]});
  const toggle=()=>{toggles++;audio.paused?audio.start():audio.pause();};
  ms.setActionHandler('play',toggle);ms.setActionHandler('pause',toggle);ms.setActionHandler('nexttrack',()=>next++);
  await flush();assert.equal(sent.length,0,'metadata alone must not create phantom controls');
  const effect=new w.HTMLMediaElement();effect.start();await flush();assert.equal(sent.length,0,'unregistered page-turn effects cannot own controls');
  audio.play();await flush();assert.equal(sent.length,0,'no session until real playing event');
  audio.fire('playing');await flush();
  assert.equal(sent.at(-1).playing,true);assert.equal(sent.at(-1).title,'الفاتحة');assert.equal(sent.at(-1).art,'images/reciters/test.webp');
  assert.equal(w.ZadNativeMediaDispatch('pause',0),true);await flush();assert.equal(sent.at(-1).playing,false);assert.equal(toggles,1);
  w.ZadNativeMediaDispatch('pause',0);assert.equal(toggles,1,'duplicate pause cannot resume');
  w.ZadNativeMediaDispatch('play',0);await flush();assert.equal(sent.at(-1).playing,true);assert.equal(toggles,2);
  w.ZadNativeMediaDispatch('play',0);assert.equal(toggles,2,'duplicate play cannot pause');
  w.ZadNativeMediaDispatch('nexttrack',0);assert.equal(next,1);
  w.ZadNativeMediaDispatch('seekto',90);assert.equal(audio.currentTime,90);
  assert.equal(w.ZadNativeMediaDispatch('arbitrary',0),false);
  const frame=makeWin(w);frame.location=new URL('https://example.test/Tasbee7/pages/radio.html');install(frame);
  const radio=new frame.HTMLMediaElement();radio.duration=Infinity;frame.ZadNativeMedia.attach(radio);
  frame.navigator.mediaSession.metadata=new frame.MediaMetadata({title:'مكة'});
  audio.pause();radio.start();await flush();assert.equal(sent.at(-1).title,'مكة');assert.equal(sent.at(-1).duration,0);assert.equal(sent.at(-1).seek,false);
  w.fire('pagehide');await flush();assert.equal(sent.at(-1).title,'مكة','stale host cannot clear active child');
  frame.fire('pagehide');await flush();assert.equal(sent.at(-1).active,false);
  assert.equal(w.ZadNativeMediaDispatch('play',0),false,'stale page cannot run a command');
  frame.fire('pageshow');await flush();assert.equal(sent.at(-1).title,'مكة');
  frame.ZadNativeMediaDispatch?.('pause',0);
  w.ZadNativeMediaDispatch('stop',0);await flush();assert.equal(sent.at(-1).active,false);
  // Sync against existing wrappers, including production application namespace.
  for(const pkg of ['com.solimananas.zad','io.github.solimananas.twa']){
    const root=fs.mkdtempSync(path.join(os.tmpdir(),'zad-media-sync-'));
    try{
      const main=path.join(root,'android/app/src/main'),java=path.join(main,'java',pkg.replace(/\./g,'/'));
      fs.mkdirSync(java,{recursive:true});
      const mf=path.join(main,'AndroidManifest.xml'), af=path.join(java,'MainActivity.java');
      const manifest='<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application><receiver android:name=".ExistingWidget" /></application></manifest>';
      const activity='package '+pkg+'; class MainActivity extends BridgeActivity { void onCreate(Bundle savedInstanceState){registerPlugin(ExistingPlugin.class);super.onCreate(savedInstanceState);}}';
      fs.writeFileSync(mf,manifest);fs.writeFileSync(af,activity);
      assert.equal(sync(root,true),4);assert.equal(fs.readFileSync(mf,'utf8'),manifest);
      assert.equal(sync(root),4);assert.equal(sync(root,true),0);assert.equal(sync(root),0);
      const next=fs.readFileSync(mf,'utf8'),code=fs.readFileSync(af,'utf8');
      assert.ok(next.includes('ExistingWidget'));assert.ok(next.includes(pkg+'.ZadMediaSessionService'));
      assert.ok(next.includes('android:foregroundServiceType="mediaPlayback"'));assert.ok(next.includes('android:exported="false"'));
      assert.ok(next.includes('android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK'));
      assert.ok(code.includes('registerPlugin(ExistingPlugin.class)'));assert.ok(code.includes('registerPlugin(ZadMediaSessionPlugin.class)'));
      const f=path.join(java,'ZadMediaSessionPlugin.java');
      assert.ok(fs.readFileSync(f,'utf8').startsWith('package '+pkg+';'));
      fs.appendFileSync(f,'\n// owner change');assert.throws(()=>sync(root,true),/Unexpected native media source/);
    }finally{fs.rmSync(root,{recursive:true,force:true});}
  }
  console.log('Native media lifecycle, commands, ownership, PWA isolation and guarded sync: passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
