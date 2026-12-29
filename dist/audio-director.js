'use strict';
(()=>{
 // All music and short sound samples share the existing user's master mute.
 // v640: stage loops are deliberately handled by the original in-game playlist.
 const files={title:'title',upgrade:'upgrade',garage:'garage',claw:'claw',comic:'comic',stageStart:'stage-start',clear:'clear',gameOver:'game-over'};
 const loopLevels={title:.59,upgrade:.50,garage:.51,claw:.72,comic:.51,paused:.23,building:.45};
 const timers={click:.065,confirm:.09,close:.09,toggle:.09,denied:.22,trashThrow:.13,trashHit:.10,trashBreak:.13,wallHit:.15,wallBreak:.12,wallPlace:.07,wallRemove:.085,deviceHit:.12,saw:.22,ice:.18,lure:.19,mole:.17,hit:.065,kill:.065,fire:.15,powerhit:.068,bosshit:.082,pierceHit:.10};
 const weights={click:.66,close:.67,toggle:.66,confirm:.80,denied:.70,comicTurn:.72,stageReady:.82,trashHit:.93,trashBreak:.82,wallHit:.78,deviceHit:.79,saw:.83,ice:.86,lure:.82,mole:.85,hit:.68,kill:.83,powerhit:1,bosshit:.96,pierceHit:.77};
 const emphasis={confirm:[.10,.81],upgrade:[.19,.70],unlock:[.21,.68],trashHit:[.10,.83],wallBreak:[.12,.78],powerhit:[.12,.77],bosshit:[.14,.76],pierceHit:[.11,.84]};
 const menuTracks=new Set(['title','garage','upgrade','claw']);
 const urls=key=>new URL((key==='claw'?'assets/crane-audio-v711/':menuTracks.has(key)?'assets/menu-audio-v675/':'assets/audio-v639/')+files[key]+'.mp3',document.baseURI);
 const ready=new Map(), phases=new Map(), previousVariant=new Map();
 const loopKeys=new Set(['title','upgrade','garage','claw','comic']);
 let ctx,master,bed,hits,stings,bank=null,scene=null,theme=null,request=0,canMusic=false,silent=false;
 const active=new Set(), retiring=new Set(), last=new Map();
 let limiter=null, stinger=null, duckUntil=0, bankRequest=0, menuSilentAt=0,bankPromise=null;
 function decode(key){
  if(!files[key]||!ctx)return Promise.resolve(null);
  if(ready.has(key)){const cached=ready.get(key);ready.delete(key);ready.set(key,cached);return cached;}
  const current=ctx;
  const p=fetch(urls(key),{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();})
   .then(b=>current.decodeAudioData(b)).catch(()=>null);
  ready.set(key,p);
  // Restrict large decoded music buffers; retain small jingles and in-use themes.
  const candidates=[...ready.keys()].filter(k=>loopKeys.has(k));
  while(candidates.length>5){const index=candidates.findIndex(k=>k!==key&&k!==theme?.key);if(index<0)break;ready.delete(candidates.splice(index,1)[0]);}
  return p;
 }
 function bind(context,output){
  if(context===ctx&&master===output)return;
  hush();
  for(const n of [bed,hits,stings,limiter])try{n?.disconnect()}catch{}
  ctx=context;master=output;ready.clear();phases.clear();active.clear();last.clear();previousVariant.clear();
  bed=ctx.createGain();hits=ctx.createGain();stings=ctx.createGain();duckUntil=menuSilentAt=0;scene=null;bank=null;
  bed.gain.value=1;hits.gain.value=.91;stings.gain.value=.69;
  bed.connect(master);stings.connect(master);
  limiter=ctx.createDynamicsCompressor?.();
  if(limiter){
   limiter.threshold.value=-7;limiter.knee.value=8;limiter.ratio.value=6;limiter.attack.value=.0025;limiter.release.value=.065;
   hits.connect(limiter);limiter.connect(master);
  }else hits.connect(master);
  const gen=++bankRequest;
  bankPromise=window.ZZAudioFXBank?Promise.resolve().then(()=>window.ZZAudioFXBank.render(context)).then(result=>{if(gen===bankRequest)bank=result}).catch(()=>{}):null;
  // Prepare title first; stagger additional decodes instead of tying them to combat.
  void decode('title').then(async()=>{
   for(const key of ['stageStart','comic','clear','gameOver','claw']){
    if(gen!==bankRequest)return;
    await decode(key);
   }
  });
 }
 // Await just the existing bank and scene jingles for this mode, without
 // allocating new voices or playing anything during the loading gate.
 function prepareStage(mode){
  if(!ctx)return Promise.resolve();
  return Promise.all([bankPromise,decode('stageStart'),decode('clear'),decode('gameOver'),
   mode==='campaign'?decode('comic'):mode==='fortress'?decode('garage'):null]);
 }
 function fade(node,seconds=.17){
  if(!node)return;
  try {
   const t=ctx.currentTime;
   const gain=node.gain.gain;
   if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);else gain.cancelScheduledValues(t);
   gain.setTargetAtTime(0,t,Math.max(.005,seconds/4));node.src.stop(t+seconds+.02);
  }catch{}
 }
 // Finish the previous music bed before the next one can start, including
 // repeated scene changes during decoding, pause, and rapid back navigation.
 function retireTheme(seconds=.095){
  const t=ctx?.currentTime??0;
  if(!seconds){
   for(const node of retiring){
    try{node.gain.disconnect();node.src.stop(t)}catch{}
   }
   retiring.clear();menuSilentAt=0;
  }
  if(!theme)return;
  if(theme.started>t||!seconds){
   try{theme.gain.disconnect();theme.src.stop(t)}catch{}
  }else{
   const node=theme,release=node.src.onended;
   retiring.add(node);node.src.onended=()=>{retiring.delete(node);release?.()};
   fade(node,seconds);
   menuSilentAt=Math.max(menuSilentAt,t+seconds+.02);
  }
  theme=null;
 }
 function stopAll(){
  for(const entry of active)try{entry.src.stop();}catch{}
  active.clear();
 }
 function hush(){
  request++; canMusic=false; silent=true; stopAll();
  retireTheme(0);fade(stinger,.06);stinger=null;scene=null;
 }
 function sourceFor(buffer,dest,level,repeat,fadeIn,offset=0,earliest=0){
  const src=ctx.createBufferSource(),gain=ctx.createGain(),t=Math.max(ctx.currentTime,earliest);
  src.buffer=buffer;src.loop=repeat;gain.gain.value=fadeIn?0:level;
  if(fadeIn)gain.gain.setTargetAtTime(level,t,fadeIn/4);
  src.connect(gain);gain.connect(dest);
  src.onended=()=>{try{src.disconnect();gain.disconnect()}catch{}};
  src.start(t,offset);
  return {src,gain,started:t,offset};
 }
 function setScene(next,music,sound){
  if(!ctx)return;
  if(!sound||document.hidden){if(!silent)hush();return;}
  silent=false;music=!!music;
  if(scene===next&&canMusic===music)return;
  scene=next;canMusic=music;const ticket=++request;
  if(!canMusic){retireTheme(0);fade(stinger,.07);stinger=null;return;}
  const key=next==='paused'?theme?.key:next==='building'?'garage':next;
  const target=loopLevels[next]||0;
  if(stinger&&next!=='battle'&&next!=='boss'&&next!=='stageReady'){fade(stinger,.09);stinger=null;if(target)menuSilentAt=Math.max(menuSilentAt,ctx.currentTime+.11);}
  if(theme&&theme.key===key&&target){
   const at=Math.max(ctx.currentTime,theme.started);
   theme.gain.gain.cancelScheduledValues(at);theme.gain.gain.setTargetAtTime(target,at,.085);
   return;
  }
  if(theme?.key&&theme.src.buffer){
   phases.set(theme.key,(theme.offset+Math.max(0,ctx.currentTime-theme.started))%theme.src.buffer.duration);
  }
  retireTheme(target&&key ? .095 : 0);
  if(!target||!key)return;
  void decode(key).then(buffer=>{
   if(!buffer||ticket!==request||silent||!canMusic||document.hidden)return;
   const offset=Math.min(buffer.duration-.001,phases.get(key)??0);
   theme={...sourceFor(buffer,bed,target,true,.055,offset,menuSilentAt),key};
  });
 }
 let requestStinger=0;
 function playMusic(key){
  if(!ctx||silent||!canMusic)return;
  const n=++requestStinger, start=ctx.currentTime;
  if(key==='stageStart')duck(.69,.53);
  void decode(key).then(buffer=>{
   if(!buffer||!canMusic||silent||document.hidden||n!==requestStinger||ctx.currentTime-start>.8)return;
   // Reject an old clear/game-over fanfare after the player has left that screen.
   if(key==='stageStart'&&!['stageReady','battle','boss'].includes(scene))return;
   if((key==='clear'&&scene!=='clearing'&&scene!=='over')||(key==='gameOver'&&scene!=='over'))return;
   fade(stinger,.10);
   stinger=sourceFor(buffer,stings,key==='stageStart'?.84:1,false,.008);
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
  const urgent=priority||!!emphasis[name];
  if(active.size>=9){
   if(!urgent)return true;
   const victim=[...active].find(x=>!x.priority);
   if(!victim)return true;
   active.delete(victim);fade(victim,.019);
  }
  try{
   const value=bank[name],variants=Array.isArray(value)?value:null;
   let buffer=value;
   if(variants?.length){
    const previous=previousVariant.get(name)??-1;
    const index=variants.length<2?0:(previous+1+Math.floor(Math.random()*(variants.length-1)))%variants.length;
    previousVariant.set(name,index);buffer=variants[index];
   }
   const src=ctx.createBufferSource(),gain=ctx.createGain(),panner=ctx.createStereoPanner?.();
   src.buffer=buffer;gain.gain.value=(weights[name]??.79)*Math.max(.25,Math.min(1.18,strength));
   src.connect(gain);
   if(panner){panner.pan.value=Math.max(-.48,Math.min(.48,pan));gain.connect(panner);panner.connect(hits)}else gain.connect(hits);
   const entry={src,gain,priority:urgent};active.add(entry);last.set(name,t);
   src.onended=()=>{active.delete(entry);for(const node of [src,gain,panner])try{node?.disconnect()}catch{}};
   src.start(t);if(emphasis[name])duck(...emphasis[name]);return true;
  }catch{return false}
 }
 window.ZZAudioDirector=Object.freeze({bind,setScene,playMusic,play,duck,hush,prepareStage});
})();
