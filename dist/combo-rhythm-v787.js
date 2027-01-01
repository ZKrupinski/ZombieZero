'use strict';
/*
 * ZOMBIE ZERO / RHYTHM LIGHTING
 * A purely visual instrument driven by the already scheduled original BGM.
 * No audio generation, playback rate changes, physics, scoring or actor edits.
 * Every frame reuses a small bitmap atlas and a fixed particle/light budget.
 */
(()=>{
 const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
 const TAU=Math.PI*2;
 const colors=['#62f5bb','#74c8ff','#ffc95e','#ff70ac','#b58aff','#ff8947','#42e5ef','#b8f86b','#ff8b70','#8498ff','#f7bcff','#f5ffdb'];
 const pairs=[
  [7,0],[0,6],[2,5],[3,2],[4,9],[2,4],[0,1],[1,9],[8,3],[2,11],
  [1,6],[3,4],[0,7],[10,4],[11,2],[6,9],[4,3],[5,2],[7,6],[10,9],
  [6,1],[5,8],[9,1],[4,10],[2,10],[0,11],[3,10],[5,11],[1,4],[4,11],
  [7,3],[8,4],[6,11],[10,6],[2,9],[0,9],[9,10],[8,2],[10,1],[11,4]
 ];
 // 40 letter ranks remain under the same continuous seven intensity envelopes.
 const peaks=[0,.19,.32,.48,.63,.77,.91,.98];
 const gates=[0,5,15,30,50,100,300,1000];
 const canvasW=768,canvasH=256,cell=64;
 let atlas=null,ready=false,failed=false,media=null,hud=null,hudBeat=null;
 let scheduledAt=NaN,scheduledIndex=0,scheduledStep=60/146/4;
 let energy=0,lastClock=NaN,lastTier=0,lastLive=false,live=false;
 let phase=0,whole=0,eighth=0,sixteenth=0,measure=0,stage=0,palette=0,accent=1,pattern=0,subdivision=4;
 let beatPulse=0,accentPulse=0,fastPulse=0,peakLayer=0,perf=0,dense=false,lightBudget=0,particleBudget=0;
 let renderedStamps=0,actorStamps=0,sparkStamps=0,pickupStamps=0;
 const FRAME={active:false,energy:0,level:0,phase:0,source:'idle',quarter:0,eighth:0,sixteenth:0,stamps:0,actors:0,sparks:0,budget:0};
 const rgb=hex=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];
 function prewarm(g){
  if(ready||failed)return ready?atlas:null;
  try{
   if(typeof document==='undefined'||typeof document.createElement!=='function')return null;
   const c=document.createElement('canvas');c.width=canvasW;c.height=canvasH;
   const a=c.getContext('2d');if(!a?.createRadialGradient)return null;
   for(let i=0;i<colors.length;i++){
    const x=i*cell,[r,b,v]=rgb(colors[i]),rgba=(alpha)=>'rgba('+r+','+b+','+v+','+alpha+')';
    // Radial lens with long, smooth highlight roll-off. Reused for every
    // surface and actor; no shadowBlur or per-frame gradient allocation.
    let gr=a.createRadialGradient(x+32,32,0,x+32,32,31.5);
    for(const [at,alpha] of [[0,.89],[.16,.72],[.36,.40],[.63,.13],[.86,.025],[1,0]])gr.addColorStop(at,rgba(alpha));
    a.fillStyle=gr;a.fillRect(x,0,64,64);
    // Satin specular ribbon: tapered on both axes, not a solid vector bar.
    const ribbon=a.createLinearGradient(0,64,0,128);
    [[0,0],[.28,.05],[.44,.34],[.49,.80],[.53,.68],[.61,.17],[.8,.035],[1,0]].forEach(([p,z])=>ribbon.addColorStop(p,rgba(z)));
    a.save();a.beginPath();a.rect(x,64,64,64);a.clip();a.fillStyle=ribbon;a.fillRect(x,64,64,64);
    const edge=a.createLinearGradient(x,0,x+64,0);
    [[0,0],[.17,.30],[.37,1],[.63,1],[.83,.3],[1,0]].forEach(([p,z])=>edge.addColorStop(p,'rgba(255,255,255,'+z+')'));
    a.globalCompositeOperation='destination-in';a.fillStyle=edge;a.fillRect(x,64,64,64);a.restore();
    // Tiny faceted luminous voxel: actual cached raster stamp. Its bloom
    // is prepainted, so dense sparks never allocate effects or GPU passes.
    const cy=160;gr=a.createRadialGradient(x+32,cy,0,x+32,cy,27);
    gr.addColorStop(0,rgba(.8));gr.addColorStop(.35,rgba(.32));gr.addColorStop(1,rgba(0));a.fillStyle=gr;a.fillRect(x,128,64,64);
    const poly=(points,fill)=>{a.fillStyle=fill;a.beginPath();a.moveTo(x+points[0],128+points[1]);for(let k=2;k<points.length;k+=2)a.lineTo(x+points[k],128+points[k+1]);a.closePath();a.fill()};
    poly([20,23,32,15,44,23,32,29],'#faffed');poly([20,23,32,29,32,44,20,37],colors[i]);
    poly([32,29,44,23,44,37,32,44],rgba(.69));
    poly([23,25,31,30,31,40,23,35],'rgba(255,255,255,.20)');
    // Soft-edged octagonal wavefront. The static bitmap has a luminous
    // broad core and a feathered fringe, with no sharp one-pixel ring.
    // Eight facets look native to the voxel world when projected on the floor.
    a.save();a.translate(x+32,224);
    const oct=()=>{a.beginPath();for(let k=0;k<8;k++){const t=(k+.5)*TAU/8,xx=Math.cos(t)*25,yy=Math.sin(t)*25;k?a.lineTo(xx,yy):a.moveTo(xx,yy)}a.closePath()};
    for(const [width,alpha] of [[12,.04],[9,.065],[6,.11],[3.5,.25],[1.65,.68]]){
     oct();a.strokeStyle=rgba(alpha);a.lineWidth=width;a.lineJoin='bevel';a.stroke();
    }
    a.restore();
   }
   atlas=c;ready=true;
   // Prime the surface once during stage preparation, before a high streak.
   if(g?.drawImage){g.save();try{g.globalAlpha=0;g.drawImage(atlas,0,0,1,1)}finally{g.restore()}}
   if(typeof matchMedia==='function')media=matchMedia('(prefers-reduced-motion: reduce)');
   return atlas;
  }catch(e){failed=true;atlas=null;return null;}
 }
 function schedule(time,index,step){
  if(Number.isFinite(time)&&Number.isFinite(index)&&Number.isFinite(step)&&step>.05&&step<.2){
   scheduledAt=time;scheduledIndex=index;scheduledStep=step;
  }
 }
 function resetBeat(){scheduledAt=NaN;}
 const fract=n=>n-Math.floor(n);
 const softPulse=(p,a=.105,k=5.7)=>p<a?p/a:Math.exp(-k*(p-a));
 function profile(count){
  let l=0;
  while(l+1<gates.length&&count>=gates[l+1])l++;
  return l;
 }
 function hudOff(){
  if(hud&&hudBeat!==null){hud.removeAttribute('data-zz-rhythm');hud.style.removeProperty('--zz-rhythm-color');hud.style.removeProperty('--zz-rhythm-beat-ms');}
  hudBeat=null;
 }
 function syncHud(step){
  if(typeof document==='undefined'||!document.querySelector)return;
  if(!hud)hud=document.querySelector('.machine > .hud');
  if(!hud)return;
  // At most one style change per quarter note (no per-frame DOM reflow).
  const key=whole+':'+lastTier;
  if(hudBeat===key)return;
  hudBeat=key;
  hud.style.setProperty('--zz-rhythm-color',colors[palette]);
  hud.style.setProperty('--zz-rhythm-beat-ms',Math.round(step*4000)+'ms');
  hud.setAttribute('data-zz-rhythm',String(Math.abs(whole)%2));
 }
 function beginFrame({clock=0,count=0,tier=0,wave=1,active=false,enabled=false,playingAudio=false,audioTime=NaN,bpm=146,perfTier=0,balls=1,enemies=0}={}){
  const dt=Number.isFinite(lastClock)?clamp(clock-lastClock,0,.1):0;
  lastClock=clock;
  renderedStamps=actorStamps=sparkStamps=pickupStamps=0;
  if(!enabled||!active||!ready||media?.matches){
   energy=0;live=false;lastLive=false;hudOff();
   FRAME.active=false;FRAME.energy=0;FRAME.level=0;FRAME.source='idle';FRAME.stamps=FRAME.actors=FRAME.sparks=FRAME.budget=0;
   return false;
  }
  live=true;stage=profile(count);
  if(stage>0){lastTier=clamp(tier,0,39)|0;palette=pairs[lastTier][0];accent=pairs[lastTier][1];pattern=(lastTier+wave)%3;}
  let target=stage>0?peaks[stage]+Math.min(.016,(tier%4)*.004):0;
  // Fade into full flow immediately enough to reward a streak, decay gently
  // after loss; no pending visual timer can outlive another screen.
  if(!lastLive)energy=0;
  lastLive=true;energy+=(target-energy)*(1-Math.exp(-dt*(target>energy?6.3:3.8)));
  if(target===0&&energy<.015){energy=0;hudOff();FRAME.active=false;FRAME.energy=0;FRAME.level=0;FRAME.source='idle';FRAME.stamps=FRAME.actors=FRAME.sparks=FRAME.budget=0;return false}
  if(energy<.008){FRAME.active=false;FRAME.energy=energy;return false}
  const synced=playingAudio&&Number.isFinite(audioTime)&&Number.isFinite(scheduledAt)&&audioTime-scheduledAt<.34&&scheduledAt-audioTime<.20;
  // A scheduled note can be up to 90ms ahead; interpolate backwards to the
  // prior musical step, never trigger a visual early on scheduler lookahead.
  phase=synced?scheduledIndex+(audioTime-scheduledAt)/scheduledStep:clock*clamp(bpm,80,190)/15;
  whole=Math.floor(phase/4);eighth=Math.floor(phase/2);sixteenth=Math.floor(phase);
  measure=Math.floor(phase/16);
  beatPulse=softPulse(fract(phase/4),.09,5.4);
  accentPulse=softPulse(fract(phase/2),.12,4.8);
  fastPulse=softPulse(fract(phase),.18,4.0);
  peakLayer=stage||Math.max(1,Math.round(energy*7));subdivision=peakLayer>=6?1:peakLayer>=4?2:4;
  perf=clamp(perfTier,0,2)|0;dense=balls>=4||enemies>100;
  // A six-ball horde gets the same essential lighting with a cheaper
  // deterministic spatial sample. No per-actor filters or extra bloom pass.
  lightBudget=perf===2?8:perf===1||dense?14:26;
  particleBudget=perf===2?9:perf===1||dense?18:34;
  FRAME.active=true;FRAME.energy=energy;FRAME.level=peakLayer;FRAME.phase=phase;FRAME.source=synced?'audio':'silent-clock';
  FRAME.quarter=whole;FRAME.eighth=eighth;FRAME.sixteenth=sixteenth;FRAME.stamps=0;FRAME.actors=0;FRAME.sparks=0;FRAME.budget=lightBudget+particleBudget+(perf===2?35:perf===1||dense?40:52);
  if(peakLayer>=3)syncHud(synced?scheduledStep:15/clamp(bpm,80,190));else hudOff();
  return true;
 }
 function stamp(g,index,row,x,y,w,h,alpha){
  if(alpha<=.006||w<=0||h<=0||renderedStamps>=FRAME.budget)return false;
  g.globalAlpha=clamp(alpha,0,.78);g.drawImage(atlas,index*64,row*64,64,64,x-w/2,y-h/2,w,h);
  renderedStamps++;FRAME.stamps=renderedStamps;return true;
 }
 function start(g){g.save();g.globalCompositeOperation='lighter';g.shadowBlur=0;g.shadowColor='transparent';}
 function finish(g){g.restore();}
 function floor(g,W,H){
  if(!FRAME.active)return;
  const a=energy,beat=beatPulse,offset=fract(phase/16);
  start(g);
  // Warm/cool opposing stage light sources. Light is behind all sprites,
  // its center is on the painted arena, never a flat white screen flash.
  stamp(g,palette,0,30+(pattern===1?20:0),H*.29,260,H*.80,a*(.25+.19*beat));
  stamp(g,accent,0,W-26,H*.64,286,H*.86,a*(.23+.16*beat));
  // The floor follows a musical phrase, while local glints follow tempo.
  if(peakLayer>=2){
   const sweep=pattern===1?1-offset:pattern===2?.5-.5*Math.cos(offset*TAU):offset;
   const y=60+sweep*(H-130);
   stamp(g,palette,1,W*.5,y,W*.94,90,a*(.22+.17*beat));
   stamp(g,accent,1,W*.5,H-y,W*.86,70,a*(.13+.10*accentPulse));
  }
  if(peakLayer>=3){
   // Edge lighting reads as architectural light reflected off masonry.
   const travel=fract(phase/32),y=H*(.17+.66*travel);
   stamp(g,palette,0,9,y,106,H*.56,a*(.32+.20*beat));
   stamp(g,accent,0,W-9,H-y,104,H*.56,a*(.30+.20*beat));
   if(peakLayer>=4&&perf<2){
    // Crossed soft beams are thin at ground, never opaque diagonal bars.
    const direction=pattern===1?-1:1;
    g.save();g.translate(W*.5,H*.51);g.rotate(direction*(.32+.10*Math.sin(phase*TAU/64)));
    stamp(g,palette,1,0,0,W*1.10,122,a*(.15+.18*beat));g.restore();
    if(peakLayer>=6&&!dense&&perf===0){g.save();g.translate(W*.5,H*.49);g.rotate(-direction*.42);
     stamp(g,accent,1,0,0,W*1.08,100,a*(.11+.065*beat));g.restore();}
   }
  }
  if(peakLayer>=5){
   const travel=fract(phase/8),y=H*(.13+.72*travel);
   // A pair of broad, low-alpha converging ribbons adds scale while the
   // playing field remains much darker than the emissive sprites.
   stamp(g,accent,1,W*.5,y,W*.91,75,a*.22*(.3+.7*beat));
   // A phrase opens a luminous octagonal wave on the road. Expansion and
   // fade are continuous, not a flash. One warm/cool wave per two beats.
   const t=fract(phase/8),size=80+t*W*.95;
   stamp(g,palette,3,W*.5,H*.51,size,size*.68,a*.63*Math.sin(Math.PI*t));
   if(peakLayer>=6){
    const q=fract((phase+4)/8),r=72+q*W*.94;
    stamp(g,accent,3,W*.5,H*.54,r,r*.67,a*.52*Math.sin(Math.PI*q));
   }
   // Sweeping lit planes look like environmental spotlights, not HUD
   // lines. The brightest core remains below the character and ball art.
   if(peakLayer>=6&&perf<2){
    const move=fract(phase/16),side=(measure+pattern)%2?1:-1;
    for(let i=0;i<(dense?1:2);i++){
     const shift=fract(move+i*.43);
     g.save();g.translate(W*.5,H*(.20+.62*shift));g.rotate(side*(i?-.42:.54));
     stamp(g,i?accent:palette,1,0,0,W*1.34,i?78:106,a*(.18+.20*beat));g.restore();
    }
    if(!dense&&peakLayer>=7){
     stamp(g,accent,0,W*(.5+.17*Math.sin(phase*TAU/64)),H*.48,W*.9,H*.68,a*(.09+.11*beat));
    }
   }
   // Spatial bands of luminous little facets travel through the stage
   // on eighth/sixteenth divisions. They remain UNDER all live actors/ball.
   const facets=perf===2?3:dense||perf===1?6:peakLayer===7?16:10;
   for(let k=0;k<facets;k++){
    const t=fract(phase/(subdivision*10)+k/facets);
    const seed=(k*37+lastTier*13)%101;
    const x=28+(seed/100)*(W-56);
    const y=80+t*(H-174)+(pattern===1?(x-W*.5)*.22:pattern===2?-(x-W*.5)*.22:0);
    const size=(9+seed%9)*(1+peakLayer*.13);
    const v=Math.sin(Math.PI*t);
    stamp(g,k%3===0?accent:palette,2,x,y,size,size,a*v*(.27+.49*accentPulse));
   }
  }
  finish(g);
 }
 function ground(g,foes,citizens,car,heroFoot,heroScale,citizenScale,getVisual){
  if(!FRAME.active||energy<.03)return;
  const n=foes.length,stride=Math.max(1,Math.ceil(n/lightBudget)),a=energy;
  start(g);
  // Light reflects from the player's wheels and the crowd's planted feet.
  // Global illumination sweeps all figures. Local reflections are bounded.
  stamp(g,palette,0,car,heroFoot-5,118*heroScale,41*heroScale,a*(.29+.27*beatPulse));
  stamp(g,accent,1,car,heroFoot+2,84*heroScale,24*heroScale,a*(.26+.20*accentPulse));
  if(peakLayer>=4){const q=fract(phase/4),w=(76+q*44)*heroScale;
   stamp(g,palette,3,car,heroFoot-3,w,w*.38,a*.42*Math.sin(Math.PI*q));}
  if(peakLayer>=2){
   let seen=0;
   for(let i=0;i<n&&seen<lightBudget;i+=stride){
    const actor=foes[i];if(!actor||actor.hp<=0||actor.arrivalTime===0)continue;
    const z=getVisual?getVisual(actor):actor;
    if(!Number.isFinite(z.x)||!Number.isFinite(z.y))continue;
    const local=Number.isFinite(actor.arrivalTime)?clamp(actor.arrivalTime/.62):1;
    if(local<.02)continue;
    const l=(i+whole)%3===0?accent:palette;
    // Center on actual visible ground pivot; don't redraw the actor or
    // apply brightness filters that could spoil its original artwork.
    const scale=z.miniScale||1,foot=z.y+z.h+2*scale-(!z.newEnemyId&&z.boss&&z.bossForm===3?18*scale:0);
    stamp(g,l,0,z.x+z.w*.5,foot-2,z.w*1.55,(z.boss?23:12)*scale,a*local*(.11+.17*beatPulse));
    if(peakLayer>=4&&i%2===0&&perf===0&&!dense)stamp(g,l,0,z.x+z.w*.5,z.y+z.h*.51,z.w*1.44,z.h*1.32,a*(.07+.075*beatPulse));
    actorStamps++;seen++;
   }
   if(citizens){
    const cs=Math.max(1,Math.ceil(citizens.length/(perf===2?4:9)));
    for(let i=0;i<citizens.length;i+=cs){const p=citizens[i];if(!p?.alive)continue;
     stamp(g,(i+whole)%2?accent:palette,0,p.x,p.y+19*citizenScale,35*citizenScale,16*citizenScale,a*(.12+.15*beatPulse));
     actorStamps++;
    }
   }
  }
  FRAME.actors=actorStamps;finish(g);
 }
 function ball(g,x,y,r,elemental=false){
  if(!FRAME.active||!Number.isFinite(x)||!Number.isFinite(y))return;
  start(g);
  // Paint behind the actual bitmap. Elemental skills keep their own hue
  // and distinct trail; the musical reflection is deliberately subdued.
  const a=energy*(elemental?.095:.23)*(0.45+.55*beatPulse),size=r*(elemental?4.5:5.2);
  stamp(g,elemental?11:palette,0,x,y,size,size,a);
  if(peakLayer>=4&&!elemental&&perf<2)stamp(g,accent,1,x,y,size*1.18,size*.58,energy*.12*accentPulse);
  finish(g);
 }
 function pickup(g,x,y){
  if(!FRAME.active||peakLayer<3||pickupStamps>=6)return;
  pickupStamps++;start(g);stamp(g,accent,0,x,y,40,40,energy*(.10+.16*accentPulse));finish(g);
 }
 // Subtle surface reflection on actors/devices and arena art, but behind
 // the real ball, its skill trail and impact labels. No per-sprite filter.
 function surface(g,W,H){
  if(!FRAME.active||peakLayer<3)return;
  start(g);
  const drift=.5+.25*Math.sin(phase*TAU/64),mix=energy*(.037+.052*beatPulse);
  stamp(g,palette,0,W*drift,H*.36,W*.78,H*.82,mix);
  if(peakLayer>=5)stamp(g,accent,0,W*(1-drift),H*.72,W*.72,H*.62,mix*.78);
  finish(g);
 }
 function foreground(g,W,H){
  if(!FRAME.active||peakLayer<2)return;
  const a=energy,beat=beatPulse,sub=peakLayer>=6?fastPulse:peakLayer>=4?accentPulse:beat;
  start(g);
  // Peripheral streams only. The central ball, enemy silhouettes, and
  // skill icons retain their exact color and hit readability.
  const n=Math.min(particleBudget,Math.round(6+peakLayer*4));
  for(let i=0;i<n;i++){
   const seed=(i*37+lastTier*17)%113;
   const side=i&1,life=fract((phase/(subdivision*12))+(seed%97)/97);
   const direction=pattern===2?1:-1;
   const y=H*(direction>0?life:1-life);
   const distance=5+(seed%15)+Math.sin(life*TAU+(i%7))*(peakLayer>=5?5:2);
   const x=side?W-distance:distance;
   const envelope=Math.sin(Math.PI*life);
   const size=(4+seed%6)*(1+peakLayer*.16);
   stamp(g,(seed+measure)%3===0?accent:palette,2,x,y,size,size,a*envelope*(.34+.44*sub));
   sparkStamps++;
  }
  // The main beat produces a pair of thin glass reflections on the frame,
  // not a repeating full-screen high-contrast flash. Higher subdivisions
  // are restricted to small peripheral sparks only.
  if(peakLayer>=3){
   const pulseY=H*(.10+.80*fract(phase/16));
   stamp(g,palette,0,1,pulseY,46,160,a*(.14+.18*beat));
   stamp(g,accent,0,W-1,H-pulseY,46,160,a*(.12+.16*beat));
  }
  if(peakLayer>=6){
   // Long glassy shard reflections suggest several moving stage lights.
   // They remain entirely in the outermost frame, not on the collision area.
   if(perf<2){
    const beatTravel=fract(phase/8);
    for(let k=0;k<(dense?2:4);k++){
     const y=H*fract(beatTravel+k*.223);
     stamp(g,k%2?accent:palette,1,k%2?W-10:10,y,48+peakLayer*3,22,a*(.12+.16*beat));
    }
   }
   const y=H*(.15+.70*fract(phase/32));
   stamp(g,accent,0,0,y,78,230,a*(.10+.12*beat));
   stamp(g,palette,0,W,H-y,78,230,a*(.10+.12*beat));
  }
  FRAME.sparks=sparkStamps;finish(g);
 }
 function snapshot(){return {...FRAME,atlasReady:ready,palette:colors[palette],accent:colors[accent],pattern,subdivision,beatPulse,accentPulse,fastPulse,maxActorStamps:lightBudget+9,maxSparks:particleBudget};}
 window.ZZComboRhythm=Object.freeze({prewarm,schedule,resetBeat,beginFrame,floor,ground,ball,pickup,foreground,surface,isActive:()=>FRAME.active,snapshot});
})();
