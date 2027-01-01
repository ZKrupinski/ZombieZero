/* ZOMBIE ZERO v783: 9 frame-paced halftone feather wipes and tilted mascot mosaic. */
(()=>{'use strict';
 if(typeof document==='undefined'||!document.body)return;
 const root=document.documentElement;
 const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
 const layer=document.createElement('div');
 layer.id='zz-screen-wipe';layer.hidden=true;layer.setAttribute('aria-hidden','true');
 const art=document.createElement('div');art.id='zz-screen-wipe-art';layer.appendChild?.(art);
 document.body.appendChild(layer);

 // Pre-decode six immutable tilted face grids off the gameplay path.
 // Their 8x12 cells cover a 7x11 game board without repeating a full row.
 // One image layer, no per-face DOM or texture generation at runtime.
 const mosaics=[0,1,2,3,4,5],decodedMosaics=new Set(),mosaicImages=[];
 let lastMosaic=null,lastOffset='',mosaicSeed=(Date.now()^0x783e7a5)>>>0;
 function mosaicRandom(limit){
  // Isolate cosmetic randomization from the gameplay RNG.
  mosaicSeed=(Math.imul(mosaicSeed,1664525)+1013904223)>>>0;
  return Math.floor(mosaicSeed/4294967296*limit);
 }
 const directions=['iris','down','up','right','left','down-right','down-left','up-right','up-left'];
 let wipeBag=[],lastWipe='';
 function chooseWipe(){
  // A shuffled bag guarantees all 9 variants before another cycle, with
  // no repeat even at the boundary. A separate cosmetic RNG never touches Math.random.
  if(!wipeBag.length){
   wipeBag=directions.slice();
   for(let i=wipeBag.length-1;i>0;i--){const j=mosaicRandom(i+1);[wipeBag[i],wipeBag[j]]=[wipeBag[j],wipeBag[i]];}
   if(wipeBag[0]===lastWipe)[wipeBag[0],wipeBag[1]]=[wipeBag[1],wipeBag[0]];
  }
  const picked=wipeBag.shift();
  lastWipe=picked==='iris'&&window.CSS?.supports&&!window.CSS.supports('clip-path','polygon(evenodd, 0% 0%, 100% 0%, 100% 100%, 0% 100%)')?'down':picked;
  return lastWipe;
 }
 function mosaicSource(n){return n==='legacy'?'assets/ip/renewal-v2/transition/face-mosaic-0.webp?v=740-v754-illustrative':'assets/ip/renewal-v2/transition/face-mosaic-v783-'+n+'.webp?v=783';}
 if(typeof Image==='function')for(const n of ['legacy',...mosaics]){
  const img=new Image();mosaicImages.push(img);img.decoding='async';
  img.onload=()=>{const markReady=()=>{decodedMosaics.add(n);if(layer.dataset.mosaic===String(n))layer.dataset.mosaicReady='true';};
   if(typeof img.decode==='function')img.decode().then(markReady,markReady);else markReady();
  };
  img.src=mosaicSource(n);
 }
 function chooseMosaic(){
  const ready=mosaics.filter(n=>decodedMosaics.has(n)),pool=ready.length?ready:['legacy'];
  const different=pool.filter(n=>n!==lastMosaic),choices=different.length?different:pool;
  const n=choices[mosaicRandom(choices.length)];lastMosaic=n;
  layer.dataset.mosaic=String(n);layer.dataset.mosaicReady=String(decodedMosaics.has(n));
  const rows=n==='legacy'?8:12;
  let x=-mosaicRandom(8),y=-mosaicRandom(rows);
  if(x+','+y===lastOffset)y=(y-1)%rows;
  lastOffset=x+','+y;layer.dataset.mosaicOffset=lastOffset;
  layer.style?.setProperty('--zz-block-art','url("'+mosaicSource(n)+'")');
  layer.style?.setProperty('--zz-mosaic-rows',String(rows));
  layer.style?.setProperty('--zz-face-x',String(x));layer.style?.setProperty('--zz-face-y',String(y));
 }
 // Pixel-space construction keeps the radial aperture circular and all
 // diagonal fronts straight, regardless of phone/title/desktop aspect ratio.
 // Every endpoint pair has the same polygon topology for CSS interpolation.
 const vectors={down:[0,1],up:[0,-1],right:[1,0],left:[-1,0],'down-right':[1,1],'down-left':[-1,1],'up-right':[1,-1],'up-left':[-1,-1]};
 const angles={down:180,up:0,right:90,left:270,'down-right':135,'down-left':225,'up-right':45,'up-left':315};
 function edgeMode(){
  const css=window.CSS;
  // Registered progress interpolates in CSS; unsupported WebViews retain the
  // hard polygon animation. Standard mask compositing adds the halftone only
  // in the feather band, never on the fully opaque art.
  if(!css?.registerProperty||!css.supports?.('mask-image','linear-gradient(180deg, #000 calc(40% * 1.2 - 20%), transparent 40%)'))return 'hard';
  return css.supports('mask-composite','add, intersect')?'dots':'soft';
 }
 function applyWipe(s,w,h){
  layer.style?.setProperty('--zz-wipe-angle',(angles[s.wipe]??180)+'deg');
  layer.style?.setProperty('--zz-iris-center',s.irisX*100+'% '+s.irisY*100+'%');
  const point=(x,y)=>(x/w*100).toFixed(4)+'% '+(y/h*100).toFixed(4)+'%';
  const polygon=(pts,even=false)=>'polygon('+(even?'evenodd, ':'')+pts.map(p=>point(p[0],p[1])).join(', ')+')';
  const corners=[[0,0],[w,0],[w,h],[0,h]];
  let start,full,revealFull,revealEnd;
  if(s.wipe==='iris'){
   const cx=w*s.irisX,cy=h*s.irisY,segments=48;
   // Radius beyond every corner (including polygon chord error), so there
   // is zero visible mosaic at time zero. The inner loop shrinks to a point.
   const max=Math.max(...corners.map(([x,y])=>Math.hypot(x-cx,y-cy)))/Math.cos(Math.PI/segments)+2;
   const iris=r=>{
    const pts=[...corners,corners[0]];
    for(let i=0;i<=segments;i++){const a=2*Math.PI*(i%segments)/segments;pts.push([cx+r*Math.cos(a),cy+r*Math.sin(a)]);}
    return polygon(pts,true);
   };
   start=iris(max);full=iris(0);revealFull=full;revealEnd=start;
  }else{
   const [dx,dy]=vectors[s.wipe]||vectors.down;
   const line=(x,y)=>{
    const length=Math.hypot(x,y),nx=x/length,ny=y/length,tx=-ny,ty=nx;
    const n=corners.map(([px,py])=>nx*px+ny*py),t=corners.map(([px,py])=>tx*px+ty*py);
    const low=Math.min(...n)-2,high=Math.max(...n)+2,tl=Math.min(...t)-2,th=Math.max(...t)+2;
    const at=(projection,tangent)=>[nx*projection+tx*tangent,ny*projection+ty*tangent];
    const shape=edge=>polygon([at(low,tl),at(edge,tl),at(edge,th),at(low,th)]);
    return [shape(low),shape(high)];
   };
   [start,full]=line(dx,dy);
   [revealEnd,revealFull]=line(-dx,-dy);
  }
  for(const [k,v] of Object.entries({start,full,'reveal-full':revealFull,'reveal-end':revealEnd}))layer.style?.setProperty('--zz-wipe-'+k,v);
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
  const viewportWidth=window.visualViewport?.width||window.innerWidth||450;
  const viewportHeight=window.visualViewport?.height||window.innerHeight||710;
  if(s.titleFrame){applyWipe(s,viewportWidth,viewportHeight);return;}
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
  applyWipe(s,box.width,box.height);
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
 // Drive just the single compositor aperture from painted frames. A long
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
  const s=active={id:++serial,kind,titleFrame:titleFrame(),covered:deferred(),done:deferred(),watchdog:0,wipe:chooseWipe(),edge:edgeMode(),irisX:.46+mosaicRandom(9)/100,irisY:.44+mosaicRandom(13)/100};
  layer.dataset.wipe=s.wipe;layer.dataset.edge=s.edge;layer.dataset.transitionId=String(s.id);
  frameBoard(s);
  if(!reduced())chooseMosaic();
  layer.hidden=false;layer.dataset.instant=String(instant);layer.dataset.style=kind;layer.dataset.engine='compositor';delete layer.dataset.skip;mark('covering');
  if(root?.dataset)root.dataset.zzTransition=kind;
  if(instant||reduced()||document.hidden)commit(s);
  else animate(s,s.edge==='hard'?'zz-mosaic-cover':'zz-mosaic-cover-soft',COVER_MS,commit);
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
  else animate(s,s.edge==='hard'?'zz-mosaic-reveal':'zz-mosaic-reveal-soft',REVEAL_MS,end);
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
