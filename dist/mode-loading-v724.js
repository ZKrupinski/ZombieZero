/* v726: prepare five lightweight covers after title startup; reveal each
   decoded illustration, title and progress together as one composition. */
(()=>{'use strict';
 const modes={campaign:['CAMPAIGN','campaign'],mini:['SWARM','swarm'],fortress:['DEFENSE','defense'],endless:['ENDLESS','endless'],garage:['GARAGE','garage'],upgrade:['UPGRADE','upgrade'],claw:['CLAW','claw']};
 const menuModes=new Set(['garage','upgrade','claw']);
 const cache=new Map(),ART_LIMIT=4000;
 let active=null,root=null,title=null,percent=null,track=null,fontReady=null;
 const artURL=key=>'./assets/loading-v724/'+key+'.webp';
 function prepare(key){
  if(cache.has(key)&&cache.get(key).status!=='failed')return cache.get(key);
  const image=document.createElement('img');
  image.className='zz-mode-art-image';image.alt='';image.setAttribute('aria-hidden','true');image.decoding='async';image.fetchPriority='low';
  const record={image,status:'loading'};
  cache.set(key,record);image.src=artURL(key);
  const loaded=()=>image.decode?image.decode():new Promise((resolve,reject)=>{
   if(image.complete){image.naturalWidth?resolve():reject();return;}
   image.addEventListener('load',resolve,{once:true});image.addEventListener('error',reject,{once:true});
  });
  record.ready=Promise.resolve().then(loaded).then(()=>{record.status=image.naturalWidth>0?'ready':'failed';return record.status;},()=>{record.status='failed';return record.status;});
  return record;
 }
 function prewarm(){
  // Called after the title is already visible, never in its critical path.
  for(const key of ['campaign','swarm','defense','endless','soccer','garage','upgrade','claw'])prepare(key);
  warmFont();
 }
 function warmFont(){
  if(!fontReady)fontReady=document.fonts?.load?.('400 24px "Press Start 2P"').catch(()=>{})??Promise.resolve();
  return fontReady;
 }
 function show(cover,key,valid=()=>true){
  const gate=arguments[3]??null;
  cover.dataset.atomicPending='true';
  const record=prepare(key);record.image.fetchPriority='high';
  const reveal=()=>{
   if(!valid())return null;
   const old=cover.querySelector('.zz-mode-art-image');
   if(record.status==='ready'){
    if(old!==record.image){if(old)old.replaceWith(record.image);else cover.prepend(record.image);}
    record.image.hidden=false;
   }else if(old)old.hidden=true;
   delete cover.dataset.atomicPending;
   cover.hidden=false;
   return performance.now();
  };
  const font=warmFont();
  const commit=()=>!valid()?Promise.resolve(null):gate?Promise.resolve(typeof gate==='function'?gate():gate).then(reveal):Promise.resolve(reveal());
  if(record.status==='ready'&&(!document.fonts?.check||document.fonts.check('400 24px "Press Start 2P"')))return commit();
  return new Promise(resolve=>{
   const timer=setTimeout(resolve,ART_LIMIT);
   Promise.all([record.ready,font]).then(()=>{clearTimeout(timer);resolve();},()=>{clearTimeout(timer);resolve();});
  }).then(commit);
 }
 function build(){
  if(root)return true;
  const host=document.querySelector('.machine');
  if(!host)return false;
  root=document.createElement('section');root.id='zz-mode-loader';root.className='zz-mode-art';root.hidden=true;
  root.setAttribute('aria-busy','true');
  root.innerHTML='<img class="zz-mode-art-image" alt="" aria-hidden="true" decoding="async"><div class="zz-mode-footer"><span class="zz-mode-kicker">ZOMBIE ZERO</span><h2 class="zz-mode-name"></h2><div class="zz-mode-meter-label"><span>NOW LOADING</span><output class="zz-mode-percent">0%</output></div><div class="zz-mode-track" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i class="zz-mode-fill"></i></div></div>';
  title=root.querySelector('.zz-mode-name');
  percent=root.querySelector('.zz-mode-percent');track=root.querySelector('.zz-mode-track');host.appendChild(root);return true;
 }
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,Math.max(0,ms)));
 function phase(value){
  if(!active)return;
  const p=Math.max(active.progress,Math.min(100,Math.max(0,Math.round(value))));
  active.progress=p;root.style.setProperty('--zz-load-fill',p+'%');track.setAttribute('aria-valuenow',String(p));percent.textContent=p+'%';
 }
 function press(button){
  if(!button?.classList)return;
  button.classList.add('zz-mode-activated');
  setTimeout(()=>button.classList.remove('zz-mode-activated'),120);
 }
 function open(mode){
  if(active?.mode===mode)return true;
  if(!modes[mode]||!build())return false;
  const [name,asset]=modes[mode];
  const id={campaign:'start',mini:'mini-horde',fortress:'fortress-horde',endless:'endless',garage:'garage-open',upgrade:'upgrade-open',claw:'radio-open'}[mode];
  press(document.getElementById?.(id));
  const session=active={mode,opened:performance.now(),progress:0};
  root.dataset.mode=mode;title.textContent=name;root.setAttribute('aria-label',name+' – NOW LOADING');root.setAttribute('aria-busy','true');
  phase(0);
  const screenFX=window.ZZScreenFX;
  session.art=show(root,asset,()=>active===session,screenFX?()=>session.cover=screenFX.cover(false,menuModes.has(mode)?'menu':'load'):null).then(async at=>{
   if(at===null||active!==session)return at;
   if(screenFX)await screenFX.reveal(await session.cover);
   if(active===session)session.shown=screenFX?performance.now():at;
   return session.shown??at;
  });
  return true;
 }
 // Resolve only after the full illustrated cover has revealed and painted.
 // Expensive stage preparation must never race the last visible clear frame.
 async function whenShown(){
  const session=active;if(!session)return false;
  const at=await session.art;
  if(active!==session||at===null||root.hidden)return false;
  if(typeof requestAnimationFrame==='function')await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  return active===session&&!root.hidden;
 }
 function close(){
  const keepCovered=arguments[0]===true;
  active=null;if(root){root.hidden=true;delete root.dataset.atomicPending;root.setAttribute('aria-busy','false');}
  if(!keepCovered)void window.ZZScreenFX?.reveal?.();
 }
 async function finish(){
  const session=active;if(!session)return;
  phase(100);
  await session.art;
  if(active!==session)return;
  await sleep(2000-(performance.now()-(session.shown??session.opened)));
  if(active!==session)return;
  const screenFX=window.ZZScreenFX;
  if(screenFX)await screenFX.cover(false,menuModes.has(session.mode)?'menu':session.mode==='campaign'?'comic':'play');
  if(active===session)close(!!screenFX);
 }
 function beginMenu(mode){if(active||!menuModes.has(mode))return false;return open(mode);}
 function menuBusy(){return !!active&&menuModes.has(active.mode);}
 function endMenu(mode){if(active?.mode===mode)close();}
 async function waitMenuImages(container,urls=[]){
  const images=Array.from(container?.querySelectorAll?.('img')||[]);
  for(const src of urls){const im=document.createElement('img');im.src=src;images.push(im);}
  await new Promise(resolve=>{
   const timer=setTimeout(resolve,4000);
   Promise.allSettled(images.map(im=>im.decode?im.decode():Promise.resolve())).then(()=>{clearTimeout(timer);resolve();});
  });
 }
 window.ZZModeLoading={open,whenShown,phase,finish,close,press,prewarm,show,beginMenu,menuBusy,endMenu,waitMenuImages};
})();
