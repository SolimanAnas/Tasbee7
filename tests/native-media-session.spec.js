const {test,expect}=require('@playwright/test');
test.use({serviceWorkers:'block'});
async function native(page) {
  await page.addInitScript(()=>{
    window.mediaUpdates=[];
    window.widgetUpdates=[];
    Object.defineProperty(navigator,'mediaSession',{configurable:true,value:undefined});
    window.Capacitor={getPlatform:()=> 'android',isNativePlatform:()=>true,Plugins:{
      ZadMediaSession:{update:async ({state})=>window.mediaUpdates.push(state)},
      ZadPlayerWidget:{update:async ({state})=>window.widgetUpdates.push(state)}
    }};
    // Use the actual page handlers, but no live or downloaded audio is played.
    const states=new WeakMap(),sources=new WeakMap();
    Object.defineProperty(HTMLMediaElement.prototype,'src',{configurable:true,get(){return sources.get(this)||''},set(v){sources.set(this,v)}});
    Object.defineProperty(HTMLMediaElement.prototype,'error',{configurable:true,get(){return null}});
    Object.defineProperty(HTMLMediaElement.prototype,'paused',{configurable:true,get(){return !states.get(this)}});
    Object.defineProperty(HTMLMediaElement.prototype,'readyState',{configurable:true,get(){return states.get(this)?4:0}});
    Object.defineProperty(HTMLMediaElement.prototype,'duration',{configurable:true,get(){return 120}});
    HTMLMediaElement.prototype.load=function(){};
    HTMLMediaElement.prototype.play=function(){states.set(this,true);this.dispatchEvent(new Event('play'));this.dispatchEvent(new Event('playing'));return Promise.resolve()};
    HTMLMediaElement.prototype.pause=function(){states.set(this,false);this.dispatchEvent(new Event('pause'))};
    localStorage.setItem('zad_lang','ar');localStorage.setItem('autoPlay','false');
  });
  await page.route(url=>url.origin!=='http://localhost:8080',route=>route.abort());
}
for(const [route,kind] of [['audio.html','audio'],['audio-new.html','audio'],['radio.html','radio']]){
  test(route+' restores system play/pause and metadata without changing the player',async({page})=>{
    await native(page);await page.goto('http://localhost:8080/pages/'+route);
    await expect.poll(()=>page.evaluate(()=>window.widgetUpdates.some(s=>s.title))).toBeTruthy();
    expect(await page.evaluate(()=>window.mediaUpdates.length)).toBe(0);
    expect(await page.evaluate(k=>window.ZadNativePlayerDispatch(k,'toggle'),kind)).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.mediaUpdates.at(-1)?.playing)).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.mediaUpdates.at(-1)?.title)).toBeTruthy();
    expect(await page.evaluate(()=>window.ZadNativeMediaDispatch('pause',0))).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.mediaUpdates.at(-1)?.playing)).toBe(false);
    expect(await page.evaluate(()=>window.ZadNativeMediaDispatch('play',0))).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.mediaUpdates.at(-1)?.playing)).toBe(true);
    expect(await page.evaluate(()=>window.ZadNativeMediaDispatch('nexttrack',0))).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.mediaUpdates.at(-1)?.playing)).toBe(true);
    expect(await page.evaluate(()=>window.ZadNativeMediaDispatch('stop',0))).toBe(true);
    await expect.poll(()=>page.evaluate(()=>window.mediaUpdates.at(-1)?.active)).toBe(false);
    expect(page.url()).toContain('/pages/'+route);
  });
}
test('regular browser keeps its actual media session',async({page})=>{
  await page.goto('http://localhost:8080/pages/radio.html');
  expect(await page.evaluate(()=>typeof window.ZadNativeMediaDispatch)).toBe('undefined');
});
test('text Quran connects the actual ayah player and explicit stop',async({page})=>{
  await native(page);
  await page.addInitScript(()=>{localStorage.setItem('qtZoomHintDone','1');localStorage.setItem('zad_lang_chosen','1');});
  await page.goto('http://localhost:8080/pages/quran-text.html');
  await expect.poll(()=>page.evaluate(()=>typeof currentPageAyahsData!=='undefined'&&currentPageAyahsData.length)).toBeTruthy();
  await page.evaluate(()=>{
    pageAudioUrls=currentPageAyahsData.map((_,i)=>'https://audio.invalid/'+i+'.mp3');
    playAyah(0);
  });
  await expect.poll(()=>page.evaluate(()=>window.mediaUpdates.at(-1)?.playing)).toBe(true);
  expect(await page.evaluate(()=>window.ZadNativeMediaDispatch('pause',0))).toBe(true);
  await expect.poll(()=>page.evaluate(()=>window.mediaUpdates.at(-1)?.playing)).toBe(false);
  await page.evaluate(()=>stopAudio());
  await expect.poll(()=>page.evaluate(()=>window.mediaUpdates.at(-1)?.active)).toBe(false);
});
test('scanned Quran connects the real ayah player, excluding page-turn sounds',async({page})=>{
  await native(page);
  await page.goto('http://localhost:8080/pages/quran.html');
  await expect.poll(()=>page.evaluate(()=>typeof playCurrent==='function')).toBe(true);
  await page.evaluate(async()=>{
    // Fixture supplies a URL only; the media mock never requests audio.
    currentPlaylist=[{surah:1,ayah:1,page:currentPage,audioUrl:'https://audio.invalid/1.mp3'}];
    currentIndex=0;
    await playCurrent();
  });
  await expect.poll(()=>page.evaluate(()=>window.mediaUpdates.at(-1)?.playing)).toBe(true);
  expect(await page.evaluate(()=>window.ZadNativeMediaDispatch('pause',0))).toBe(true);
  await expect.poll(()=>page.evaluate(()=>window.mediaUpdates.at(-1)?.playing)).toBe(false);
  await page.evaluate(()=>stopAudio());
  await expect.poll(()=>page.evaluate(()=>window.mediaUpdates.at(-1)?.active)).toBe(false);
});
