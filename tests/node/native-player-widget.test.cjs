const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const {normalize,install}=require('../../js/native-player-widget.js');
const {sync}=require('../../scripts/sync-player-widgets.cjs');
const audio=normalize('audio',{title:'الفاتحة',art:'https://localhost/images/reciters/minshawi.webp',playing:true,progress:112});
assert.equal(audio.progress,100);
assert.equal(audio.art,'images/reciters/minshawi.webp');
// Every photo shipped with the site must reach the widget.
const photoDir=path.join(__dirname,'../../images/reciters');
if(fs.existsSync(photoDir))for(const file of fs.readdirSync(photoDir))
  assert.equal(normalize('audio',{art:'https://localhost/images/reciters/'+file}).art,'images/reciters/'+file);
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
    assert.ok(fs.existsSync(path.join(native,'res/drawable-nodpi/zad_player_default_reciter.webp')),'photo before the first use');
    // Both providers must allow one dense launcher row, including host padding.
    for(const kind of ['audio','radio']){
      const meta=fs.readFileSync(path.join(native,'res/xml/zad_'+kind+'_player_widget.xml'),'utf8');
      assert.ok(meta.includes('android:targetCellWidth="4"') && meta.includes('android:targetCellHeight="1"'));
      assert.ok(meta.includes('android:minHeight="40dp"') && meta.includes('android:minResizeHeight="36dp"'));
      assert.ok(meta.includes('android:resizeMode="horizontal|vertical"'));
      assert.ok(meta.includes('android:maxResizeWidth="640dp"') && meta.includes('android:maxResizeHeight="300dp"'));
      // The live layout is empty until the app fills it, so the picker needs a picture.
      assert.ok(!meta.includes('previewLayout') && meta.includes('android:previewImage="@drawable/zad_player_'+kind+'_preview"'));
      assert.ok(fs.existsSync(path.join(native,'res/drawable-nodpi/zad_player_'+kind+'_preview.webp')));
      const provider=path.join(native,'res/xml/zad_'+kind+'_player_widget.xml');
      fs.writeFileSync(provider,meta.replace(/android:previewImage="[^"]+"/,'android:previewLayout="@layout/zad_player_widget"'));
      assert.equal(sync(root),1,'the 1.2.5 provider is updated');assert.equal(fs.readFileSync(provider,'utf8'),meta);
    }
    const row=fs.readFileSync(path.join(resources,'zad_player_widget.xml'),'utf8');
    assert.ok(row.includes('android:paddingTop="2dp" android:paddingBottom="2dp"'));
    assert.ok(row.includes('android:layout_width="32dp" android:layout_height="32dp"'));
    assert.ok(row.includes('android:id="@+id/zad_player_row_controls" android:layout_width="wrap_content" android:layout_height="32dp"'));
    const provider=fs.readFileSync(path.join(java,'ZadPlayerWidget.java'),'utf8');
    assert.ok(provider.includes('Math.max(28,Math.min(70,height-4))'));
    assert.ok(provider.includes('Math.max(28,Math.min(48,height-4))'));
    assert.ok(provider.includes('boolean timed=!shortRow'));
    const currentPrior=['java/com/solimananas/zad/ZadPlayerWidget.java','res/layout/zad_player_widget.xml','res/xml/zad_audio_player_widget.xml','res/xml/zad_radio_player_widget.xml'];
    for(const pkg of ['com.solimananas.zad','io.github.solimananas.twa']){
      const own=fs.mkdtempSync(path.join(os.tmpdir(),'zad-player-294-upgrade-'));
      try{
        const main=path.join(own,'android/app/src/main'), pkgDir=path.join(main,'java',pkg.replace(/\./g,'/'));
        fs.mkdirSync(pkgDir,{recursive:true});
        fs.writeFileSync(path.join(main,'AndroidManifest.xml'),original);
        fs.writeFileSync(path.join(pkgDir,'MainActivity.java'),code.replace('package com.solimananas.zad;','package '+pkg+';'));
        const adapt=require('../../scripts/android-wrapper.cjs');
        sync(own);
        for(const file of currentPrior)fs.writeFileSync(adapt.target(main,file,pkg),adapt.adapt(fs.readFileSync(path.join(__dirname,'fixtures/player-widget-v294',file)),file,pkg));
        assert.equal(sync(own,true),currentPrior.length);
        assert.equal(sync(own),currentPrior.length);
        assert.equal(sync(own,true),0);
        // #260 already shipped a binary picker preview; #261 must upgrade it
        // along with the new default reciter photo, while rejecting custom art.
        const preview=path.join(main,'res/drawable-nodpi/zad_player_audio_preview.webp');
        const defaultPhoto=path.join(main,'res/drawable-nodpi/zad_player_default_reciter.webp');
        const updatedPreview=fs.readFileSync(preview), updatedPhoto=fs.readFileSync(defaultPhoto);
        const oldPreview=fs.readFileSync(path.join(__dirname,'fixtures/player-widget-v306/zad_player_audio_preview.webp'));
        fs.writeFileSync(preview,oldPreview);fs.unlinkSync(defaultPhoto);
        assert.equal(sync(own,true),2);
        assert.deepEqual(fs.readFileSync(preview),oldPreview);
        assert.ok(!fs.existsSync(defaultPhoto));
        assert.equal(sync(own),2);
        assert.deepEqual(fs.readFileSync(preview),updatedPreview);
        assert.deepEqual(fs.readFileSync(defaultPhoto),updatedPhoto);
        assert.equal(sync(own,true),0);
        fs.writeFileSync(preview,Buffer.from('custom artwork'));fs.unlinkSync(defaultPhoto);
        assert.throws(()=>sync(own),/Unexpected native file revision/);
        assert.equal(fs.readFileSync(preview,'utf8'),'custom artwork');
        assert.ok(!fs.existsSync(defaultPhoto),'refusal leaves other files untouched');
        fs.writeFileSync(preview,updatedPreview);fs.writeFileSync(defaultPhoto,updatedPhoto);
        for(const file of currentPrior)assert.deepEqual(fs.readFileSync(adapt.target(main,file,pkg)),adapt.adapt(fs.readFileSync(path.join(__dirname,'../../native/player',file)),file,pkg));
      }finally{fs.rmSync(own,{recursive:true,force:true});}
    }
    // Verify the complete released v290 upgrade, not just the provider XML.
    // The fixture consists of untouched #237 sources for each changed native file.
    const priorRoot=path.join(__dirname,'fixtures/player-widget-v290');
    const wrapperJava=require('../../scripts/android-wrapper.cjs');
    const priorFiles=[
      'java/com/solimananas/zad/ZadPlayerWidget.java',
      'res/layout/zad_player_widget.xml',
      'res/layout/zad_player_widget_compact.xml',
      'res/layout/zad_player_widget_expanded.xml',
      'res/xml/zad_audio_player_widget.xml',
      'res/xml/zad_radio_player_widget.xml',
    ];
    for(const pkg of ['com.solimananas.zad','io.github.solimananas.twa']){
      const own=fs.mkdtempSync(path.join(os.tmpdir(),'zad-player-upgrade-'));
      try{
        const main=path.join(own,'android/app/src/main'), pkgDir=path.join(main,'java',pkg.replace(/\./g,'/'));
        fs.mkdirSync(pkgDir,{recursive:true});
        fs.writeFileSync(path.join(main,'AndroidManifest.xml'),original);
        fs.writeFileSync(path.join(pkgDir,'MainActivity.java'),code.replace('package com.solimananas.zad;','package '+pkg+';'));
        sync(own);
        for(const file of priorFiles){
          fs.writeFileSync(wrapperJava.target(main,file,pkg),wrapperJava.adapt(fs.readFileSync(path.join(priorRoot,file)),file,pkg));
        }
        assert.equal(sync(own,true),priorFiles.length);
        assert.equal(sync(own),priorFiles.length);
        assert.equal(sync(own,true),0);
        for(const file of priorFiles){
          const actual=fs.readFileSync(wrapperJava.target(main,file,pkg));
          assert.deepEqual(actual,wrapperJava.adapt(fs.readFileSync(path.join(__dirname,'../../native/player',file)),file,pkg));
        }
        assert.ok(fs.readFileSync(path.join(main,'res/xml/zad_audio_player_widget.xml'),'utf8').includes(pkg+'.ZadPlayerWidget$Appearance'));
      }finally{fs.rmSync(own,{recursive:true,force:true});}
    }
    fs.appendFileSync(path.join(java,'ZadPlayerWidget.java'),'// local change');
    assert.throws(()=>sync(root),/Unexpected native file revision/);
  }finally{fs.rmSync(root,{recursive:true,force:true});}
  console.log('Native player bridge: platform isolation, sanitization, cold command, exclusive controls, and guarded wrapper sync passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
