/* ZOMBIE ZERO v741: board-framed cinematic overlap with randomized mascot-face veil. */
(()=>{'use strict';
 if(typeof document==='undefined'||!document.body)return;
 const root=document.documentElement;
 const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
 const layer=document.createElement('div');
 layer.id='zz-screen-wipe';layer.hidden=true;layer.setAttribute('aria-hidden','true');
 document.body.appendChild(layer);

 // Pre-decode the three immutable face grids in the background. No per-cell
 // DOM, no texture generation during the reveal, and no loader dependency.
 const mosaics=[0,1,2],decodedMosaics=new Set(),mosaicImages=[];
 let lastMosaic=-1,mosaicSeed=(Date.now()^0x740e7a5)>>>0;
 function mosaicRandom(limit){
  // Isolate cosmetic randomization from the gameplay RNG.
  mosaicSeed=(Math.imul(mosaicSeed,1664525)+1013904223)>>>0;
  return Math.floor(mosaicSeed/4294967296*limit);
 }
 if(typeof Image==='function')for(const n of mosaics){
  const img=new Image();mosaicImages.push(img);img.decoding='async';
  img.onload=()=>{const markReady=()=>{decodedMosaics.add(n);if(layer.dataset.mosaic===String(n))layer.dataset.mosaicReady='true';};
   if(typeof img.decode==='function')img.decode().then(markReady,markReady);else markReady();
  };
  img.src='assets/ip/renewal-v2/transition/face-mosaic-'+n+'.webp?v=740-v754-illustrative';
 }
 function chooseMosaic(){
  const ready=mosaics.filter(n=>decodedMosaics.has(n)),pool=ready.length?ready:mosaics;
  const different=pool.filter(n=>n!==lastMosaic),choices=different.length?different:pool;
  const n=choices[mosaicRandom(choices.length)];lastMosaic=n;
  layer.dataset.mosaic=String(n);layer.dataset.mosaicReady=String(decodedMosaics.has(n));
  const x=-mosaicRandom(8),y=-mosaicRandom(8);
  layer.dataset.mosaicOffset=x+','+y;
  layer.style?.setProperty('--zz-face-x',String(x));layer.style?.setProperty('--zz-face-y',String(y));
 }
 // Match the same 450:710 board used by gameplay, not the often much
 // wider/taller phone, foldable or desktop viewport. Title is the sole
 // exception: its artwork intentionally fills the entire launcher.
 function titleFrame(){
  return root?.classList?.contains('zz-launching')||root?.classList?.contains('zz-scene-title')||
   document.getElementById?.('boot-screen')?.hidden===false;
 }
 function frameBoard(s){
  layer.dataset.scope=s.titleFrame?'title':'board';
  if(root?.dataset)root.dataset.zzFrameScope=layer.dataset.scope;
  if(s.titleFrame)return;
  const viewportWidth=window.visualViewport?.width||window.innerWidth||450;
  const viewportHeight=window.visualViewport?.height||window.innerHeight||710;
  const finiteRect=r=>r&&[r.left,r.top,r.width,r.height].every(Number.isFinite)&&r.width>0&&r.height>0&&Math.abs(r.width*710/r.height-450)<2;
  // Parent fit() writes the exact fixed/fullscreen board geometry.
  // Soccer also runs standalone and inside a board-sized iframe.
  const val=name=>parseFloat(root?.style?.getPropertyValue(name)||'');
  let box={left:val('--board-offset-x'),top:val('--board-offset-y'),width:val('--board-width'),height:val('--board-height')};
  const measured=document.querySelector?.('#field')?.closest?.('.board')?.getBoundingClientRect?.()||
   document.getElementById?.('game')?.getBoundingClientRect?.();
  if(finiteRect(measured))box=measured;
  if(!finiteRect(box)){
   const k=Math.min(viewportWidth/450,viewportHeight/710),width=450*k,height=710*k;
   box={left:(viewportWidth-width)/2,top:(viewportHeight-height)/2,width,height};
  }
  for(const [key,value] of Object.entries({left:box.left,top:box.top,width:box.width,height:box.height,'cell-x':box.width/7,'cell-y':box.height/11})){
   layer.style?.setProperty('--zz-frame-'+key,value+'px');
  }
 }
 const styles=new Set(['dissolve','menu','return','comic','play','load']);
 let phase='idle',serial=0,active=null;
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
 function mark(next){phase=next;layer.dataset.phase=next;}
 function valid(s){return active===s;}
 function commit(s){if(!valid(s))return;mark('covered');s.covered.resolve(s.id);}
 function end(s){
  if(!valid(s))return;
  clearTimeout(s.guard);clearTimeout(s.holdTimer);clearTimeout(s.watchdog);
  s.release.resolve();layer.hidden=true;delete layer.dataset.overlap;
  if(root?.dataset){delete root.dataset.zzTransition;delete root.dataset.zzFrameScope;}
  mark('idle');active=null;s.done.resolve();
 }
 function fallback(s,instant=false){
  if(!valid(s))return;
  s.engine='fallback';layer.dataset.engine='fallback';
  if(instant){commit(s);return;}
  mark('covering');void sleep(145).then(()=>{if(valid(s)&&phase==='covering')commit(s);});
 }
 function cover(instant=false,style='dissolve'){
  if(active&&(phase==='covering'||phase==='covered'))return active.covered.promise;
  if(active&&phase==='revealing')return active.done.promise.then(()=>cover(instant,style));
  const kind=styles.has(style)?style:'dissolve';
  const s=active={id:++serial,kind,titleFrame:titleFrame(),engine:'fallback',covered:deferred(),release:deferred(),done:deferred(),guard:0,holdTimer:0,watchdog:0,transition:null};
  frameBoard(s);
  if(!reduced())chooseMosaic();
  layer.hidden=false;layer.dataset.style=kind;delete layer.dataset.overlap;delete layer.dataset.skip;mark('covering');
  if(root?.dataset)root.dataset.zzTransition=kind;
  // Reduced motion and initial black entrance never allocate snapshots.
  if(instant||reduced()||typeof document.startViewTransition!=='function'||document.hidden){
   fallback(s,instant||reduced());s.watchdog=setTimeout(()=>{if(valid(s))void reveal(s.id)},12000);
   return s.covered.promise;
  }
  // The browser takes the actual old DOM/canvas frame. The scene is only
  // committed inside its snapshot update, and the incoming frame stays
  // hidden until the caller says its assets are ready.
  s.engine='native';layer.dataset.engine='native';
  try{
   s.transition=document.startViewTransition(()=>{
    if(!valid(s)||s.engine!=='native')return;
    clearTimeout(s.guard);commit(s);
    // A very slow resource must not freeze a view transition indefinitely.
    // Fall back to a gentle dim hold rather than reveal incomplete artwork.
    s.holdTimer=setTimeout(()=>{
     if(!valid(s)||phase!=='covered'||s.engine!=='native')return;
     s.engine='fallback';layer.dataset.engine='fallback';s.release.resolve();
     s.transition?.skipTransition?.();
    },2200);
    return s.release.promise;
   });
   // A skipped transition may reject ready normally. Consume all promises.
   s.transition.ready.catch(error=>{if(valid(s))layer.dataset.skip=String(error?.message||error).slice(0,240)});s.transition.updateCallbackDone.catch(()=>{});s.transition.finished.catch(()=>{});
   s.guard=setTimeout(()=>{
    if(!valid(s)||phase!=='covering')return;
    s.transition?.skipTransition?.();s.release.resolve();fallback(s,false);
   },1500);
  }catch{fallback(s,false);}
  s.watchdog=setTimeout(()=>{if(valid(s))void reveal(s.id)},12000);
  return s.covered.promise;
 }
 async function reveal(ticket){
  const s=active;if(!s||ticket!=null&&ticket!==s.id)return;
  if(phase==='covering')await s.covered.promise;
  if(!valid(s))return;
  if(phase==='revealing')return s.done.promise;
  clearTimeout(s.holdTimer);clearTimeout(s.guard);clearTimeout(s.watchdog);
  frameBoard(s);
  mark('revealing');
  if(s.engine==='native'&&s.transition){
   s.release.resolve();
   try{
    await Promise.race([s.transition.ready,sleep(1500).then(()=>{throw Error('View transition ready timeout')})]);
    if(valid(s))layer.dataset.overlap='true';
    await Promise.race([s.transition.finished,sleep(1250)]);
    if(valid(s))s.transition.skipTransition?.();
   }catch{/* The browser may skip on visibility or viewport changes. */}
   end(s);return s.done.promise;
  }
  s.release.resolve();
  if(!reduced())await sleep(260);
  end(s);return s.done.promise;
 }
 async function swap(change,style='dissolve'){
  const id=await cover(false,style);
  try{return change();}finally{void reveal(id);}
 }
 // A mobile fullscreen/orientation change may occur during a fallback.
 window.addEventListener?.('resize',()=>{if(active&&!active.titleFrame&&active.engine==='fallback')frameBoard(active);});
 window.visualViewport?.addEventListener?.('resize',()=>{if(active&&!active.titleFrame&&active.engine==='fallback')frameBoard(active);});
 function fromBlack(){return cover(true,'dissolve').then(reveal);}
 window.ZZScreenFX=Object.freeze({cover,reveal,swap,fromBlack,busy:()=>phase!=='idle',phase:()=>phase,snapshotPlaying:()=>active?.engine==='native'&&phase==='revealing'&&layer.dataset.overlap==='true'});
})();
