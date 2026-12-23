const {test,expect}=require('@playwright/test');
test.use({serviceWorkers:'block'});
async function native(page) {
  await page.addInitScript(()=>{
    window.widgetUpdates=[];
    window.Capacitor={getPlatform:()=> 'android',isNativePlatform:()=>true,Plugins:{
      ZadPlayerWidget:{update:async ({state})=>window.widgetUpdates.push(state)}
    }};
    // Real player handlers still run; simulated media transport avoids network.
    const states=new WeakMap(), sources=new WeakMap();
    Object.defineProperty(HTMLMediaElement.prototype,'src',{configurable:true,get(){return sources.get(this)||''},set(value){sources.set(this,value)}});
    Object.defineProperty(HTMLMediaElement.prototype,'error',{configurable:true,get(){return null}});
    HTMLMediaElement.prototype.load=function(){};
    Object.defineProperty(HTMLMediaElement.prototype,'paused',{configurable:true,get(){return !states.get(this)}});
    Object.defineProperty(HTMLMediaElement.prototype,'readyState',{configurable:true,get(){return states.get(this)?4:0}});
    HTMLMediaElement.prototype.play=function(){states.set(this,true);this.dispatchEvent(new Event('play'));this.dispatchEvent(new Event('playing'));return Promise.resolve()};
    HTMLMediaElement.prototype.pause=function(){states.set(this,false);this.dispatchEvent(new Event('pause'))};
    localStorage.setItem('zad_lang','ar');
    localStorage.setItem('autoPlay','false');
  });
  await page.route(url=>url.origin!=='http://localhost:8080',route=>route.abort());
}
test('radio widget controls the existing station player without opening a different page',async({page})=>{
  await native(page);await page.goto('http://localhost:8080/pages/radio.html');
  await expect.poll(()=>page.evaluate(()=>window.widgetUpdates.some(s=>s.kind==='radio'&&!s.playing))).toBeTruthy();
  expect(await page.evaluate(()=>window.ZadNativePlayerDispatch('radio','toggle'))).toBe(true);
  await expect.poll(()=>page.evaluate(()=>window.widgetUpdates.at(-1)?.playing)).toBe(true);
  expect(await page.evaluate(()=>window.ZadNativePlayerDispatch('radio','next'))).toBe(true);
  await expect.poll(()=>page.evaluate(()=>new Set(window.widgetUpdates.filter(s=>s.kind==='radio').map(s=>s.title)).size)).toBeGreaterThan(1);
  expect(await page.evaluate(()=>window.ZadNativePlayerDispatch('radio','toggle'))).toBe(true);
  await expect.poll(()=>page.evaluate(()=>window.widgetUpdates.at(-1)?.playing)).toBe(false);
  expect(page.url()).toContain('/pages/radio.html');
});
test('audio widget selects next track and uses real play/pause handlers',async({page})=>{
  await native(page);await page.goto('http://localhost:8080/pages/audio.html');
  await expect.poll(()=>page.evaluate(()=>window.widgetUpdates.some(s=>s.kind==='audio'&&s.title))).toBeTruthy();
  const title=await page.evaluate(()=>window.widgetUpdates.at(-1).title);
  expect(await page.evaluate(()=>window.ZadNativePlayerDispatch('audio','next'))).toBe(true);
  await expect.poll(()=>page.evaluate(()=>window.widgetUpdates.at(-1)?.title)).not.toBe(title);
  await expect.poll(()=>page.evaluate(()=>window.widgetUpdates.at(-1)?.playing)).toBe(true);
  expect(await page.evaluate(()=>window.ZadNativePlayerDispatch('audio','toggle'))).toBe(true);
  await expect.poll(()=>page.evaluate(()=>window.widgetUpdates.at(-1)?.playing)).toBe(false);
});
test('saved new audio layout also receives widget commands',async({page})=>{
  await native(page);
  await page.addInitScript(()=>localStorage.setItem('audioUI','new'));
  await page.goto('http://localhost:8080/pages/audio.html');
  await expect(page).toHaveURL(/audio-new\.html/);
  await expect.poll(()=>page.evaluate(()=>window.widgetUpdates.some(s=>s.kind==='audio'&&s.title))).toBeTruthy();
  const title=await page.evaluate(()=>window.widgetUpdates.at(-1)?.title);
  expect(await page.evaluate(()=>window.ZadNativePlayerDispatch('audio','next'))).toBe(true);
  await expect.poll(()=>page.evaluate(()=>window.widgetUpdates.at(-1)?.title)).not.toBe(title);
  await expect.poll(()=>page.evaluate(()=>window.widgetUpdates.at(-1)?.playing)).toBe(true);
  expect(await page.evaluate(()=>window.ZadNativePlayerDispatch('audio','toggle'))).toBe(true);
  await expect.poll(()=>page.evaluate(()=>window.widgetUpdates.at(-1)?.playing)).toBe(false);
});
test('ordinary radio web page does not install a native bridge',async({page})=>{
  await page.goto('http://localhost:8080/pages/radio.html');
  expect(await page.evaluate(()=>typeof window.ZadNativePlayerDispatch)).toBe('undefined');
});
