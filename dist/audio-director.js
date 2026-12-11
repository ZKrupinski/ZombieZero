'use strict';
(()=>{
 // All music and short sound samples share the existing user's master mute.
 const files={title:'title',upgrade:'upgrade',garage:'garage',claw:'claw',comic:'comic',stageStart:'stage-start',clear:'clear',gameOver:'game-over'};
 const loopLevels={title:.37,upgrade:.35,garage:.35,claw:.37,comic:.31,paused:.20,building:.27};
 const timers={click:.065,confirm:.09,close:.09,toggle:.09,denied:.22,trashThrow:.13,trashHit:.10,trashBreak:.13,wallHit:.15,wallBreak:.12,wallPlace:.07,wallRemove:.085,deviceHit:.12,saw:.22,ice:.18,lure:.19,mole:.17,hit:.065,kill:.065,fire:.15,powerhit:.06,bosshit:.07};
 const weights={click:.57,close:.64,toggle:.58,confirm:.7,comicTurn:.69,stageReady:.88,trashHit:.72,trashBreak:.68,wallHit:.62,deviceHit:.64,saw:.72,ice:.73,lure:.68,mole:.73,hit:.74,kill:.8,powerhit:.78,bosshit:.83};
 const urls=key=>new URL('assets/audio-v638/'+files[key]+'.mp3',document.baseURI);
 const ready=new Map();
 let ctx,master,bed,hits,stings,bank=null,scene=null,theme=null,request=0,canMusic=false,silent=false;
 const active=new Set(), last=new Map();
 let limiter=null, stinger=null, duckUntil=0, bankRequest=0;
 function decode(key){
  if(!files[key]||!ctx)return Promise.resolve(null);
  if(ready.has(key))return ready.get(key);
  const current=ctx;
  const p=fetch(urls(key),{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();})
   .then(b=>current.decodeAudioData(b)).catch(()=>null);
  ready.set(key,p);return p;
 }
 function bind(context,output){
  if(context===ctx&&master===output)return;
  hush();
  for(const n of [bed,hits,stings,limiter])try{n?.disconnect()}catch{}
  ctx=context;master=output;ready.clear();active.clear();last.clear();
  bed=ctx.createGain();hits=ctx.createGain();stings=ctx.createGain();duckUntil=0;scene=null;bank=null;
  bed.gain.value=1;hits.gain.value=.72;stings.gain.value=.52;
  bed.connect(master);stings.connect(master);
  limiter=ctx.createDynamicsCompressor?.();
  if(limiter){
   limiter.threshold.value=-12;limiter.knee.value=14;limiter.ratio.value=6;limiter.attack.value=.003;limiter.release.value=.075;
   hits.connect(limiter);limiter.connect(master);
  }else hits.connect(master);
  const gen=++bankRequest;
  if(window.ZZAudioFXBank)Promise.resolve().then(()=>window.ZZAudioFXBank.render(context)).then(result=>{if(gen===bankRequest)bank=result}).catch(()=>{});
  // Prepare title first; stagger additional decodes instead of tying them to combat.
  void decode('title').then(async()=>{
   for(const key of ['stageStart','comic','clear','gameOver','upgrade','claw','garage']){
    if(gen!==bankRequest)return;
    await decode(key);
   }
  });
 }
 function fade(node,seconds=.18){
  if(!node)return;
  try {
   const t=ctx.currentTime;
   const gain=node.gain.gain;
   if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);else gain.cancelScheduledValues(t);
   gain.setTargetAtTime(0,t,Math.max(.005,seconds/4));node.src.stop(t+seconds+.02);
  }catch{}
 }
 function stopAll(){
  for(const entry of active)try{entry.src.stop();}catch{}
  active.clear();
 }
 function hush(){
  request++; canMusic=false; silent=true; stopAll();
  fade(theme,.08);fade(stinger,.06);theme=stinger=null;scene=null;
 }
 function sourceFor(buffer,dest,level,repeat,fadeIn){
  const src=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime;
  src.buffer=buffer;src.loop=repeat;gain.gain.value=fadeIn?0:level;
  if(fadeIn)gain.gain.setTargetAtTime(level,t,fadeIn/4);
  src.connect(gain);gain.connect(dest);
  src.onended=()=>{try{src.disconnect();gain.disconnect()}catch{}};
  src.start(t);
  return {src,gain};
 }
 function setScene(next,music,sound){
  if(!ctx)return;
  if(!sound||document.hidden){if(!silent)hush();return;}
  silent=false;music=!!music;
  if(scene===next&&canMusic===music)return;
  scene=next;canMusic=music;const ticket=++request;
  if(!canMusic){fade(theme,.08);fade(stinger,.07);theme=stinger=null;return;}
  const key=next==='paused'||next==='building'?'garage':next;
  const target=loopLevels[next]||0;
  if(stinger&&next!=='battle'&&next!=='stageReady'){fade(stinger,.12);stinger=null;}
  if(theme?.key===key&&target){
   theme.gain.gain.setTargetAtTime(target,ctx.currentTime,.085);
   return;
  }
  fade(theme);theme=null;
  if(!target)return;
  void decode(key).then(buffer=>{
   if(!buffer||ticket!==request||silent||!canMusic||document.hidden)return;
   theme={...sourceFor(buffer,bed,target,true,.16),key};
  });
 }
 let requestStinger=0;
 function playMusic(key){
  if(!ctx||silent||!canMusic)return;
  const n=++requestStinger, start=ctx.currentTime;
  void decode(key).then(buffer=>{
   if(!buffer||!canMusic||silent||document.hidden||n!==requestStinger||ctx.currentTime-start>.8)return;
   // Reject an old clear/game-over fanfare after the player has left that screen.
   if((key==='clear'&&scene!=='clearing'&&scene!=='over')||(key==='gameOver'&&scene!=='over'))return;
   fade(stinger,.10);
   stinger=sourceFor(buffer,stings,key==='stageStart'?.72:.89,false,.018);
  });
 }
 function duck(seconds=.14,level=.63){
  if(!bed||silent)return;
  const t=ctx.currentTime;
  const until=Math.max(duckUntil,t+seconds);duckUntil=until;
  const gain=bed.gain;
  gain.cancelScheduledValues(t);gain.setTargetAtTime(level,t,.009);gain.setTargetAtTime(1,until,.088);
 }
 function play(name,{pan=0,strength=1,priority=false}={}){
  if(!ctx||silent||document.hidden||!bank?.[name])return false;
  const t=ctx.currentTime, cooldown=timers[name]??.08;
  if(t-(last.get(name)??-10)<cooldown)return true;
  // Voice budget under dense waves: keep UI and meaningful cues audible.
  if(active.size>=10){
   if(!priority)return true;
   const victim=[...active].find(x=>!x.priority);
   if(!victim)return true;
   active.delete(victim);fade(victim,.019);
  }
  try{
   const value=bank[name],variants=Array.isArray(value)?value:null,buffer=variants?variants[Math.floor(Math.random()*variants.length)]:value;
   const src=ctx.createBufferSource(),gain=ctx.createGain(),panner=ctx.createStereoPanner?.();
   src.buffer=buffer;gain.gain.value=(weights[name]??.79)*Math.max(.25,Math.min(1.18,strength));
   src.connect(gain);
   if(panner){panner.pan.value=Math.max(-.65,Math.min(.65,pan));gain.connect(panner);panner.connect(hits)}else gain.connect(hits);
   const entry={src,gain,priority};active.add(entry);last.set(name,t);
   src.onended=()=>{active.delete(entry);for(const node of [src,gain,panner])try{node?.disconnect()}catch{}};
   src.start(t);return true;
  }catch{return false}
 }
 window.ZZAudioDirector=Object.freeze({bind,setScene,playMusic,play,duck,hush});
})();
