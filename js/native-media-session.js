/* Android WebView disables the standard Media Session API. Adapt the existing
 * players to a native session, without changing their playback engine. */
(function(root) {
  'use strict';
  const actions = ['play','pause','stop','previoustrack','nexttrack','seekto','seekforward','seekbackward'];
  const text = (x, max=240) => String(x || '').slice(0,max);
  const number = x => Number.isFinite(Number(x)) ? Math.max(0, Math.min(86400,Number(x))) : 0;
  function artPath(value, base) {
    try {
      const u = new URL(value,base), b = new URL(base);
      if (u.origin !== b.origin) return '';
      return u.pathname.match(/\/(images\/(?:album\.png|reciters\/[a-z0-9_-]+\.webp)|icons\/(?:icon-192|icon_512)\.png)$/i)?.[1] || '';
    } catch { return ''; }
  }
  function install(win) {
    let top, plugin;
    try {
      top=win.top;
      if(top.location.origin!==win.location.origin) return;
      const cap=top.Capacitor;
      if(cap?.getPlatform?.() !== 'android' ||
          (typeof cap.isPluginAvailable==='function'&&!cap.isPluginAvailable('ZadMediaSession'))) return;
      plugin=cap.Plugins?.ZadMediaSession;
      // Don't interfere with PWA, TWA or older Capacitor packages.
      if(!plugin || typeof plugin.update !== 'function' || win.__zadMediaAdapter) return;
    } catch { return; }
    const hub=top.__zadMediaHub||(top.__zadMediaHub={owner:null,queue:Promise.resolve()});
    const send=state=>{hub.queue=hub.queue.catch(()=>{}).then(()=>plugin.update({state})).catch(()=>{});};
    let metadata=null, active=null, attached=true, last='', lastAt=0, ending=null;
    const handlers=new Map(), watched=new WeakSet();
    const native=win.navigator.mediaSession;
    // Preserve a real browser API if present. The wrapper adapter only runs
    // when Android's WebView actually lacks it.
    if(native) return;
    const adapter={get metadata(){return metadata;},set metadata(v){metadata=v;publish(true);},
      playbackState:'none',
      setActionHandler(a,f){if(actions.includes(a)){if(typeof f==='function')handlers.set(a,f);else handlers.delete(a);publish(true);}},
      setPositionState(){publish();}};
    try{
      Object.defineProperty(win.navigator,'mediaSession',{configurable:true,value:adapter});
      if(!win.MediaMetadata)win.MediaMetadata=class{constructor(data={}){Object.assign(this,data);}};
    }catch{return;}
    const context={win,doc:win.document,command};
    win.__zadMediaAdapter=context;
    function alive(target){
      try{return !!target&&target.win.document===target.doc&&!target.win.closed;}catch{return false;}
    }
    top.ZadNativeMediaIsActive=()=>alive(hub.owner);
    top.ZadNativeMediaDispatch=(action,position)=>{
      if(!actions.includes(action)||!alive(hub.owner))return false;
      return hub.owner.command(action,position);
    };
    function cancelEnding(){if(ending!==null){win.clearTimeout(ending);ending=null;}}
    function clear(){
      cancelEnding();
      if(hub.owner!==context)return;
      hub.owner=null;last='';send({active:false});
    }
    function publish(force=false){
      if(!attached||!active||hub.owner!==context)return;
      if(active.error){clear();return;}
      const duration=number(active.duration), position=Math.min(duration,number(active.currentTime));
      const art=win.location.pathname.endsWith('/radio.html')?'images/album.png':
        (metadata?.artwork||[]).map(a=>artPath(a.src,win.location.href)).find(Boolean)||'images/album.png';
      const st={active:true,title:text(metadata?.title||win.document.title||'Zad Al-Muslim'),
        artist:text(metadata?.artist),album:text(metadata?.album||'Zad Al-Muslim'),art,
        playing:!active.paused&&!active.ended&&active.readyState>=3,
        buffering:!active.paused&&!active.ended&&active.readyState<3,position,duration,
        rate:Math.max(0.25,Math.min(4,Number(active.playbackRate)||1)),
        previous:handlers.has('previoustrack'),next:handlers.has('nexttrack'),
        seek:duration>0&&(handlers.has('seekto')||active.seekable?.length>0)};
      const signature=JSON.stringify({...st,position:0});
      const now=Date.now();
      if(last===signature&&now-lastAt<(force?250:5000))return;
      last=signature;lastAt=now;send(st);
    }
    function command(action,position){
      if(!active||active.ended||active.error||!attached)return false;
      // Some legacy players register the same toggle for play and pause.
      // Never toggle in the wrong direction on repeated native commands.
      if(action==='play'&&!active.paused)return true;
      if(action==='pause'&&active.paused)return true;
      try{
        const handler=handlers.get(action);
        if(handler)handler(action==='seekto'?{action,seekTime:number(position)}:{action});
        else if(action==='play')Promise.resolve(active.play()).catch(()=>{});
        else if(action==='stop'&&handlers.has('pause')&&!active.paused)handlers.get('pause')({action:'pause'});
        else if(action==='pause'||action==='stop')active.pause();
        else if(action==='seekto'&&Number.isFinite(active.duration)&&active.duration>0)
          active.currentTime=Math.min(active.duration,number(position));
        else return false;
        if(action==='stop')clear();
        else publish(true);
        return true;
      }catch{return false;}
    }
    function watch(media){
      if(!media||watched.has(media))return;
      watched.add(media);
      // Detached new Audio() elements don't bubble events to document.
      media.addEventListener('playing',()=>{
        if(!attached||media.paused||media.ended||media.error)return;
        cancelEnding();active=media;hub.owner=context;publish(true);
      });
      for(const e of ['pause','waiting','canplay','timeupdate','durationchange','ratechange','seeked','loadedmetadata'])
        media.addEventListener(e,()=>{if(media===active)publish(e!=='timeupdate');});
      media.addEventListener('play',()=>{if(media===active&&hub.owner===context){cancelEnding();publish(true);}});
      media.addEventListener('error',()=>{if(media===active)clear();});
      for(const e of ['ended','emptied'])media.addEventListener(e,()=>{
        if(media!==active||hub.owner!==context)return;
        // An ayah/track may immediately advance to its successor, including
        // while Android is locked. Keep the one session through that handoff.
        cancelEnding();publish(true);
        ending=win.setTimeout(()=>{ending=null;if(media===active&&hub.owner===context&&(media.ended||media.paused||!media.src))clear();},2500);
      });
    }
    // Only the explicitly registered recitation/radio player can own a session.
    // Page-turn sounds, previews and preloaders cannot steal the controls.
    win.ZadNativeMedia={attach:watch,clear};
    win.addEventListener('pagehide',()=>{attached=false;clear();});
    win.addEventListener('pageshow',()=>{attached=true;if(active&&!active.paused&&!active.ended&&!active.error){hub.owner=context;publish(true);}});
    win.document.addEventListener('visibilitychange',()=>publish(true));
  }
  if(typeof module==='object'&&module.exports)module.exports={install,artPath};
  else install(root);
})(typeof window==='object'?window:globalThis);
