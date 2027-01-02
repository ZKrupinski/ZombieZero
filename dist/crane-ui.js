'use strict';
(()=>{
 const C=window.ZZCrane,G=window.ZZGarage,P=window.ZZProgression;
 if(!C||!G?.craneEnabled?.()||!P)return;
 const dialog=$('radio-dialog'),body=$('radio-body'),note=$('radio-note'),open=$('radio-open');
 const colors=['#8ad6a2','#6ec5ff','#e9a8ff','#ffcf60'],labels=['COMMON','RARE','EPIC','LEGEND'];
 const cache=new Map(),boundsCache=new Map(),zombieArt=new Map();
 const artRoot='assets/ui/crane-v539/';
 const machine={};
 for(const name of ['cabinet','wire','claw_hub','claw_left','claw_right']){
  const img=new Image();img.src=artRoot+name+'.png';machine[name]=img;
 }
 const glassMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 const glass=window.ZZCraneGlass?.make({document,Image,calm:()=>!!glassMotion?.matches});
 let glassMissUntil=0,glassWinUntil=0,glassPressAt=-Infinity;
 const loaded=img=>img&&img.complete&&img.naturalWidth>0;
 function art(id){
  if(zombieArt.has(id))return {img:zombieArt.get(id),atlas:false,row:0};
  const row=HEROES.findIndex(h=>h.id===id),h=HEROES[row],src=h?.art?.portrait||({mechanic:'assets/ip/wrench-mid-v261.webp?v=263',scarlet:'assets/ip/scarlet-portrait-v277.webp',luna:'assets/ip/luna-portrait.webp'})[id]||'assets/ip/hero-idle-v55.png';
  if(!cache.has(src)){const img=new Image();img.src=src;cache.set(src,img)}
  return {img:cache.get(src),atlas:src==='assets/ip/hero-idle-v55.png',row};
 }
 let craneAiming=false,craneMusicResultUntil=0;
 let coinTimer=0;let canvas,g,joy,releaseJoystick,dropBtn,refillBtn,resetBtn,nutCount,depthInput,tickets,collection,coinSlot,wallet,raf=0,lastTime=0,x=240,aim=240,move=0,anim=null,loading=false,nudgeAt=-Infinity,settleAt=0,swing={x:240,v:0,tilt:0,w:0};
 // Preserve the previous painter order for overlapping dolls at nearly equal Y.
 // Contact solver subpixel corrections must not reverse their front/back order.
 const DOLL_LAYER_HYSTERESIS=7;
 let dollLayerOrder=[],idleSettleAvailable=true;
 function stableDollLayers(bodies){
  const bySerial=new Map(bodies.map(d=>[d.serial,d])),known=new Set();
  const ordered=[];
  for(const serial of dollLayerOrder){const d=bySerial.get(serial);if(d){ordered.push(d);known.add(serial);}}
  const added=bodies.filter(d=>!known.has(d.serial)).sort((a,b)=>b.y-a.y||String(a.serial).localeCompare(String(b.serial)));
  for(const d of added){
   const i=ordered.findIndex(o=>d.y>o.y+DOLL_LAYER_HYSTERESIS);
   if(i<0)ordered.push(d);else ordered.splice(i,0,d);
  }
  // Adjacent insertion with a deadband is deterministic, unlike a fuzzy sort
  // comparator. A genuine change of depth still reorders the sprites.
  for(let i=1;i<ordered.length;i++){
   let j=i;
   while(j>0&&ordered[j].y>ordered[j-1].y+DOLL_LAYER_HYSTERESIS){
    [ordered[j-1],ordered[j]]=[ordered[j],ordered[j-1]];j--;
   }
  }
  dollLayerOrder=ordered.map(d=>d.serial);return ordered;
 }
 function takeIdleSettle(bodies,reflow=false){
  if(!idleSettleAvailable||!reflow&&!C.unsupported(bodies).length)return false;
  idleSettleAvailable=false;return true;
 }
 // Rare stock reacts once, after the pile is at rest. The original sprite
 // supplies the exact alpha silhouette; no separate star or vector decoration.
 const STOCK_REACTION_MS=540;
 let stockReaction=null;
 function clearStockReaction(){stockReaction=null;}
 function queueStockReaction(pile,now=performance.now()){
  const ids=new Set((pile?.bodies||[]).filter(d=>C.stockTier(d.id)>=2).map(d=>d.serial));
  stockReaction=ids.size?{ids,at:now+500}:null;
 }
 function updateStockReaction(now,busy){
  if(!stockReaction)return;
  if(busy){stockReaction.at=Math.max(stockReaction.at,now+180);return;}
  if(now>=stockReaction.at+STOCK_REACTION_MS)clearStockReaction();
 }
 function stockReactionPose(serial,now){
  if(!stockReaction?.ids.has(serial))return null;
  const t=(now-stockReaction.at)/STOCK_REACTION_MS;
  if(t<0||t>=1)return null;
  // One flash with a fast attack and soft decay. A brief rigid vibration
  // fades to the exact original pose, without changing the physical body.
  const flash=t<.15?t/.15:Math.pow(Math.max(0,1-(t-.15)/.70),1.5);
  const shake=t<.60?Math.sin(t/.60*Math.PI*6)*Math.pow(1-t/.60,1.5):0;
  return {flash,shake};
 }
 const codexBtn=document.createElement('button');codexBtn.id='claw-codex-open';codexBtn.type='button';codexBtn.innerHTML='<img src="assets/ui/crane-codex-v798/book.svg" alt="">';codexBtn.setAttribute('aria-label','Collection');
 dialog.querySelector('header').insertBefore(codexBtn,$('radio-close'));
 let codex=null;
 function showCodex(){
  if(!dialog.open||!window.ZZCraneCodex||!C.catalogReady()||!interruptIdle())return;
  releaseJoystick(false);
  codex??=window.ZZCraneCodex.create({C,P,heroes:HEROES,drawPortrait:drawCodexPortrait,onClose:()=>{if(dialog.open&&g){hud();draw();joy.focus({preventScroll:true});}}});
  codex.open();
 }
 codexBtn.onclick=showCodex;
 const data=()=>P.garage(),board=()=>data().crane,ready=()=>C.valid(board(),HEROES);
 let escapeNoticeUntil=0;
 const clamp=n=>Math.max(40,Math.min(C.MAX_X,n));
 function hasStock(){const p=C.stockPolicy(data(),HEROES);return !!(p.heroes.length||p.zombies.length||p.returning.length)}
 function init(){return ready()&&(!C.empty(board())||!hasStock())&&!C.needsStockRefresh(board(),data(),HEROES)||P.garageAction('crane-init',null,0)}
 const hasAimCredit=d=>d.craneCredits>0&&!d.craneReserved;
 function controlsPose(credits,coins,kind,reserved,empty){
  const grabbing=kind==='grab',blocked=grabbing||kind==='reset';
  const aimEnabled=!blocked&&!empty&&hasAimCredit({craneCredits:credits,craneReserved:reserved});
  return {button:grabbing?'held':aimEnabled?'ready':'dark',aimEnabled,
   insert:!blocked&&!reserved&&coins>0&&credits<999,
   guide:!blocked&&!reserved&&!empty&&credits===0&&coins>0};
 }
 const craneText=(source,...args)=>window.ZZShellLocale?.t(source,...args)??source.replace(/\{(\d+)\}/g,(m,i)=>args[i]??m);
 let craneNoteSource=null,craneNoteArgs=[];
 function setCraneNote(source,...args){craneNoteSource=source;craneNoteArgs=args;note.textContent=craneText(source,...args)}
 function localizeCabinet(){
  for(const [selector,source] of [['.crane-credit-panel>span','CREDIT'],['#claw-wallet-label','COINS'],['.arcade-meter>span','PRIZES'],['#claw-refill','REFILL'],['#claw-reset>span','RESET']]){
   const el=body.querySelector(selector);if(el)el.textContent=craneText(source);
  }
  for(const [selector,source] of [['#claw-canvas','Claw machine playfield'],['#claw-wallet','Uninserted coins'],['#claw-joystick','Move claw left or right'],['#claw-drop','Grab'],['#claw-reset','Reset pile, costs {0} nuts']]){
   const el=body.querySelector(selector);if(el)el.setAttribute('aria-label',craneText(source,C.RESET_COST));
  }
  const nuts=body.querySelector('#claw-nuts');
  if(nuts?.nextSibling)nuts.nextSibling.nodeValue=' / '+C.RESET_COST+' '+craneText('NUT');
 }
 if(typeof document!=='undefined')document.addEventListener?.('zz-language-change',()=>{if(!dialog.open||!g)return;localizeCabinet();hud();codex?.refresh();if(craneNoteSource)setCraneNote(craneNoteSource,...craneNoteArgs)});
 function hud(){
  const d=data(),credits=Number(d.craneCredits)||0,coins=Number(d.tickets)||0,credit=String(credits).padStart(3,'0');
  tickets.setAttribute('aria-label',craneText('Inserted credit: {0}',credit));
  for(let i=0;i<3;i++)tickets.children[i].style.backgroundPosition=(Number(credit[i])*100/9)+'% 50%';
  const pockets=String(coins);
  if(wallet.value!==pockets)wallet.value=pockets;
  wallet.closest('.crane-pocket').dataset.digits=String(pockets.length);
  collection.textContent=String(board()?.bodies?.length??0).padStart(2,'0');
  const valid=ready(),empty=!valid||C.empty(board()),stock=hasStock(),kind=anim?.command.kind;
  codexBtn.disabled=!window.ZZCraneCodex||!C.catalogReady()||kind==='grab'||kind==='reset';
  codexBtn.setAttribute('aria-label',window.ZZCraneCodex?.label('collection')||'Collection');
  const pose=controlsPose(credits,coins,kind,d.craneReserved,empty);
  coinSlot.disabled=!valid||!pose.insert||(!stock&&empty);
  coinSlot.setAttribute('aria-label',craneText('Insert one coin · {0} available',coins));
  coinSlot.dataset.guide=String(pose.guide);
  dropBtn.dataset.lamp=pose.button;
  dropBtn.disabled=!pose.aimEnabled;
  joy.setAttribute('aria-disabled',String(!pose.aimEnabled));
  if(!pose.aimEnabled)releaseJoystick(false);
  refillBtn.hidden=!empty||!!anim||!stock;refillBtn.disabled=!!anim||!stock;depthInput.disabled=!!anim;
  resetBtn.disabled=!!(anim&&kind!=='settle')||!valid||!stock||d.craneNuts<C.RESET_COST;nutCount.textContent=String(d.craneNuts||0);
 }
 // Reuse decoded tiles and physical masks for the entire game session.
 let preparation=null,chromePreparation=null;
 const chromeAssets=new Map();
 const buttonSocket='assets/ui/crane-v602/button_socket.png';
 const chromePaths=['assets/ui/crane-v557/arcade-room.webp','assets/ui/close-v203.webp','assets/ip/zombie-zero-bi-v75.png',
  ...['joy_socket','joy_shaft','joy_front','button_cap'].map(n=>'assets/ui/crane-v549/'+n+'.png'),
  buttonSocket,'assets/ui/crane-v551/kick-foot.png','assets/ui/crane-v599/coin-hand.png','assets/ui/crane-v599/front-mounts.webp',...['credit-panel','reset','coin-slot','digits','coin'].map(n=>'assets/ui/crane-v595/'+n+'.png')];
 async function decodeRequired(img){
  await img.decode();
  if(!loaded(img))throw Error('Crane image unavailable: '+img.src);
 }
 function prepareChrome(){
  if(chromePreparation)return chromePreparation;
  chromePreparation=(async()=>{
   for(const path of chromePaths){
    if(!chromeAssets.has(path)){const img=new Image();img.src=path;chromeAssets.set(path,img);}
   }
   await Promise.all([...Object.values(machine),...chromeAssets.values()].map(decodeRequired));
  })().catch(e=>{chromePreparation=null;for(const [path,img] of chromeAssets)if(!loaded(img))chromeAssets.delete(path);throw e;});
  return chromePreparation;
 }
 // Thirty-six approved front-facing modular dolls, including the canonical
 // mascot, red/gold cap colors and several different silhouettes/outfits.
 const mascotLooks=[
  [1,4,1,1],[2,1,19,1],[3,6,31,2],[4,9,22,1],[5,12,34,3],[12,15,2,5],
  [14,19,32,1],[17,20,13,6],[1,32,14,1],[3,5,15,1],[4,7,7,2],[5,10,25,1],
  [12,11,37,3],[14,14,6,1],[17,17,24,7],[2,18,36,1],[3,21,4,4],[4,23,20,1],
  [5,24,10,5],[12,27,40,1],[14,28,16,2],[17,30,17,1],[2,34,18,6],[1,35,8,8],
  [3,3,21,2],[4,8,33,1],[5,13,23,5],[12,16,35,1],[14,22,26,3],[17,25,38,1],
  [1,26,27,7],[2,29,39,1],[3,31,28,6],[4,33,29,1],[5,36,41,4],[12,2,42,1]
 ].map(([outfit,face,hair,skin])=>({outfit,face,hair,skin}));
 let mascotPreparation=null;
 function prepareMascots(){
  if(!window.ZZRenewalCatalog)return Promise.resolve();
  if(mascotPreparation)return mascotPreparation;
  mascotPreparation=(async()=>{
   const base=new URL('assets/ip/renewal-v2/walk/',location.href),src=name=>new URL(name+'?v=730-v754-illustrative',base).href;
   const response=await fetch(src('manifest.json'),{cache:'force-cache'});if(!response.ok)throw Error('Claw mascot manifest '+response.status);
   const manifest=await response.json(),outfitIds=[...new Set(mascotLooks.map(v=>v.outfit))];
   const renderer=await window.ZZRenewalCatalog.load({...manifest,outfit_ids:outfitIds},src,{outfitIds,maxBytes:1024*1024});
   const ready=[];
   for(let i=0;i<C.MASCOT_LOOK_COUNT;i++){
    const key=C.mascotLookKey(i),tile=document.createElement('canvas');tile.width=tile.height=manifest.cell;
    if(!renderer.draw(tile.getContext('2d'),mascotLooks[i],'front',0,0,0))throw Error('Claw mascot layer '+i);
    const bounds=spriteBounds(key,tile,false,0),mask=document.createElement('canvas');mask.width=mask.height=C.MASK;
    const q=mask.getContext('2d',{willReadFrequently:true}),scale=C.dollScale('z_green_zombie',bounds.w,bounds.h),dw=bounds.w*scale,dh=bounds.h*scale;
    q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.drawImage(tile,bounds.x,bounds.y,bounds.w,bounds.h,(C.MASK-dw)/2,(C.MASK-dh)/2,dw,dh);
    const rgba=q.getImageData(0,0,C.MASK,C.MASK).data,alpha=new Uint8Array(C.MASK*C.MASK);
    let covered=0;for(let j=0;j<alpha.length;j++){alpha[j]=rgba[j*4+3];if(alpha[j]>=100)covered++;}
    if(covered<20||covered>alpha.length*.9)throw Error('Claw mascot alpha '+i);
    ready.push({key,tile,alpha});
    if(i%4===3)await new Promise(resolve=>setTimeout(resolve,0));
   }
   // Atomic switch: no loading textures in the pile, and every silhouette
   // is registered before simulation begins. Only small composite cells remain.
   for(const {key,tile,alpha} of ready){C.registerMask(key,alpha);zombieArt.set(key,tile);}
   for(const spec of C.CATALOG_ADDITIONS.filter(z=>z.mascot)){
    const key=C.mascotLookKey(spec.mascot);C.aliasMask(spec.id,key);zombieArt.set(spec.id,zombieArt.get(key));
   }
   renderer.resetCaches?.();renderer.images={};
  })().catch(e=>{mascotPreparation=null;console.warn('Claw mascot renewal unavailable:',e);});
  return mascotPreparation;
 }
 // Use the exact approved first idle frame and normalize only once to the
 // existing base ID's physical doll size. No full enemy animation retention.
 let newDollPreparation=null,newDollSignature=null;
 function prepareNewDolls(){
  const api=window.ZZNewEnemySprites;
  if(!api)return Promise.resolve();
  const specs=C.plannedDollLooks(data(),HEROES),wanted=new Set(specs.map(s=>s.key)),signature=[...wanted].sort().join(',');
  if(newDollPreparation){
   if(newDollSignature===signature)return newDollPreparation;
   return newDollPreparation.then(()=>prepareNewDolls());
  }
  // Release only old new-enemy cosmetic tiles, not the approved 36 mascots,
  // existing prize identities, or any of the current saved board's looks.
  for(const key of zombieArt.keys())if(/@[EB][0-9]{2}$/.test(key)&&!wanted.has(key)){
   zombieArt.delete(key);boundsCache.delete(key);dollLight.delete(key);C.dropVariantMask(key);
  }
  const missing=specs.filter(s=>!zombieArt.has(s.key)||!C.masksReady([{id:s.key}]));
  if(!missing.length)return Promise.resolve();
  newDollSignature=signature;
  newDollPreparation=(async()=>{
   const byModel=new Map();
   for(const s of missing){const a=byModel.get(s.model)||[];a.push(s);byModel.set(s.model,a);}
   const prepared=[],deadline=performance.now()+6000,savedDeadline=performance.now()+10000;
   // Previously saved cabinet silhouettes are loaded first by the engine's
   // ordered plan, with their own bounded cold-load budget. At most one
   // decoded source atlas resident at a time; only tiny actual
   // idle-frame canvases remain when cabinet becomes visible.
   for(const [model,entries] of byModel){
    const spec=api.catalog[model];if(!spec?.files?.main)continue;
    const saved=entries.some(entry=>entry.saved);
    const remaining=(saved?savedDeadline:deadline)-performance.now();if(!saved&&remaining<=0)break;
    let img=new Image(),timer=0;
    try{
     img.src=spec.files.main;
     await Promise.race([img.decode(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Slow doll atlas '+model)),Math.min(saved?4500:2500,Math.max(saved?1200:0,remaining)));})]);
     if(img.naturalWidth!==spec.cell*8)throw Error('Wrong doll atlas '+model);
     const tile=document.createElement('canvas');tile.width=tile.height=spec.cell;
     tile.getContext('2d').drawImage(img,0,0,spec.cell,spec.cell,0,0,spec.cell,spec.cell);
     for(const entry of entries){
      const key=entry.key,b=spriteBounds(key,tile,false,0),c=document.createElement('canvas');c.width=c.height=C.MASK;
      const q=c.getContext('2d',{willReadFrequently:true}),scale=C.dollScale(entry.id,b.w,b.h),dw=b.w*scale,dh=b.h*scale;
      q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';
      q.drawImage(tile,b.x,b.y,b.w,b.h,(C.MASK-dw)/2,(C.MASK-dh)/2,dw,dh);
      const rgba=q.getImageData(0,0,C.MASK,C.MASK).data,alpha=new Uint8Array(C.MASK*C.MASK);
      let coverage=0;for(let j=0;j<alpha.length;j++){alpha[j]=rgba[j*4+3];if(alpha[j]>=100)coverage++;}
      if(coverage<20||coverage>alpha.length*.9)throw Error('Invalid doll alpha '+key);
      prepared.push({key,tile,alpha});
     }
    }catch(e){console.warn('Crane new cosmetic look unavailable:',model,e);for(const entry of entries)boundsCache.delete(entry.key);}
    finally{clearTimeout(timer);img.src='';img=null;}
    await new Promise(resolve=>setTimeout(resolve,0));
   }
   // All successfully decoded masks/tiles are committed synchronously before
   // physics starts. Missing optional looks never block the old cabinet.
   for(const {key,tile,alpha} of prepared){C.registerMask(key,alpha);zombieArt.set(key,tile);}
  })().finally(()=>{newDollPreparation=null;newDollSignature=null;});
  return newDollPreparation;
 }
 let catalogPreparation=null;
 function prepareCatalogModels(){
  if(catalogPreparation)return catalogPreparation;
  catalogPreparation=(async()=>{
   const img=new Image();img.src='assets/ui/crane-codex-v798/models.webp?v=798';await decodeRequired(img);
   if(img.naturalWidth!==1536||img.naturalHeight!==1280)throw Error('Invalid collection atlas');
   const ready=[];
   for(const [i,z] of C.CATALOG_ADDITIONS.filter(v=>v.model).entries()){
    const tile=document.createElement('canvas');tile.width=tile.height=256;
    tile.getContext('2d').drawImage(img,i%6*256,Math.floor(i/6)*256,256,256,0,0,256,256);
    const b=spriteBounds(z.id,tile,false,0),c=document.createElement('canvas');c.width=c.height=C.MASK;
    const q=c.getContext('2d',{willReadFrequently:true}),scale=C.dollScale(z.id,b.w,b.h),dw=b.w*scale,dh=b.h*scale;
    q.imageSmoothingQuality='high';q.drawImage(tile,b.x,b.y,b.w,b.h,(C.MASK-dw)/2,(C.MASK-dh)/2,dw,dh);
    const rgba=q.getImageData(0,0,C.MASK,C.MASK).data,alpha=new Uint8Array(C.MASK*C.MASK);
    let covered=0;for(let j=0;j<alpha.length;j++){alpha[j]=rgba[j*4+3];covered+=alpha[j]>=100;}
    if(covered<20||covered>alpha.length*.9)throw Error('Invalid collection mask '+z.id);
    ready.push({id:z.id,tile,alpha});
    if(i%4===3)await new Promise(r=>setTimeout(r,0));
   }
   for(const {id,tile,alpha} of ready){C.registerMask(id,alpha);zombieArt.set(id,tile);}
  })().catch(e=>{catalogPreparation=null;throw e;});
  return catalogPreparation;
 }
 const prepareAll=()=>{glass?.prepare();return Promise.all([prepareArt(),prepareChrome(),Promise.all([prepareMascots(),prepareCatalogModels()]).then(()=>{if(!C.catalogReady())throw Error('Collection assets incomplete');return prepareNewDolls();})]);};
 const roster=()=>[...HEROES,...C.ZOMBIES];
 function prepareArt(){
  if(C.masksReady(roster()))return Promise.resolve();
  if(preparation)return preparation;
  preparation=(async()=>{
   const tasks=[
    ...HEROES.filter(hero=>!C.masksReady([hero])).map(hero=>async()=>{
    const {img,atlas,row}=art(hero.id);
    if(!img.complete||!img.naturalWidth)await img.decode();
    if(!img.naturalWidth)throw Error('Character art unavailable: '+hero.id);
    const b=spriteBounds(hero.id,img,atlas,row),c=document.createElement('canvas');c.width=c.height=C.MASK;
    const q=c.getContext('2d',{willReadFrequently:true}),scale=C.ART/Math.max(b.w,b.h),dw=b.w*scale,dh=b.h*scale;
    q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';
    q.drawImage(img,b.x,b.y,b.w,b.h,(C.MASK-dw)/2,(C.MASK-dh)/2,dw,dh);
    const rgba=q.getImageData(0,0,C.MASK,C.MASK).data,alpha=new Uint8Array(C.MASK*C.MASK);
    for(let i=0;i<alpha.length;i++)alpha[i]=rgba[i*4+3];
    C.registerMask(hero.id,alpha);
    }),
    ...C.ZOMBIES.filter(z=>!zombieArt.has(z.id)||!C.masksReady([z])).map(z=>async()=>{
    const img=new Image();if(window.ZZLegacyIllustrative)await window.ZZLegacyIllustrative.decode(img,z.src);else{img.src=z.src;await img.decode();}
    const w=img.naturalWidth/z.cols,h=img.naturalHeight/z.rows;
    if(!Number.isInteger(w)||!Number.isInteger(h))throw Error('Invalid zombie atlas '+z.id);
    const tile=document.createElement('canvas');tile.width=w;tile.height=h;
    tile.getContext('2d').drawImage(img,0,0,w,h,0,0,w,h);
    const bounds=spriteBounds(z.id,tile,false,0),c=document.createElement('canvas');c.width=c.height=C.MASK;
    const q=c.getContext('2d',{willReadFrequently:true}),scale=C.dollScale(z.id,bounds.w,bounds.h),dw=bounds.w*scale,dh=bounds.h*scale;
    q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';
    q.drawImage(tile,bounds.x,bounds.y,bounds.w,bounds.h,(C.MASK-dw)/2,(C.MASK-dh)/2,dw,dh);
    const rgba=q.getImageData(0,0,C.MASK,C.MASK).data,alpha=new Uint8Array(C.MASK*C.MASK);
    for(let i=0;i<alpha.length;i++)alpha[i]=rgba[i*4+3];
    C.registerMask(z.id,alpha);
    zombieArt.set(z.id,tile);
    })
   ];
   // Bounded parallel decode: avoid serial network requests and memory spikes.
   let next=0;
   const workers=Array.from({length:Math.min(3,tasks.length)},async()=>{
    while(next<tasks.length){
     const task=tasks[next++];await task();
     // Yield between atlas scans so menu input and rendering can continue.
     await new Promise(resolve=>setTimeout(resolve,0));
    }
   });
   const outcomes=await Promise.allSettled(workers);
   const failure=outcomes.find(r=>r.status==='rejected');
   if(failure)throw failure.reason;
   if(!C.masksReady(roster()))throw Error('Silhouette preparation incomplete');
  })().finally(()=>{preparation=null});
  return preparation;
 }
 function warmCrane(){
  if(dialog.open||loading||!['menu','over'].includes(mode))return;
  Promise.all([prepareArt(),prepareChrome(),prepareMascots()]).catch(e=>console.warn('Crane prewarm:',e));
 }
 async function show(){
  if(!['menu','over'].includes(mode)||loading||dialog.open)return;
  const loader=window.ZZModeLoading;
  if(loader?.beginMenu&&!loader.beginMenu('claw'))return;
  window.ZZCraneMusicUnlock?.();loading=true;open.disabled=true;open.setAttribute('aria-busy','true');loader?.phase?.(34);
  try{
   await prepareAll();loader?.phase?.(67);
   if(!['menu','over'].includes(mode))return;
   if(data().craneReserved&&!P.garageAction('crane-cancel',null,0))throw Error('Credit recovery failed');
   if(!init()||!ready())throw Error('Crane board initialization failed');
   let arrivalRewards=[];
   if(board().sizeReflow||C.unsupported(board().bodies).length){
    if(!P.garageAction('crane-settle',{kind:'settle',x:240},0))throw Error('Crane initial settling failed');
    arrivalRewards=board().last?.rewards||[];
    if(arrivalRewards.length&&hasStock()&&(C.empty(board())||C.needsPreviewRefresh(board(),data(),HEROES)))init();
   }
  body.innerHTML='<div class="arcade-shell"><div class="arcade-marquee"><img class="crane-official-logo" src="assets/ip/zombie-zero-bi-v75.png" alt="ZOMBIE ZERO"></div><div class="claw-cabinet"><canvas id="claw-canvas" width="'+C.W+'" height="'+C.H+'" aria-label="Claw machine playfield"></canvas></div><div class="arcade-deck"><div class="crane-credit-panel"><span>CREDIT</span><div id="claw-tickets" role="status" aria-label="Inserted credit: 000"><i></i><i></i><i></i></div></div><button id="claw-coin-slot" class="arcade-slot" type="button" aria-label="Insert one coin"><span class="arcade-coin" aria-hidden="true"></span><img class="coin-guide" src="assets/ui/crane-v599/coin-hand.png" alt="" aria-hidden="true"></button><div class="crane-pocket" data-digits="1"><span id="claw-wallet-label">COINS</span><output id="claw-wallet" aria-label="Uninserted coins" aria-live="polite">0</output></div><div class="arcade-meter"><span>PRIZES</span><b id="claw-owned">00</b></div><div class="claw-control"><div id="claw-joystick" role="slider" tabindex="0" aria-label="Move claw left or right" aria-valuemin="-1" aria-valuemax="1" aria-valuenow="0"><img class="joy-base" src="assets/ui/crane-v549/joy_socket.png" alt=""><img class="joy-lever" src="assets/ui/crane-v549/joy_shaft.png" alt=""><img class="joy-front" src="assets/ui/crane-v549/joy_front.png" alt=""></div><button id="claw-drop" aria-label="Grab"><img class="grab-socket" src="'+buttonSocket+'" alt=""><img class="grab-cap" src="assets/ui/crane-v549/button_cap.png" alt=""><img class="grab-front" src="'+buttonSocket+'" alt="" aria-hidden="true"></button></div><input id="claw-depth" type="hidden" value="'+C.MAX_DEPTH+'"><button id="claw-refill" hidden>REFILL</button><button id="claw-reset" aria-label="Reset pile, costs 5 nuts"><span>RESET</span><small><b id="claw-nuts">0</b> / '+C.RESET_COST+' NUT</small></button></div><img class="crane-kick-foot" src="assets/ui/crane-v551/kick-foot.png" alt=""><div class="crane-reset-flash"></div><canvas class="crane-prize-pop" width="192" height="192" aria-hidden="true"></canvas></div>';

  // The kick overlay belongs to the gameplay-sized board, not the narrower clipped cabinet.
  body.appendChild(body.querySelector('.crane-kick-foot'));
  localizeCabinet();
  for(const img of body.querySelectorAll('img'))img.draggable=false;
  await Promise.all(Array.from(body.querySelectorAll('img'),decodeRequired));
  if(!['menu','over'].includes(mode))return;
  canvas=$('claw-canvas');g=canvas.getContext('2d');dropBtn=$('claw-drop');refillBtn=$('claw-refill');tickets=$('claw-tickets');collection=$('claw-owned');depthInput=$('claw-depth');resetBtn=$('claw-reset');nutCount=$('claw-nuts');resetBtn.onclick=resetPile;coinSlot=$('claw-coin-slot');wallet=$('claw-wallet');coinSlot.onclick=insertCoin;
  glassMissUntil=glassWinUntil=0;glassPressAt=-Infinity;glass?.reset(performance.now());
  x=aim=240;swing={x:240,v:0,tilt:0,w:0};move=0;anim=null;craneAiming=false;craneMusicResultUntil=0;lastTime=0;nudgeAt=-Infinity;settleAt=performance.now()+350;dollLayerOrder=[];idleSettleAvailable=true;
  note.setAttribute('role','status');note.setAttribute('aria-live','polite');setCraneNote(ready()?'READY':'SAVE ERROR');
  for(const h of HEROES)art(h.id);
  joy=$('claw-joystick');
  const lever=joy.querySelector('.joy-lever');
  const paintSteering=value=>{
   joy.setAttribute('aria-valuenow',String(Math.round(value)));
   lever.style.transform='rotate('+value*23+'deg)';
  };
  let pointer=null;
  releaseJoystick=(audible=true)=>{
   const id=pointer;pointer=null;
   if(audible&&move)window.ZZCraneAudioEvent?.('joyRelease');
   move=0;paintSteering(0);
   if(id!==null&&joy.hasPointerCapture?.(id))joy.releasePointerCapture?.(id);
  };
  const joyRelease=e=>{if(e.pointerId===pointer)releaseJoystick()};
  function joyPoint(e){
   if(!hasAimCredit(data())||['grab','reset'].includes(anim?.command.kind))return;
   const r=joy.getBoundingClientRect(),v=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width*.35)));
   const oldDir=Math.sign(move);move=Math.abs(v)<.12?0:v;if(Math.sign(move)!==oldDir&&move)window.ZZCraneAudioEvent?.('joyStep');if(move&&!craneAiming){craneAiming=true;window.ZZCraneMusic?.({phase:'aim',event:'begin'});}
   paintSteering(move);
  }
  joy.addEventListener('pointerdown',e=>{if(pointer!==null||!hasAimCredit(data())||!interruptIdle())return;window.ZZCraneAudioEvent?.('joystick');e.preventDefault();pointer=e.pointerId;joy.setPointerCapture?.(e.pointerId);joyPoint(e);});
  joy.addEventListener('pointermove',e=>{if(e.pointerId===pointer&&joy.hasPointerCapture?.(e.pointerId))joyPoint(e)});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])joy.addEventListener(event,joyRelease);
  joy.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();e.stopPropagation();if(!hasAimCredit(data())||!interruptIdle())return;move=e.code==='ArrowLeft'?-1:1;if(!craneAiming){craneAiming=true;window.ZZCraneMusic?.({phase:'aim',event:'begin'});}paintSteering(move)}});
  joy.addEventListener('keyup',e=>{if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();e.stopPropagation();releaseJoystick()}});
  joy.addEventListener('blur',()=>releaseJoystick());
  dropBtn.addEventListener('pointerdown',e=>{if(e.button!==0||dropBtn.disabled)return;e.preventDefault();drop();});dropBtn.onclick=e=>{if(e.detail===0)drop();};refillBtn.onclick=()=>{if(anim)return;const ok=init();setCraneNote(ok?'NEW PILE':'SAVE ERROR');if(ok){dollLayerOrder=[];idleSettleAvailable=true;queueStockReaction(board());}hud()};
  hud();draw();
  window.ZZCareer?.clawStatus(data(),arrivalRewards);
  // The first complete canvas frame and all visible bitmap assets exist before opening.
  if(loader?.finish)await loader.finish();
  if(!['menu','over'].includes(mode))return;
  dialog.showModal();if(arrivalRewards.length){for(const reward of arrivalRewards)showPrize(reward.id,reward.look);renderHeroes();}window.ZZCraneMusic?.({active:true,phase:'idle'});dialog.scrollTop=0;joy.focus({preventScroll:true});queueStockReaction(board());
  nudgeAt=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
  }catch(e){console.error('Crane opening failed:',e);setCraneNote('LOAD ERROR');}
  finally{loader?.endMenu?.('claw');void window.ZZScreenFX?.reveal?.();loading=false;open.disabled=false;open.removeAttribute('aria-busy');}
 }
 function saveAnimation(a,interrupt=false){
  if(!a.session.prepare(interrupt))return false;
  if(!P.garageAction(a.action,a.command,0)){if(a.action==='crane-grab')P.garageAction('crane-cancel',null,0);setCraneNote('SAVE ERROR');return false;}
  a.result=board().last;
  if(a.result.kind==='grab'||a.result.rewards.length)window.ZZCareer?.clawStatus(data(),a.result.rewards);
  return true;
 }
 function interruptIdle(){
  if(!anim)return true;
  if(['grab','reset'].includes(anim.command.kind))return false;
  if(anim.session.frames.length){
   if(!saveAnimation(anim,true))return false;
   const rewards=anim.result?.rewards||[];
   if(rewards.length){for(const reward of rewards.slice(anim.shownPrizes||0))showPrize(reward.id,reward.look);renderHeroes();}
  }
  anim=null;return true;
 }
 function execute(action,command){
  if(anim||!ready()||C.empty(board()))return;
  if(action==='crane-kick'&&board().kicks<=0)return;
  if(action==='crane-grab'){
   if(!P.garageAction('crane-reserve',null,0)){creditDenied();return;}
   glassPressAt=performance.now();glassMissUntil=glassWinUntil=0;clearStockReaction();escapeNoticeUntil=0;craneAiming=false;craneMusicResultUntil=0;window.ZZCraneMusic?.({phase:'down',event:'begin'});nudgeAt=-Infinity;
   try{navigator.vibrate?.(18)}catch{}
   try{window.ZZCraneAudioEvent?.('button')}catch{}

  }
  // Return to the browser immediately. Never calculate a full attempt on input.
  const session=C.startSimulation(board(),command);
  anim={t:0,session,command,action,result:null};move=0;setCraneNote(command.kind==='settle'?'SETTLING...':command.kind==='wiggle'?'ALIVE!':command.kind==='kick'?'SHAKE!':'GRABBING...');hud();
 }
 function resetPile(){if(!ready()||!hasStock()||data().craneNuts<C.RESET_COST||!interruptIdle())return;craneAiming=false;craneMusicResultUntil=0;window.ZZCraneMusic?.({phase:'reset',event:'begin'});clearStockReaction();nudgeAt=-Infinity;move=0;const command=C.resetCommand(data(),HEROES,43);anim={t:0,session:C.startSimulation(board(),command),command,action:'crane-reset',result:null,impact:false};setCraneNote('RESET');hud();}
 function creditDenied(){
  const panel=body.querySelector('.crane-credit-panel');panel.classList.remove('credit-denied');void panel.offsetWidth;panel.classList.add('credit-denied');
  window.ZZCraneAudioEvent?.('noCredit');setCraneNote('INSERT COIN');
 }
 function insertCoin(){
  if(!ready()||!interruptIdle()||!P.garageAction('crane-insert',null,0)){creditDenied();return;}
  coinSlot.classList.remove('coin-drop');void coinSlot.offsetWidth;coinSlot.classList.add('coin-drop');
  clearTimeout(coinTimer);coinTimer=setTimeout(()=>coinSlot.classList.remove('coin-drop'),650);
  window.ZZCraneAudioEvent?.('coin');setCraneNote('CREDIT +1');hud();
 }
 function drop(){if(!hasAimCredit(data())||!ready()||C.empty(board())||!interruptIdle())return;const p=C.suspendedPose(swing);execute('crane-grab',{kind:'grab',x:p.x,rail:x,pivotX:swing.x,swingV:swing.v,swingW:swing.w,tilt:swing.tilt,depth:Number(depthInput.value)})}
 function rect(x,y,w,h,r,color){g.fillStyle=color;g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);g.fill()}
 function poly(points,color){g.fillStyle=color;g.beginPath();g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);g.closePath();g.fill()}
 function drawCodexPortrait(id,canvas,hidden=false){
  const key=id==='z_green_zombie'?C.mascotLookKey(0):id;
  const {img,atlas,row}=art(key),ctx=canvas.getContext('2d');
  if(!img||!(img.width||img.naturalWidth))return false;
  const b=spriteBounds(key,img,atlas,row),scale=Math.min(canvas.width/b.w,canvas.height/b.h)*.94,w=b.w*scale,h=b.h*scale;
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingQuality='high';ctx.drawImage(img,b.x,b.y,b.w,b.h,(canvas.width-w)/2,(canvas.height-h)/2,w,h);
  if(hidden){ctx.globalCompositeOperation='source-in';ctx.fillStyle='#758398';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalCompositeOperation='source-over';}return true;
 }
 function spriteBounds(id,img,atlas,row){
  if(boundsCache.has(id))return boundsCache.get(id);
  const sx=0,sy=atlas?row*192:0,sw=atlas?192:(img.naturalWidth||img.width),sh=atlas?192:(img.naturalHeight||img.height);
  let result={x:sx,y:sy,w:sw,h:sh};
  try{
   const c=document.createElement('canvas');c.width=sw;c.height=sh;
   const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(img,sx,sy,sw,sh,0,0,sw,sh);
   const p=q.getImageData(0,0,sw,sh).data;let l=sw,r=-1,t=sh,b=-1;
   for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){if(p[(y*sw+x)*4+3]>=100){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}}
   if(r>=l&&b>=t){l=Math.max(0,l-1);t=Math.max(0,t-1);r=Math.min(sw-1,r+1);b=Math.min(sh-1,b+1);result={x:sx+l,y:sy+t,w:r-l+1,h:b-t+1}}
  }catch{}
  boundsCache.set(id,result);return result;
 }
 // A neutral cabinet fill is baked once per tile, never a filter on the
 // playfield or a lighting pass that alters silhouettes/physics masks.
 const dollLight=new Map();
 function litDoll(id,img,b){
  if(dollLight.has(id))return dollLight.get(id);
  const tile=document.createElement('canvas'),scale=Math.min(1,192/Math.max(b.w,b.h));
  tile.width=Math.max(1,Math.round(b.w*scale));tile.height=Math.max(1,Math.round(b.h*scale));
  const ctx=tile.getContext('2d');if(!ctx)return null;
  if(typeof ctx.filter==='string')ctx.filter='brightness(1.105) saturate(1.045)';
  ctx.drawImage(img,b.x,b.y,b.w,b.h,0,0,tile.width,tile.height);
  dollLight.set(id,tile);return tile;
 }
 function doll(d,p,top=false){
  const visual=C.visualKey(d.id,d.serial),{img,atlas,row}=art(visual),s=C.dollSize(d.id);g.save();g.translate(p.x,p.y);g.rotate((d.a||0)+(d.wriggle||0)*.22);
  // One short, synchronized visual flinch on opening and after a confirmed prize.
  // Rigid render-only movement: never squash or stretch the original sprite.
  const reaction=!anim?stockReactionPose(d.serial,lastTime):null;
  if(reaction){g.translate(reaction.shake*s*.065,-Math.abs(reaction.shake)*s*.035);g.rotate(reaction.shake*.10);}
  const u=(lastTime-nudgeAt)/320;
  if(!anim&&u>=0&&u<1){const seed=Array.from(String(d.serial)).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,17),dir=seed%2?1:-1;
   const pulse=Math.sin(Math.PI*u)*(1-u),rock=Math.sin(2*Math.PI*u)*(1-u);
   g.translate(dir*s*.035*rock,-s*.045*pulse);g.translate(0,s*.38);g.rotate(dir*.07*rock);g.translate(0,-s*.38);
  }
  if((img.complete&&img.naturalWidth)||zombieArt.has(visual)){
   const b=spriteBounds(visual,img,atlas,row),scale=C.dollScale(d.id,b.w,b.h),dw=b.w*scale,dh=b.h*scale;
   // Keep original painted silhouette; normalized visible bounds remove unequal transparent padding.
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
   g.shadowColor='rgba(5,11,19,.32)';g.shadowBlur=2;g.shadowOffsetY=2;
   const tile=litDoll(visual,img,b);
   if(tile)g.drawImage(tile,-dw/2,-dh/2,dw,dh);
   else g.drawImage(img,b.x,b.y,b.w,b.h,-dw/2,-dh/2,dw,dh);
   if(reaction&&reaction.flash>.01){
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha=reaction.flash*.78;
    g.shadowColor='rgba(255,223,128,.95)';g.shadowBlur=12;g.shadowOffsetX=0;g.shadowOffsetY=0;
    g.drawImage(img,b.x,b.y,b.w,b.h,-dw/2,-dh/2,dw,dh);
    g.restore();
   }
  }else{rect(-31,-26,62,52,8,'#33465f');g.fillStyle='#b9cce0';g.font='bold 10px Arial';g.textAlign='center';g.fillText(d.id.toUpperCase(),0,4)}
  g.restore();
 }
 function claw(c){
  const {x:cx,y:cy}=c;
  const rail=c.rail??cx,angle=c.tilt||0,slack=c.slack||0;
  const end=C.attachment(c),ex=end.x,ey=end.y;
  if(['wire','claw_hub','claw_left','claw_right'].every(k=>loaded(machine[k]))){
   const vx=ex-rail,vy=ey-29,len=Math.hypot(vx,vy);
   if(len>0){
    const extra=Math.max(0,Math.min(12,slack)),wire=machine.wire;
    if(extra<.08){g.save();g.translate(rail,29);g.rotate(Math.atan2(-vx,vy));g.drawImage(wire,-4,0,8,len);g.restore();}
    else{
     // One shallow continuous bow, with a side fixed for the entire grab.
     const bend=extra*.85*(c.ropeSide??1),nx=-vy/len,ny=vx/len;
     const point=t=>({x:rail+vx*t+nx*bend*Math.sin(Math.PI*t),y:29+vy*t+ny*bend*Math.sin(Math.PI*t)});
     const count=14;
     for(let i=0;i<count;i++){const a=point(i/count),b=point((i+1)/count),dx=b.x-a.x,dy=b.y-a.y,seg=Math.hypot(dx,dy);g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(-dx,dy));g.drawImage(wire,0,wire.naturalHeight*i/count,wire.naturalWidth,wire.naturalHeight/count,-4,0,8,seg+.5);g.restore();}
    }
   }
   for(const sign of [-1,1]){
    const f=C.finger(c,sign),p=f[0],q=f.at(-1),img=machine[sign<0?'claw_left':'claw_right'];
    const sx=sign<0?img.naturalWidth-18:18,sy=20,tx=sign<0?img.naturalWidth-61:61,ty=155;
    const k=Math.hypot(q.x-p.x,q.y-p.y)/Math.hypot(tx-sx,ty-sy);
    g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(q.y-p.y,q.x-p.x)-Math.atan2(ty-sy,tx-sx));
    g.scale(k,k);g.drawImage(img,-sx,-sy);g.globalCompositeOperation='lighter';g.globalAlpha=.035+.065*Math.pow(.5+.5*Math.cos(angle*3+sign*(c.gap||16)*.11),3);g.drawImage(img,-sx,-sy);g.restore();
   }
   g.save();g.translate(cx,cy);g.rotate(angle);g.drawImage(machine.claw_hub,-14,-23,28,30);g.restore();
   return;
  }
  const dx=ex-rail,bend=Math.max(0,Math.min(12,slack))*.85*(c.ropeSide??1);
  g.strokeStyle='#a8c0cc';g.lineWidth=2.5;g.beginPath();g.moveTo(rail,29);
  g.bezierCurveTo(rail+dx/3-bend,29+(ey-29)/3,rail+dx*2/3-bend,29+(ey-29)*2/3,ex,ey);g.stroke();
  rect(rail-9,25,18,8,3,'#668396');
  // Each jaw is one rigid curved piece, with no mid-finger hinges.
  for(const sign of [-1,1]){
   const f=C.finger(c,sign),left=[],right=[];
   for(let i=0;i<f.length;i++){
    const a=f[Math.max(0,i-1)],b=f[Math.min(f.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
    left.push([f[i].x+nx*f[i].r,f[i].y+ny*f[i].r]);right.push([f[i].x-nx*f[i].r,f[i].y-ny*f[i].r]);
   }
   const p=f.at(-1),q=f.at(-2),len=Math.hypot(p.x-q.x,p.y-q.y)||1;
   const tip=[p.x+(p.x-q.x)/len*p.r,p.y+(p.y-q.y)/len*p.r];
   const metal=g.createLinearGradient(cx-36,cy,cx+36,cy+42);metal.addColorStop(0,'#70889c');metal.addColorStop(.4,'#e5f1f7');metal.addColorStop(.65,'#b1c9d8');metal.addColorStop(1,'#5d778c');
   poly([...left,tip,...right.reverse()],metal);
   g.strokeStyle='#e8f4f8';g.lineWidth=1.3;g.beginPath();g.moveTo(f[0].x,f[0].y);for(const v of f.slice(1))g.lineTo(v.x,v.y);g.stroke();
  }
  g.save();g.translate(cx,cy);g.rotate(angle);rect(-15,-17,30,20,5,'#506678');rect(-11,-15,22,6,2,'#d5e5ec');g.restore();
 }
 // Interpolate physical poses, never tween a captured doll back to its origin.
 function sampleFrame(frames,index){
  if(!frames.length)return null;
  const i=Math.min(frames.length-1,Math.max(0,Math.floor(index))),a=frames[i],b=frames[Math.min(i+1,frames.length-1)],t=Math.max(0,Math.min(1,index-i));
  if(a===b)return a;
  const lerp=(x,y)=>x+(y-x)*t;
  const claw={...a.claw};
  for(const k of ['x','y','tilt','rail','gap','leftGap','rightGap','slack'])if(Number.isFinite(a.claw[k])&&Number.isFinite(b.claw[k]))claw[k]=lerp(a.claw[k],b.claw[k]);
  // Smooth only tiny contact chatter (not normal descent, swing or release).
  if(!a.claw.active&&!b.claw.active&&(a.claw.contactLeft||a.claw.contactRight)&&(b.claw.contactLeft||b.claw.contactRight)){
   const p=frames[Math.max(0,i-1)].claw,n=frames[Math.min(frames.length-1,i+2)].claw;
   if(!p.active&&!n.active){
    for(const [k,limit] of [['x',1.2],['y',1.5],['tilt',.035]]){
     if(![p[k],a.claw[k],b.claw[k],n[k]].every(Number.isFinite))continue;
     const smooth=lerp((p[k]+2*a.claw[k]+b.claw[k])*.25,(a.claw[k]+2*b.claw[k]+n[k])*.25);
     claw[k]+=Math.max(-limit,Math.min(limit,smooth-claw[k]));
    }
   }
  }
  const map=new Map(b.bodies.map(d=>[d.serial,d]));
  const bodies=a.bodies.map(d=>{const e=map.get(d.serial);return e&&Math.abs(e.y-d.y)<200?{...d,x:lerp(d.x,e.x),y:lerp(d.y,e.y),a:lerp(d.a,e.a)}:d});
  return {claw,bodies,prizes:a.prizes||[],prizeLooks:a.prizeLooks||[],shake:lerp(a.shake||0,b.shake||0)};
 }
 const PRIZE_HOLD_MS=1750,prizeQueue=[];
 let prizeTimer=0,prizeGlowAt=-Infinity;
 const prizeScale=id=>C.dollSize(id)/C.ART;
 function clearPrizes(){
  clearTimeout(prizeTimer);prizeTimer=0;prizeQueue.length=0;
  body.querySelector('.crane-prize-pop')?.classList.remove('prize-visible');
 }
 function showPrize(id,look=id){prizeGlowAt=performance.now();glassWinUntil=prizeGlowAt+1720;glassMissUntil=0;window.ZZCraneAudioEvent?.('prize');if(prizeGlowAt>=craneMusicResultUntil){craneMusicResultUntil=prizeGlowAt+1250;window.ZZCraneMusic?.({phase:'idle',event:'win'});}prizeQueue.push({id,look});if(!prizeTimer)nextPrize();}
 function nextPrize(){
  const pop=body.querySelector('.crane-prize-pop');
  if(!pop||!dialog.open){clearPrizes();return;}
  if(!prizeQueue.length){pop.classList.remove('prize-visible');prizeTimer=0;return;}
  const {id,look}=prizeQueue.shift(),visual=zombieArt.has(look)?look:id,{img,atlas,row}=art(visual);
  if(!((img.complete&&img.naturalWidth)||zombieArt.has(visual))){nextPrize();return;}
  // Preserve the physical doll proportions, including the wide-doll chute limit.
  const b=spriteBounds(visual,img,atlas,row),q=pop.getContext('2d'),s=150*prizeScale(id)/C.dollSize(id)*C.dollScale(id,b.w,b.h),dw=b.w*s,dh=b.h*s;
  q.clearRect(0,0,192,192);q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';q.drawImage(img,b.x,b.y,b.w,b.h,(192-dw)/2,(192-dh)/2,dw,dh);
  pop.classList.remove('prize-visible');void pop.offsetWidth;pop.classList.add('prize-visible');
  prizeTimer=setTimeout(()=>{prizeTimer=0;pop.classList.remove('prize-visible');nextPrize();},PRIZE_HOLD_MS);
 }
 function resetFX(){
  const shell=body.querySelector('.arcade-shell'),foot=body.querySelector('.crane-kick-foot'),flash=body.querySelector('.crane-reset-flash');if(!shell||!foot||!flash)return;
  if(anim?.command.kind!=='reset'){shell.style.transform='';foot.style.opacity='0';flash.style.opacity='0';return;}
  const t=anim.t,hit=t-.20;
  const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
  let tx,ty,angle,scale;
  // Swing upward from below the frame around the ankle, rather than sliding in sideways.
  if(t<.20){const u=Math.min(1,t/.20),p=u*u;tx=0;ty=112*(1-p);angle=64-72*p;scale=.94+.06*p;}
  // Hold the toe against the lower cabinet through three distinct impact pulses.
  else if(t<.50){tx=0;ty=0;angle=-8;scale=1;}
  else if(t<.62){const p=smooth((t-.50)/.12);tx=0;ty=9*p;angle=-8+14*p;scale=1-.025*p;}
  else{const p=smooth((t-.62)/.28);tx=0;ty=9+103*p;angle=6+58*p;scale=.975-.035*p;}
  let pulse=0,shake=0;
  for(const [delay,strength] of [[0,1],[.115,.82],[.23,.65]]){
   const elapsed=hit-delay;
   if(elapsed>=0&&elapsed<.090)pulse=Math.max(pulse,strength*Math.pow(1-elapsed/.090,.65));
   if(elapsed>=0&&elapsed<.14)shake+=strength*16*Math.pow(1-elapsed/.14,1.4);
  }
  const sx=Math.sin(hit*103)*shake,sy=Math.cos(hit*87)*shake*.66;
  shell.style.transform='translate('+sx+'px,'+sy+'px)';
  // The leg stays planted at the cabinet while the cabinet shudders underneath.
  foot.style.opacity=t<.90?'1':'0';foot.style.transform='translate('+tx+'%,'+ty+'%) translate(0px,'+(sy*.70)+'px) rotate('+angle+'deg) scale('+scale+')';
  flash.style.opacity=String(.80*pulse);
  if(hit>=0&&!anim.impact){anim.impact=true;try{navigator.vibrate?.([55,48,45,55,65])}catch{}try{window.ZZCraneAudioEvent?.('kick')}catch{}}
 }
 let audioPrevious=null,audioBodies=new Map(),audioStamp=0;
 function craneAudio(c,bodies){
  const now=performance.now(),dt=Math.max(.008,Math.min(.12,(now-audioStamp)/1000)),prev=audioPrevious;
  const phase=anim?.command.kind==='grab'?(c.phase||'down'):'idle',busy=phase!=='idle'&&!c.missRecovery;
  const rail=c.rail??c.x,dx=prev?Math.abs(rail-prev.rail)/dt:0,dy=prev?Math.abs(c.y-prev.y)/dt:0;
  const load=c.heldId?C.material(c.heldId).mass:0,stalled=phase==='close'&&(c.leftBlocked||c.rightBlocked);
  const jawTravel=prev?Math.max(Math.abs((c.leftGap??c.gap??16)-prev.leftGap),Math.abs((c.rightGap??c.gap??16)-prev.rightGap))/dt:0;
  const motion=busy?(phase==='close'?Math.max(stalled?.12:0,Math.min(.85,jawTravel/55)):phase==='release'?Math.min(1,jawTravel/100):phase==='fall'?0:Math.min(1,Math.max(dx,dy)/250)):Math.min(1,Math.abs(move));
  window.ZZCraneMotor?.({motion,load,phase,stalled:!!stalled});
  if(prev){
   const event=(key,strength=1)=>window.ZZCraneAudioEvent?.(key,strength);
   if(c.pileTouched&&!prev.touched&&(phase==='down'||phase==='close'))event('contact');
   if(phase!==prev.phase){if(phase==='down')event('downStart');else if(phase==='close')event('jawStart');else if(phase==='lift'&&!(c.slack>1))event('liftStart');}
   if(stalled&&!prev.stalled)event('stall');
   if(prev.slack>1&&!(c.slack>1)&&phase==='lift')event('tension');
   if(c.dropped&&c.dropped!==prev.dropped){event('slip',c.previewEscape?1.3:1);if(c.previewEscape)escapeNoticeUntil=now+2200;}
   if((prev.motion>.15&&motion<.05&&['idle','carry','lift','emptyReturn'].includes(prev.phase))||(prev.phase!==phase&&phase==='idle'&&prev.phase!=='idle'&&prev.motion>.10))event('brake');
   if(phase==='release'&&prev.phase!==phase)event('release');
   if(!c.missRecovery){let strength=0;
    for(const b of bodies){const old=audioBodies.get(b.serial);if(!old)continue;const vy=(b.y-old.y)/dt;if(old.vy>95&&vy<old.vy*.4&&b.y>180)strength=Math.max(strength,Math.min(1,old.vy/390)*C.material(b.id).mass);}
    if(strength>.23)event('land',strength);
   }
  }
  const next=new Map();for(const b of bodies){const old=audioBodies.get(b.serial);next.set(b.serial,{y:b.y,vy:old?(b.y-old.y)/dt:0});}audioBodies=next;
  audioPrevious={rail,y:c.y,phase,motion,stalled,touched:c.pileTouched,slack:c.slack||0,dropped:c.dropped,leftGap:c.leftGap??c.gap??16,rightGap:c.rightGap??c.gap??16};audioStamp=now;
 }
 function craneMusicPhase(c){
  if(anim?.command.kind==='reset')return 'reset';
  if(anim?.command.kind==='grab'){const p=c.phase||'down';return p==='down'||p==='close'?'down':p==='emptyReturn'?'idle':'carry';}
  return craneAiming?'aim':'idle';
 }
 function draw(){
  resetFX();
  g.clearRect(0,0,C.W,C.H);
  const frames=anim?.session.frames||[],frame=sampleFrame(frames,(anim?.t||0)*40);
  if(anim&&frame?.prizes?.length>(anim.shownPrizes||0)){for(let i=anim.shownPrizes||0;i<frame.prizes.length;i++)showPrize(frame.prizes[i],frame.prizeLooks?.[i]);anim.shownPrizes=frame.prizes.length;}
  const bodies=frame?.bodies||board()?.bodies||[],c=frame?.claw||{...C.suspendedPose(swing),rail:x,gap:C.CLOSED_GAP};
  g.save();g.translate(frame?.shake||0,0);
  const W=C.W,H=C.H,F=C.FLOOR,R=C.RIGHT;
  if(loaded(machine.cabinet)){
   // Clean upper glass bitmap forms the playable chamber, without baking any prize into the physical pile.
   const im=machine.cabinet,iw=im.naturalWidth,ih=im.naturalHeight;
   g.drawImage(im,iw*.088,ih*.183,iw*.824,ih*.245,0,0,W,H);
   // Bitmap metal floor and recessed prize opening, matched to the engine's LEFT boundary.
   g.drawImage(im,iw*.393,ih*.631,iw*.51,ih*.022,C.LEFT,F,W-C.LEFT,H-F);
   g.drawImage(im,iw*.079,ih*.577,iw*.286,ih*.072,0,F-12,C.LEFT,H-F+12);
  }else{
  const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#173f65');bg.addColorStop(.46,'#316d8d');bg.addColorStop(1,'#11273f');g.fillStyle=bg;g.fillRect(0,0,W,H);
  // Illuminated rear wall, brushed cabinet rails, glass and collection chute.
  for(let j=50;j<F;j+=64){g.strokeStyle='#a9eaff12';g.lineWidth=1;g.beginPath();g.moveTo(18,j);g.lineTo(W-18,j);g.stroke()}
  for(let j=50;j<W-20;j+=64){g.strokeStyle='#a9eaff0a';g.beginPath();g.moveTo(j,32);g.lineTo(j,F);g.stroke()}
  poly([[7,34],[23,51],[23,F],[7,F+19]],'#0e2844');poly([[W-7,34],[W-23,51],[W-23,F],[W-7,F+19]],'#0e2844');
  rect(10,12,W-20,19,6,'#244b66');rect(20,17,W-40,5,2,'#a2f8ff');
  rect(9,F,78,H-F,6,'#071323');rect(C.CHUTE_RIGHT,C.DIVIDER_TOP,C.LEFT-C.CHUTE_RIGHT,F-C.DIVIDER_TOP,2,'#a6becb');
  rect(89,F,R-89,14,3,'#698da6');rect(89,F+2,R-89,3,1,'#e2f8ff');
  rect(7,F+17,W-14,H-F-24,6,'#142d46');
  rect(13,F+23,69,31,5,'#08121f');g.strokeStyle='#90dbef';g.lineWidth=2;g.strokeRect(15,F+25,65,27);
  g.fillStyle='#d1efff';g.font='900 10px Arial';g.textAlign='center';g.fillText(craneText('PRIZE'),47,F+43);
  rect(102,F+25,W-118,4,2,'#44e8e6');
  }
  updateStockReaction(lastTime,!!anim);
  // Physical world poses: no row, lane or target-snap rendering.
  for(const d of stableDollLayers(bodies))doll(d,d,false);
  claw(c);
  const clock=lastTime||performance.now();
  glass?.draw(g,W,F-12,{now:clock,clawX:c.x,steer:move,pressAge:Math.max(0,clock-glassPressAt),aiming:craneAiming||Math.abs(move)>.05,grab:anim?.command.kind==='grab',
   phase:c.phase,held:!!c.heldId,dropped:!!c.dropped,missRecovery:!!c.missRecovery,
   escaped:clock<escapeNoticeUntil,lost:clock<glassMissUntil,won:clock<glassWinUntil});
  if(lastTime<escapeNoticeUntil){
   rect(W/2-98,96,196,39,8,'#111c2cef');
   g.fillStyle='#ffdd87';g.font='900 23px Arial';g.textAlign='center';g.fillText(craneText('ESCAPED'),W/2,123);
  }
  if(loaded(machine.cabinet)){
   // Only the low acrylic edge is drawn. The air above and the prize opening remain clear.
   const im=machine.cabinet,iw=im.naturalWidth,ih=im.naturalHeight;
   g.save();g.globalAlpha=.65;
   g.drawImage(im,iw*.373,ih*.551,iw*.019,ih*.094,C.CHUTE_RIGHT,C.DIVIDER_TOP,C.LEFT-C.CHUTE_RIGHT,F-C.DIVIDER_TOP);
   g.restore();
   g.drawImage(im,iw*.081,ih*.643,iw*.827,ih*.017,0,F+7,W,15);
  }else{
  poly([[15,37],[26,37],[132,C.FLOOR-3],[111,C.FLOOR-3]],'#b8ebff0c');poly([[C.W-60,40],[C.W-47,40],[C.W-142,C.FLOOR-5],[C.W-164,C.FLOOR-5]],'#ffffff08');g.strokeStyle='#a0bfcd';g.lineWidth=2;g.strokeRect(5,5,C.W-10,C.H-10);
  }
  const now=performance.now();
  const glowAge=(now-prizeGlowAt)/520;
  if(glowAge>=0&&glowAge<1){g.save();g.beginPath();g.rect(0,F-12,C.LEFT,H-F+12);g.clip();g.globalCompositeOperation='lighter';const lamp=g.createRadialGradient(43,F+22,3,43,F+22,48);lamp.addColorStop(0,'rgba(255,211,108,'+(.38*(1-glowAge))+')');lamp.addColorStop(1,'rgba(255,211,108,0)');g.fillStyle=lamp;g.fillRect(0,F-12,C.LEFT,H-F+12);g.restore();}
  g.restore();craneAudio(c,bodies);if(dialog.open)window.ZZCraneMusic?.({phase:craneMusicPhase(c)});
  if(anim&&anim.session.done&&anim.t*40>=anim.session.frames.length-1){
   const completed=anim,ok=saveAnimation(completed),r=completed.result;if(['grab','reset'].includes(r?.kind)){x=aim=r.kind==='grab'?(completed.session.frames.at(-1)?.claw.rail??43):43;swing={x,v:0,tilt:0,w:0};}anim=null;
   if(ok&&r?.kind==='reset')queueStockReaction(board());
   if(ok&&['grab','reset','wiggle','kick'].includes(r?.kind))idleSettleAvailable=true;
   const rewards=r?.rewards||[];
   if(ok&&r?.kind==='grab'&&!rewards.length){glassMissUntil=performance.now()+1540;craneMusicResultUntil=performance.now()+1100;window.ZZCraneMusic?.({phase:'idle',event:'miss'});}
   const names=rewards.map(v=>(v.zombie?craneText('ZOMBIE'):(window.ZZLocale?.t(v.id,HEROES.find(h=>h.id===v.id)?.name||v.id)??(HEROES.find(h=>h.id===v.id)?.name||v.id)))+(v.zombie?craneText(' +{0} NUT',v.nuts||1):v.newHero?craneText(' NEW'):' +1')).join(' · ');
   settleAt=performance.now()+350;
   if(rewards.length)setCraneNote(r?.kind==='reset'?'LUCKY GET {0}':'GET {0}',names);else setCraneNote(r?.kind==='reset'||r?.kind==='settle'?'READY':r?.kind==='wiggle'?'ALIVE':r?.kind==='kick'?'SHAKE':r?.struggled?'ESCAPED':r?.dropped?'SLIPPED':'MISS');
   if(!ok)setCraneNote('SAVE ERROR');if(ok&&r?.kind==='grab'&&rewards.length){nudgeAt=performance.now();}
   if(ok&&rewards.length){for(const reward of rewards.slice(completed.shownPrizes||0))showPrize(reward.id,reward.look);renderHeroes()}if(ok&&hasStock()&&(C.empty(board())||(rewards.length||['grab','reset'].includes(r?.kind))&&C.needsPreviewRefresh(board(),data(),HEROES))){init();queueStockReaction(board());}hud();
  }
 }
 // Keep the physical simulation intact; only play the returned-claw tail faster.
 // Run several frames ahead so a crowded pile cannot park the claw on one pose.
 function advancePlayback(a,dt){
  const grab=a.command.kind==='grab',frames=a.session.frames;
  const current=frames[Math.min(frames.length-1,Math.floor(a.t*40))];
  const settling=grab&&current?.claw?.settling;
  const speed=settling?10:grab&&current?.claw?.phase==='emptyReturn'?2.35:grab&&current?.claw?.phase==='fall'&&current.prizes?.length?3.8:1.12;
  const next=a.t+Math.min(settling?.24:.10,dt*speed);
  const target=Math.floor(next*40)+(grab?24:2);
  if(frames.length<target&&!a.session.done)a.session.advance(settling?126:grab?42:18,settling?8:grab?5:7);
  a.t=a.session.done?next:Math.min(next,Math.max(0,(frames.length-1)/40));
 }
 function tick(now){
  if(!dialog.open||!g)return;
  if(codex?.isOpen()){lastTime=now;raf=requestAnimationFrame(tick);return;}
  const dt=lastTime?Math.min(.05,(now-lastTime)/1000):0;lastTime=now;
  if(anim)advancePlayback(anim,dt);
  else{
   x=clamp(x+(hasAimCredit(data())?move:0)*205*dt);C.pendulum(swing,x,dt);aim=C.suspendedPose(swing).x;
   if(!move&&Math.abs(swing.v)<8&&Math.abs(swing.w)<.15&&now>=settleAt&&ready()&&!C.empty(board())){
    settleAt=now+1800;if(takeIdleSettle(board().bodies,!!board().sizeReflow))execute('crane-settle',{kind:'settle',x:aim});
   }
  }
  draw();raf=requestAnimationFrame(tick);
 }
 // Prewarm after the menu first becomes interactive; defer if gameplay has begun.
 const scheduleWarm=()=>{if('requestIdleCallback' in window)window.requestIdleCallback(warmCrane,{timeout:1800});else setTimeout(warmCrane,400)};
 if(document.readyState==='complete')scheduleWarm();else window.addEventListener('load',scheduleWarm,{once:true});
 open.addEventListener('pointerenter',warmCrane,{passive:true});
 open.onclick=show;$('radio-close').onclick=()=>{if(!['grab','reset'].includes(anim?.command.kind))dialog.close();};
 dialog.addEventListener('cancel',e=>{if(['grab','reset'].includes(anim?.command.kind))e.preventDefault();});
 dialog.addEventListener('close',()=>{codex?.close();releaseJoystick(false);clearTimeout(coinTimer);window.ZZCraneMusic?.({active:false});craneAiming=false;craneMusicResultUntil=0;window.ZZCraneMotor?.({motion:0});audioPrevious=null;audioBodies.clear();prizeGlowAt=-Infinity;dollLayerOrder=[];idleSettleAvailable=true;clearStockReaction();clearPrizes();cancelAnimationFrame(raf);if(anim&&!['grab','reset'].includes(anim.command.kind))interruptIdle();anim=null;move=0;g=null;renderHeroes()});
 dialog.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target===$('claw-joystick')){e.preventDefault();e.stopPropagation();drop()}});
 window.addEventListener('blur',()=>releaseJoystick?.(false));
})();