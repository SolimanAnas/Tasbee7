const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {sync}=require('../../scripts/sync-mushaf-storage.cjs');
const source=fs.readFileSync(path.join(__dirname,'../../js/audio-offline.js'),'utf8');
const url='https://example.test/001.mp3', local='https://localhost/_capacitor_file_/no_backup/mushafs/sample.mp3';
const bytes=Buffer.from(Array.from({length:600000},(_,i)=>i%251)); // synthetic bytes, no real recording fetched
const res=()=>new Response(bytes,{headers:{'content-type':'audio/mpeg','content-length':String(bytes.length)}});
const wait=async fn=>{for(let i=0;i<200;i++){if(fn())return;await new Promise(r=>setTimeout(r,5));}throw Error('Timed out');};
function harness({available=true,legacy=false,quota=false,brokenRoute=false,wrongRange=false,stored=false}={}){
  const cache=new Map(legacy?[[url,res()]]:[]), files=new Map(), staged=new Map(), prefs=new Map();
  const entry={url,uri:'file:///no_backup/mushafs/sample.mp3',bytes:bytes.length};
  if(stored)files.set(url,entry);
  let remote=0, chunks=0, deleted=0, handler;
  const cap={getPlatform:()=> 'android',isPluginAvailable:()=>available,convertFileSrc:()=>local,Plugins:{ZadMushafStorage:{
    list:async()=>({entries:[...files.values()],free:1e9}),
    sample:async()=>({start:123,end:138,total:bytes.length,data:bytes.subarray(123,139).toString('base64')}),
    begin:async({url,bytes})=>{if(quota)throw Object.assign(Error('full'),{code:'NO_SPACE'});staged.set('token',{url,bytes,chunks:[]});return {token:'token'};},
    append:async({token,data})=>{const b=Buffer.from(data,'base64');assert.ok(b.length<=262144);staged.get(token).chunks.push(b);chunks++;},
    finish:async({token,bytes:n})=>{assert.equal(n,bytes.length);assert.deepEqual(Buffer.concat(staged.get(token).chunks),bytes);staged.delete(token);files.set(url,entry);return entry;},
    abort:async({token})=>staged.delete(token),remove:async({url})=>files.delete(url)
  }}};
  const body={innerHTML:'',addEventListener:(event,f)=>{if(event==='click')handler=f;}};
  const c={window:null,top:{Capacitor:cap},URL,Response,TransformStream,AbortController,Set,Map,Date,Array,Number,Promise,btoa,setTimeout,clearTimeout,
    document:{getElementById:id=>id==='offlineBody'?body:null,querySelectorAll:()=>[]},location:{href:'https://localhost/pages/audio.html',origin:'https://localhost'},navigator:{onLine:!legacy,storage:{estimate:async()=>({quota:1e9,usage:0}),persist:async()=>true}},
    caches:{open:async()=>({keys:async()=>[...cache.keys()].map(url=>({url})),match:async k=>cache.get(k.url||k)?.clone(),put:async(k,v)=>{cache.set(k,v);},delete:async k=>{deleted++;return cache.delete(k.url||k);}})},
    fetch:async(u,o)=>{if(u===local)return new Response(wrongRange?bytes.subarray(0,16):bytes.subarray(123,139),{status:brokenRoute?503:206,headers:{'content-type':'audio/mpeg','content-range':'bytes 123-138/'+bytes.length,'content-length':'16'}});if(o?.method==='HEAD')return res();remote++;if(legacy)throw Error('offline');return res();},
    localStorage:{getItem:k=>prefs.get(k)||null,setItem:(k,v)=>prefs.set(k,v)},AppDialog:{confirm:async()=>true},addEventListener:()=>{},console};
  c.window=c;vm.createContext(c);vm.runInContext(source,c);
  const r={id:'test',name:'Synthetic'},tracks=[{url,number:1,name:'Track'}];
  const init=()=>c.AudioOffline.init({reciters:()=>[r],tracksFor:()=>tracks,nameOf:()=>r.name,currentIndex:()=>0,onChange:()=>{}});
  const click=act=>handler({target:{closest:()=>({disabled:false,getAttribute:()=>act,hasAttribute:()=>false})}});
  return {init,click,cache,files,body,a:c.AudioOffline,stats:()=>({remote,chunks,deleted}),prefs};
}
(async()=>{
  // PWA/older wrapper: same cache behavior.
  let h=harness({available:false});await h.init();h.click('start');await wait(()=>h.a.isSaved(url));assert.equal(h.cache.size,1);assert.equal(h.files.size,0);assert.equal(h.a.playbackUrl(url),url);
  // Native downloads: bounded chunks, persistent file, no full-mushaf web copy.
  h=harness();await h.init();h.click('start');await wait(()=>h.a.isSaved(url));assert.equal(h.files.size,1);assert.equal(h.cache.size,0);assert.equal(h.a.playbackUrl(url),local);assert.ok(h.stats().chunks>=3);
  await wait(()=>h.body.innerHTML.includes('data-act="delete"'));h.click('delete');await wait(()=>!h.a.isSaved(url));assert.equal(h.files.size,0);
  // Reopen: reconstruct from real files, without depending on localStorage.
  h=harness({stored:true});await h.init();assert.equal(h.a.playbackUrl(url),local);assert.ok(h.a.isSaved(url));assert.equal(h.stats().remote,0);
  // Migrate entirely offline. The old copy disappears only after native route check.
  h=harness({legacy:true});await h.init();await wait(()=>h.cache.size===0);assert.equal(h.stats().remote,0);assert.equal(h.files.size,1);assert.equal(h.a.playbackUrl(url),local);
  // Low disk or bad native local file route: preserve the only old copy.
  for(const opts of [{legacy:true,quota:true},{legacy:true,brokenRoute:true},{legacy:true,wrongRange:true}]){h=harness(opts);await h.init();await new Promise(r=>setTimeout(r,50));assert.equal(h.cache.size,1);assert.ok(h.a.isSaved(url));assert.equal(h.stats().deleted,0);}
  for(const pkg of ['com.solimananas.zad','io.github.solimananas.twa']){
    const temp=fs.mkdtempSync(path.join(os.tmpdir(),'zad-mushaf-sync-'));
    try{const d=path.join(temp,'android/app/src/main/java',pkg.replace(/\./g,'/'));fs.mkdirSync(d,{recursive:true});const a=path.join(d,'MainActivity.java');const orig='package '+pkg+'; class MainActivity extends BridgeActivity { void onCreate(Bundle savedInstanceState){super.onCreate(savedInstanceState);}}';fs.writeFileSync(a,orig);assert.equal(sync(temp,true),4);assert.equal(fs.readFileSync(a,'utf8'),orig);assert.equal(sync(temp),4);assert.equal(sync(temp,true),0);assert.ok(fs.readFileSync(a,'utf8').includes('registerPlugin(ZadMushafStoragePlugin.class)'));assert.ok(fs.readFileSync(a,'utf8').includes('new ZadMushafWebViewClient(bridge)'));const f=path.join(d,'ZadMushafStoragePlugin.java');assert.ok(fs.readFileSync(f,'utf8').startsWith('package '+pkg+';'));fs.appendFileSync(f,'\n// custom owner edit');assert.throws(()=>sync(temp),/Unexpected native Mushaf storage/);}
    finally{fs.rmSync(temp,{recursive:true,force:true});}
  }
  console.log('Native Mushaf storage: web fallback, chunked writes, restart, offline migration, low-space preservation, delete, guarded sync passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
