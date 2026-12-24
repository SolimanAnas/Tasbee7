const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const {normalize,install}=require('../../js/native-player-widget.js');
const {sync}=require('../../scripts/sync-player-widgets.cjs');
const audio=normalize('audio',{title:'الفاتحة',art:'https://localhost/images/reciters/minshawi.webp',playing:true,progress:112});
assert.equal(audio.progress,100);
assert.equal(audio.art,'images/reciters/minshawi.webp');
assert.equal(normalize('audio',{elapsed:32.9,duration:43.4}).elapsed,32);
assert.equal(normalize('audio',{elapsed:32.9,duration:43.4}).duration,43);
assert.equal(normalize('radio',{elapsed:99,duration:100}).elapsed,0);
assert.equal(normalize('audio',{duration:Infinity,elapsed:-5}).duration,0);
assert.equal(normalize('radio',{art:'https://example.org/x.png',progress:35}).progress,0);
assert.equal(normalize('audio',{art:'https://localhost/images/reciters/../evil.webp'}).art,'images/album.png');
assert.equal(normalize('audio',{progress:NaN,playing:'true'}).playing,false);
function windowMock(android, search='') {
  const events={}, sent=[];
  const win={location:{origin:'https://localhost',pathname:'/pages/audio.html',search,hash:''},
    history:{replaceState(_,__,url){win.location.search=url.includes('?')?'?'+url.split('?')[1]:''}},
    document:{addEventListener(){}},addEventListener(k,f){events[k]=f},
    Capacitor:{getPlatform:()=>android?'android':'web',Plugins:{ZadPlayerWidget:{update:async v=>sent.push(v.state)}}}};
  win.top=win;return {win,events,sent};
}
(async()=>{
  let {win}=windowMock(false);install(win);assert.equal(win.ZadNativePlayer,undefined);
  const m=windowMock(true,'?widgetAction=next&foo=1');win=m.win;install(win);
  let a=0,r=0,paused=0;
  const radio=win.ZadNativePlayer.register('radio',{ready:()=>true,snapshot:()=>({title:'radio',playing:true}),pause:()=>paused++,command:()=>r++});
  const bridge=win.ZadNativePlayer.register('audio',{ready:()=>true,snapshot:()=>({title:'audio',playing:false}),pause:()=>{},command:()=>a++});
  bridge.ready();bridge.ready();
  assert.equal(a,1,'cold command exactly once');assert.equal(paused,1);
  assert.equal(win.location.search,'?foo=1');
  assert.equal(win.ZadNativePlayerDispatch('audio','invalid'),false);
  assert.equal(win.ZadNativePlayerDispatch('audio','previous'),true);assert.equal(a,2);assert.equal(paused,2);
  assert.equal(win.ZadNativePlayerDispatch('radio','toggle'),true);assert.equal(r,1);
  radio.publish();await new Promise(resolve=>setTimeout(resolve,0));
  assert.ok(m.sent.some(s=>s.kind==='audio'));assert.ok(m.sent.some(s=>s.kind==='radio'));
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'zad-player-sync-'));
  try{
    const native=path.join(root,'android/app/src/main'), java=path.join(native,'java/com/solimananas/zad');
    fs.mkdirSync(java,{recursive:true});
    const manifest=path.join(native,'AndroidManifest.xml'), activity=path.join(java,'MainActivity.java');
    const original='<manifest xmlns:android="http://schemas.android.com/apk/res/android"><application android:label="Zad"><receiver android:name=".ExistingWidget" /></application></manifest>';
    const code='package com.solimananas.zad;\nclass MainActivity extends BridgeActivity {void onCreate(Bundle savedInstanceState){registerPlugin(ZadPrayerWidgetPlugin.class);super.onCreate(savedInstanceState);}void onNewIntent(Intent intent){setIntent(intent);}}';
    fs.writeFileSync(manifest,original);fs.writeFileSync(activity,code);
    assert.ok(sync(root,true)>0);assert.equal(fs.readFileSync(manifest,'utf8'),original);
    assert.ok(sync(root)>0);assert.equal(sync(root,true),0);assert.equal(sync(root),0);
    const xml=fs.readFileSync(manifest,'utf8'), modified=fs.readFileSync(activity,'utf8');
    for(const name of ['ExistingWidget','ZadPlayerWidget$Audio','ZadPlayerWidget$Radio','ZadPlayerWidget$Appearance'])assert.ok(xml.includes(name));
    assert.ok(modified.includes('registerPlugin(ZadPrayerWidgetPlugin.class)'));
    assert.ok(modified.includes('registerPlugin(ZadPlayerWidgetPlugin.class);'));
    assert.equal(modified.match(/openFromIntent/g).length,2);
    // The plugin builds page addresses from server.url, and an installed
    // earlier revision is updated.
    const pluginFile=path.join(java,'ZadPlayerWidgetPlugin.java'), fixed=fs.readFileSync(pluginFile,'utf8');
    assert.ok(fixed.includes('bridge.getServerUrl()'));
    const prior=fixed.replace('ZadPlayerWidget.prepareArtwork(getContext(),kind,state.optString("art"),getBridge().getServerUrl());','');
    fs.writeFileSync(pluginFile,prior);
    assert.equal(sync(root),1);assert.equal(fs.readFileSync(pluginFile,'utf8'),fixed);
    const earlier=prior.replace(/        \/\/ A wrapper that loads[\s\S]*?String url=base/,'        String url=bridge.getLocalUrl()');
    fs.writeFileSync(pluginFile,earlier);
    assert.equal(sync(root),1);assert.equal(fs.readFileSync(pluginFile,'utf8'),fixed);
    const resources=path.join(native,'res','layout');
    for(const layout of ['zad_player_widget','zad_player_widget_compact','zad_player_widget_expanded']){
      const content=fs.readFileSync(path.join(resources,layout+'.xml'),'utf8');
      assert.ok(content.includes('android:layout_height="wrap_content"'));
      assert.ok(!content.includes('android:layout_height="0dp"'),'do not stretch playback row');
      assert.ok(content.includes('android:scaleType="fitCenter"'),'portrait fills fixed square');
    }
    const radioAlbum=fs.readFileSync(path.join(native,'res/drawable-nodpi/zad_player_radio_album.png'));
    // The native CI sparse checkout omits the web image directory. Verify
    // the exact source blob even there; compare directly in a full checkout.
    const albumSource=path.join(__dirname,'../../images/album.png');
    if(fs.existsSync(albumSource))assert.deepEqual(radioAlbum,fs.readFileSync(albumSource));
    else assert.equal(require('node:crypto').createHash('sha1').update('blob '+radioAlbum.length+'\0').update(radioAlbum).digest('hex'),'70e6032df996dd1f7ca72305bd54e314c452d846');
    assert.ok(fs.existsSync(path.join(native,'res/drawable-nodpi/zad_player_audio_art.webp')));
    // A wrapper under its own namespace, holding the released provider files,
    // is upgraded so the widgets can be resized to two rows.
    const own=fs.mkdtempSync(path.join(os.tmpdir(),'zad-player-own-'));
    try{
      const main=path.join(own,'android/app/src/main'), pkgDir=path.join(main,'java/io/github/solimananas/twa');
      fs.mkdirSync(pkgDir,{recursive:true});
      fs.writeFileSync(path.join(main,'AndroidManifest.xml'),original);
      fs.writeFileSync(path.join(pkgDir,'MainActivity.java'),code.replace('package com.solimananas.zad;','package io.github.solimananas.twa;'));
      sync(own);
      for(const kind of ['audio','radio']){
        const file=path.join(main,'res/xml/zad_'+kind+'_player_widget.xml');
        fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('maxResizeWidth="640dp"','maxResizeWidth="520dp"').replace('maxResizeHeight="300dp"','maxResizeHeight="200dp"'));
      }
      assert.equal(sync(own),2);assert.equal(sync(own,true),0);
      assert.ok(fs.readFileSync(path.join(main,'res/xml/zad_audio_player_widget.xml'),'utf8').includes('io.github.solimananas.twa.ZadPlayerWidget$Appearance'));
    }finally{fs.rmSync(own,{recursive:true,force:true});}
    fs.appendFileSync(path.join(java,'ZadPlayerWidget.java'),'// local change');
    assert.throws(()=>sync(root),/Unexpected native file revision/);
  }finally{fs.rmSync(root,{recursive:true,force:true});}
  console.log('Native player bridge: platform isolation, sanitization, cold command, exclusive controls, and guarded wrapper sync passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
