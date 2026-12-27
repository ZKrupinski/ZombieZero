/* ZOMBIE ZERO v736: one race-safe black scene wipe; no canvas copies. */
(()=>{'use strict';
 if(typeof document==='undefined'||!document.body)return;
 const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
 const layer=document.createElement('div');
 layer.id='zz-screen-wipe';layer.hidden=true;layer.setAttribute('aria-hidden','true');
 layer.innerHTML='<div class="zz-wipe-blade"><i aria-hidden="true"></i><b aria-hidden="true"></b></div>';
 document.body.appendChild(layer);
 let phase='idle',serial=0,job=Promise.resolve(0),releaseJob=Promise.resolve(),watchdog=0;
 const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 function paint(){
  return new Promise(resolve=>{let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);resolve()};
   const timer=setTimeout(finish,40);
   if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>requestAnimationFrame(finish));});
 }
 function mark(next){phase=next;layer.dataset.phase=next;}
 function cover(instant=false){
  if(phase==='covering'||phase==='covered')return job;
  const id=++serial;clearTimeout(watchdog);layer.hidden=false;
  const duration=instant||reduced()?0:170;
  mark(duration?'covering':'covered');
  job=(duration?sleep(duration):Promise.resolve()).then(()=>{
   if(id===serial){mark('covered');watchdog=setTimeout(()=>{if(id===serial&&phase==='covered')void reveal(id)},12000);}
   return id;
  });
  return job;
 }
 async function reveal(ticket){
  if(phase==='idle')return;
  const id=ticket??serial;
  if(id!==serial)return;
  if(phase==='covering')await job;
  if(id!==serial||phase==='idle')return;
  if(phase==='revealing')return releaseJob;
  clearTimeout(watchdog);
  await paint();
  if(id!==serial||phase==='idle')return;
  if(phase==='revealing')return releaseJob;
  const duration=reduced()?0:210;
  mark('revealing');
  releaseJob=(duration?sleep(duration):Promise.resolve()).then(()=>{
   if(id===serial){mark('idle');layer.hidden=true;}
  });
  return releaseJob;
 }
 async function swap(change){
  const id=await cover();
  try{return change();}finally{void reveal(id)}
 }
 function fromBlack(){return cover(true).then(reveal);}
 window.ZZScreenFX=Object.freeze({cover,reveal,swap,fromBlack,busy:()=>phase!=='idle',phase:()=>phase});
})();
