const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const BASE='http://localhost:8080';
test('browser install sheet references a new manifest and artwork while keeping app identity',async({page,request})=>{
  await page.route(url=>!url.href.startsWith(BASE),route=>route.abort());
  await page.goto(BASE+'/index.html',{waitUntil:'domcontentloaded'});
  const manifestURL=await page.locator('link[rel=manifest]').evaluate(el=>el.href);
  expect(manifestURL).toContain('/install-v300.webmanifest');
  const manifest=await (await request.get(manifestURL)).json();
  expect(manifest).toEqual(await (await request.get(BASE+'/manifest.json')).json());
  expect(manifest.id).toBe('/Tasbee7/');
  expect(manifest.start_url).toBe('./');
  expect(manifest.scope).toBe('./');
  expect(manifest.description).toContain('التسميع الذكي');
  expect(manifest.screenshots.map(s=>s.src)).toEqual(['install-poster-v300.webp','install-poster-wide-v300.webp']);
  for(const shot of manifest.screenshots){
    const response=await request.get(new URL(shot.src,manifestURL).href);
    expect(response.ok()).toBe(true);
    const [width,height]=shot.sizes.split('x').map(Number);
    const actual=await page.evaluate(async url=>{
      const image=new Image();image.src=url;await image.decode();
      return [image.naturalWidth,image.naturalHeight];
    },new URL(shot.src,manifestURL).href);
    expect(actual).toEqual([width,height]);
  }
});
test('install metadata is network-first, has current-shell offline fallback, and leaves sibling scopes alone',async()=>{
  const source=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
  const scope='https://example.test/Tasbee7/';
  const current=source.match(/const CACHE_NAME\s*=\s*"([^"]+)"/)[1];
  const callbacks={},requests=[],opened=[];
  const store=new Map();
  const manifest=scope+'install-v300.webmanifest';
  store.set(manifest,new Response('cached new'));
  const cache={match:async key=>store.get(key)?.clone(),put:async(key,res)=>store.set(key,res)};
  let online=true;
  vm.runInNewContext(source,{
    URL,Response,importScripts(){},console:{log(){},warn(){}},
    self:{registration:{scope},location:new URL(scope),addEventListener:(name,handler)=>{callbacks[name]=handler;}},
    caches:{open:async name=>{opened.push(name);return cache;},match:async()=>new Response('legacy wrong data')},
    fetch:async(req,options)=>{requests.push([req.url,options.cache]);if(!online)throw Error('offline');return new Response('fresh');}
  });
  async function request(url){
    let result;callbacks.fetch({request:new Request(url),respondWith:p=>{result=p;}});
    return result;
  }
  expect(await (await request(manifest)).text()).toBe('fresh');
  expect(requests).toEqual([[manifest,'no-cache']]);
  online=false;
  expect(await (await request(manifest)).text()).toBe('fresh');
  expect(opened.every(name=>name===current)).toBe(true);
  const prior=opened.length;
  expect(await (await request('https://example.test/Diwan/install-v300.webmanifest')).text()).toBe('legacy wrong data');
  expect(opened).toHaveLength(prior);
});
