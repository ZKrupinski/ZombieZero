/* ZOMBIE ZERO v782: board-framed live radial iris with randomized mascot-face veil. */
(()=>{'use strict';
 if(typeof document==='undefined'||!document.body)return;
 const root=document.documentElement;
 const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
 const layer=document.createElement('div');
 layer.id='zz-screen-wipe';layer.hidden=true;layer.setAttribute('aria-hidden','true');
 const art=document.createElement('div');art.id='zz-screen-wipe-art';layer.appendChild?.(art);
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
 // No browser snapshot or async update callback: the live outgoing scene
 // remains responsive to painting while the pre-decoded mosaic moves,
 // and the incoming scene is committed only behind the fully opaque veil.
 const COVER_MS=650,REVEAL_MS=780;
 let phase='idle',serial=0,active=null;
 const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
 function mark(next){phase=next;layer.dataset.phase=next;}
 function valid(s){return active===s;}
 function commit(s){if(!valid(s))return;mark('covered');s.covered.resolve(s.id);}
 function end(s){
  if(!valid(s))return;
  clearTimeout(s.watchdog);layer.hidden=true;
  if(root?.dataset){delete root.dataset.zzTransition;delete root.dataset.zzFrameScope;}
  mark('idle');active=null;s.done.resolve();
 }
 // Drive just the single compositor iris from painted frames. A long
 // render/decode stall must not consume most of the visible animation:
 // cap advancement at 70 ms per painted frame. No screen copies or
 // per-cell DOM work; background/reduced-motion routes remain instant.
 function animate(s,name,ms,finish){
  const running=art.getAnimations?.().find(a=>a.animationName===name);
  let settled=false,raf=0;
  const complete=()=>{if(settled)return;settled=true;clearTimeout(timer);if(raf&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(raf);if(valid(s))finish(s)};
  const canDrive=running&&typeof requestAnimationFrame==='function';
  const timer=setTimeout(complete,canDrive?Math.max(8000,ms*6):ms+100);
  if(canDrive){
   running.pause();running.currentTime=0;
   let last=null,elapsed=0;
   const step=now=>{
    if(settled||!valid(s))return;
    if(document.hidden){complete();return;}
    if(last!==null)elapsed=Math.min(ms,elapsed+Math.min(70,Math.max(0,now-last)));
    last=now;running.currentTime=elapsed;
    if(elapsed>=ms)complete();else raf=requestAnimationFrame(step);
   };
   raf=requestAnimationFrame(step);
  }else if(running)running.finished.then(complete,complete);
  else if(!art.getAnimations){clearTimeout(timer);setTimeout(complete,ms);}
 }
 function cover(instant=false,style='dissolve'){
  if(active&&(phase==='covering'||phase==='covered'))return active.covered.promise;
  if(active&&phase==='revealing')return active.done.promise.then(()=>cover(instant,style));
  const kind=styles.has(style)?style:'dissolve';
  const s=active={id:++serial,kind,titleFrame:titleFrame(),covered:deferred(),done:deferred(),watchdog:0};
  frameBoard(s);
  if(!reduced())chooseMosaic();
  layer.hidden=false;layer.dataset.instant=String(instant);layer.dataset.style=kind;layer.dataset.engine='compositor';delete layer.dataset.skip;mark('covering');
  if(root?.dataset)root.dataset.zzTransition=kind;
  if(instant||reduced()||document.hidden)commit(s);
  else animate(s,'zz-mosaic-cover',COVER_MS,commit);
  s.watchdog=setTimeout(()=>{if(valid(s))void reveal(s.id)},12000);
  return s.covered.promise;
 }
 // Give the incoming scene a real painted frame behind the closed iris.
 // In particular the first title/menu or canvas draw can be expensive.
 // Start the animation only after that draw, not while it is blocking paint.
 function readyPaint(){
  if(typeof requestAnimationFrame!=='function'||document.hidden)return Promise.resolve();
  return new Promise(resolve=>{
   let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(guard);resolve();};
   const guard=setTimeout(finish,2000);
   requestAnimationFrame(()=>requestAnimationFrame(finish));
  });
 }
 async function reveal(ticket){
  const s=active;if(!s||ticket!=null&&ticket!==s.id)return;
  if(phase==='covering')await s.covered.promise;
  if(!valid(s))return;
  if(phase==='revealing')return s.done.promise;
  clearTimeout(s.watchdog);
  // Logical reveal ticket lets the incoming game draw once while the
  // visible layer is still fully closed; input and simulation stay frozen.
  phase='revealing';
  if(reduced()||document.hidden){end(s);return s.done.promise;}
  await readyPaint();
  if(!valid(s))return;
  frameBoard(s);mark('revealing');
  if(document.hidden)end(s);
  else animate(s,'zz-mosaic-reveal',REVEAL_MS,end);
  return s.done.promise;
 }
 async function swap(change,style='dissolve'){
  const id=await cover(false,style);
  try{return change();}finally{void reveal(id);}
 }
 window.addEventListener?.('resize',()=>{if(active&&!active.titleFrame)frameBoard(active);});
 window.visualViewport?.addEventListener?.('resize',()=>{if(active&&!active.titleFrame)frameBoard(active);});
 function fromBlack(){return cover(true,'dissolve').then(reveal);}
 // Keep the compatibility method: there are no snapshot intervals now.
 window.ZZScreenFX=Object.freeze({cover,reveal,swap,fromBlack,busy:()=>phase!=='idle',phase:()=>phase,snapshotPlaying:()=>false,blocksGameplay:()=>phase!=='idle',revealTicket:()=>phase==='revealing'?(active?.id||0):0});
})();
