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
 const canvasW=1536,canvasH=512,cell=64,fieldCell=128;
 const PATTERN_NAMES=['ORBIT','IMPLOSION','EASTWARD','WESTWARD','WATERFALL','UPDRAFT','SLASH','CROSSWIND','TWIN STARS','SIDE GATES','SERPENT','STAR SHOWER'];
 const bandEdges=[40,110,200,330,530,850,1350,2200,3500,5600,9000,14000,20000];
 const bandLo=new Uint16Array(12),bandHi=new Uint16Array(12),eqTargets=new Float32Array(12),eqValues=new Float32Array(12);
 let analyser=null,analysisBus=null,analysisContext=null,spectrum=null,lastSpectrumAt=-Infinity,eqSource='idle',eqReads=0,eqStamps=0;
 let previousPattern=0,patternKey=null,patternBlend=1,patternInitialized=false;
 let atlas=null,ready=false,failed=false,media=null,hud=null,hudBeat=null;
 let scheduledAt=NaN,scheduledIndex=0,scheduledStep=60/146/4,trackEpoch=0;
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
   // Pre-painted light meter: a row of translucent bevelled LED facets,
   // with a narrow luminous core and smooth halo. Stretch this bitmap on
   // the wall; never paint hard-edged UI rectangles over gameplay.
   for(let i=0;i<colors.length;i++){
    const x=768+i*64,[r,g,b]=rgb(colors[i]),rgba=q=>'rgba('+r+','+g+','+b+','+q+')';
    a.save();a.translate(x,0);a.beginPath();a.rect(0,0,64,64);a.clip();
    const halo=a.createRadialGradient(32,32,1,32,32,31);
    halo.addColorStop(0,rgba(.64));halo.addColorStop(.43,rgba(.22));halo.addColorStop(1,rgba(0));a.fillStyle=halo;a.fillRect(0,0,64,64);
    for(let j=0;j<5;j++){
     const xx=5+j*11;
     a.fillStyle=rgba(.50);a.fillRect(xx,23,9,18);
     a.fillStyle=rgba(.88);a.fillRect(xx+1,25,7,13);
     a.fillStyle='rgba(255,255,245,.76)';a.fillRect(xx+1,25,7,3);
     a.fillStyle=rgba(.23);a.fillRect(xx+1,37,7,3);
    }
    a.restore();
   }
   // Two high-density, prepainted light-field masks per palette. Each
   // represents dozens of volumetric motes and light streaks in ONE
   // bitmap draw. The higher tiers stay rich even on the lowest FX budget.
   for(let i=0;i<colors.length;i++){
    const [r,g,b]=rgb(colors[i]),rgba=q=>'rgba('+r+','+g+','+b+','+q+')';
    const ox=i*fieldCell;
    const rand=k=>((k*733+97)%997)/997;
    const glow=(x,y,s,alpha)=>{
     const gr=a.createRadialGradient(x,y,0,x,y,s);
     gr.addColorStop(0,rgba(alpha));gr.addColorStop(.28,rgba(alpha*.48));gr.addColorStop(1,rgba(0));
     a.fillStyle=gr;a.fillRect(x-s,y-s,s*2,s*2);
    };
    const gem=(x,y,s,alpha)=>{
     a.fillStyle=rgba(alpha*.50);a.fillRect(x-s,y-s,s*2,s*2);
     a.fillStyle=rgba(alpha*.92);a.fillRect(x-s*.60,y-s*.60,s*1.20,s*1.20);
     a.fillStyle='rgba(255,255,245,'+(alpha*.82)+')';a.fillRect(x-s*.55,y-s*.55,s*.73,s*.73);
    };
    // Nebular wave: irregular luminous arc fragments plus variable-size
    // faceted particles, not an outline drawn on the game board.
    a.save();a.translate(ox,256);a.beginPath();a.rect(0,0,128,128);a.clip();
    const gr=a.createRadialGradient(64,64,16,64,64,63);
    [[0,0],[.21,.015],[.48,.055],[.63,.13],[.78,.07],[.93,.015],[1,0]].forEach(([p,q])=>gr.addColorStop(p,rgba(q)));
    a.fillStyle=gr;a.fillRect(0,0,128,128);
    for(let j=0;j<13;j++){
     const theta=rand(j+7)*TAU,rad=27+rand(j+71)*30,span=.14+rand(j+151)*.54;
     a.strokeStyle=rgba(.10+rand(j+201)*.09);a.lineWidth=3.6+rand(j+60)*2.5;a.lineCap='round';
     a.beginPath();a.arc(64,64,rad,theta,theta+span);a.stroke();
     a.strokeStyle=rgba(.38+rand(j+91)*.32);a.lineWidth=.55+rand(j+173)*.65;
     a.beginPath();a.arc(64,64,rad,theta+.04,theta+span-.02);a.stroke();
    }
    for(let j=0;j<76;j++){
     const theta=rand(j+23)*TAU,rad=25+rand(j+127)*35,px=64+Math.cos(theta)*rad,py=64+Math.sin(theta)*rad;
     const size=.35+rand(j+341)*1.1,alpha=.25+rand(j+187)*.64;
     if(j%4===0)glow(px,py,2.4+size*1.5,alpha*.52);
     gem(px,py,size,alpha);
    }
    a.restore();
    // Aurora / comet-dust field. Curved bands of coloured light with
    // luminous dust and intermittent reflections. Long glows move through
    // the backdrop while the point cores remain crisp on smaller screens.
    a.save();a.translate(ox,384);a.beginPath();a.rect(0,0,128,128);a.clip();
    for(let j=0;j<3;j++){
     const y=16+j*29;
     const beam=a.createLinearGradient(0,y-24,128,y+24);
     [[0,0],[.15,.04],[.35,.12],[.55,.22],[.77,.12],[1,0]].forEach(([p,q])=>beam.addColorStop(p,rgba(q)));
     a.fillStyle=beam;a.beginPath();a.moveTo(-8,y+30);a.bezierCurveTo(26,y-22,80,y+32,136,y-12);
     a.bezierCurveTo(84,y+49,30,y-2,-8,y+47);a.closePath();a.fill();
     a.strokeStyle=rgba(.11+j*.045);a.lineWidth=2.3;
     a.beginPath();a.moveTo(-6,y+37);a.bezierCurveTo(28,y-15,84,y+40,134,y-4);a.stroke();
    }
    for(let j=0;j<88;j++){
     const px=rand(j+11)*124+2,lane=j%3,center=17+lane*30+Math.sin(px*.052+lane*.75)*13;
     const py=center+(rand(j+129)-.5)*31;
     if(py<4||py>124)continue;
     const size=.28+rand(j+123)*1.0,alpha=.14+rand(j+231)*.56;
     if(j%5===0)glow(px,py,3.6+size,alpha*.60);
     gem(px,py,size,alpha);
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
 // A read-only branch from the BGM-only gain node. AnalyserNode has no
 // connection to the output or master bus, so neither audio level nor
 // original soundtrack changes. Sound effects never enter this branch.
 function bindMusicBus(ctx,bus){
  if(ctx===analysisContext&&bus===analysisBus)return !!analyser;
  if(analysisBus&&analyser){try{analysisBus.disconnect(analyser)}catch{}}
  analyser=null;spectrum=null;analysisContext=ctx;analysisBus=bus;lastSpectrumAt=-Infinity;eqTargets.fill(0);eqValues.fill(0);
  if(!ctx?.createAnalyser||!bus?.connect)return false;
  try{
   const node=ctx.createAnalyser();node.fftSize=512;node.smoothingTimeConstant=.57;node.minDecibels=-86;node.maxDecibels=-23;
   const hz=ctx.sampleRate/node.fftSize;
   if(!(hz>0)||!(node.frequencyBinCount>0))return false;
   spectrum=new Uint8Array(node.frequencyBinCount);
   for(let k=0;k<12;k++){
    bandLo[k]=clamp(Math.floor(bandEdges[k]/hz),0,spectrum.length-1);
    bandHi[k]=clamp(Math.ceil(bandEdges[k+1]/hz),bandLo[k]+1,spectrum.length);
   }
   bus.connect(node);analyser=node;return true;
  }catch(e){analyser=null;spectrum=null;return false;}
 }
 function resetEQ(){eqSource='idle';eqValues.fill(0);eqTargets.fill(0);lastSpectrumAt=-Infinity;}
 function sampleEQ(dt,playingAudio,audioTime){
  const liveSpectrum=playingAudio&&analyser&&spectrum&&Number.isFinite(audioTime);
  if(liveSpectrum){
   if(eqSource!=='spectrum')lastSpectrumAt=-Infinity;
   if(audioTime-lastSpectrumAt>=1/24||audioTime<lastSpectrumAt){
    try{
     analyser.getByteFrequencyData(spectrum);eqReads++;lastSpectrumAt=audioTime;
     for(let k=0;k<12;k++){
      let sum=0,max=0;const lo=bandLo[k],hi=bandHi[k];
      for(let j=lo;j<hi;j++){const v=spectrum[j]/255;sum+=v*v;if(v>max)max=v;}
      eqTargets[k]=clamp(Math.sqrt(sum/Math.max(1,hi-lo))*.62+max*.38);
     }
    }catch{eqSource='beat-clock';eqTargets.fill(0);return;}
   }
   eqSource='spectrum';
  }else{
   eqSource='beat-clock';lastSpectrumAt=-Infinity;
   // Silent playback gets a rhythmic visual proxy, explicitly not fake
   // frequency data. Low/mid/high bands use the same musical clock.
   for(let k=0;k<12;k++){
    const p=k<3?beatPulse:k<8?accentPulse:fastPulse;
    const shape=.44+.28*Math.sin(phase*TAU/(k<3?16:8)+k*.73);
    eqTargets[k]=clamp((.18+.76*p)*shape);
   }
  }
  for(let k=0;k<12;k++)eqValues[k]+=(eqTargets[k]-eqValues[k])*(1-Math.exp(-dt*(eqTargets[k]>eqValues[k]?18:8)));
 }
 function schedule(time,index,step){
  if(Number.isFinite(time)&&Number.isFinite(index)&&Number.isFinite(step)&&step>.05&&step<.2){
   scheduledAt=time;scheduledIndex=index;scheduledStep=step;
  }
 }
 function resetBeat(){scheduledAt=NaN;trackEpoch++;}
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
  renderedStamps=actorStamps=sparkStamps=pickupStamps=eqStamps=0;
  if(!enabled||!active||!ready||media?.matches){
   energy=0;live=false;lastLive=false;hudOff();patternKey=null;patternBlend=1;resetEQ();
   FRAME.active=false;FRAME.energy=0;FRAME.level=0;FRAME.source='idle';FRAME.stamps=FRAME.actors=FRAME.sparks=FRAME.budget=0;
   return false;
  }
  live=true;stage=profile(count);
  if(stage>0){lastTier=clamp(tier,0,39)|0;palette=pairs[lastTier][0];accent=pairs[lastTier][1];}
  let target=stage>0?peaks[stage]+Math.min(.016,(tier%4)*.004):0;
  // Fade into full flow immediately enough to reward a streak, decay gently
  // after loss; no pending visual timer can outlive another screen.
  if(!lastLive)energy=0;
  lastLive=true;energy+=(target-energy)*(1-Math.exp(-dt*(target>energy?6.3:3.8)));
  if(target===0&&energy<.015){energy=0;hudOff();patternKey=null;resetEQ();FRAME.active=false;FRAME.energy=0;FRAME.level=0;FRAME.source='idle';FRAME.stamps=FRAME.actors=FRAME.sparks=FRAME.budget=0;return false}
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
  // Rotate every two or three MUSICAL bars, with an uninterrupted deck
  // across song loops. A step of five traverses all 12 styles before any
  // repeat, including when a new song resets its local note counter.
  // The lookahead anchor may be in the future at a song change. Hold
  // the previous pattern until the scheduled downbeat actually arrives;
  // brief audio-clock gaps cannot skip entries in the twelve-style deck.
  const nextKey=synced&&phase>=0?wave+':audio:'+trackEpoch+':'+Math.floor(phase/32):
   !playingAudio?wave+':silent:'+Math.floor(phase/32):null;
  if(peakLayer>=3&&nextKey!==null&&nextKey!==patternKey){
   const next=patternInitialized?(pattern+5)%PATTERN_NAMES.length:((lastTier*5+wave*7)%PATTERN_NAMES.length);
   previousPattern=patternInitialized?pattern:next;pattern=next;
   patternBlend=patternKey===null?1:0;patternKey=nextKey;patternInitialized=true;
  }
  patternBlend=clamp(patternBlend+dt*2.8);
  sampleEQ(dt,playingAudio,audioTime);

  perf=clamp(perfTier,0,2)|0;dense=balls>=4||enemies>100;
  // A six-ball horde gets the same essential lighting with a cheaper
  // deterministic spatial sample. No per-actor filters or extra bloom pass.
  lightBudget=perf===2?7:perf===1||dense?12:24;
  particleBudget=perf===2?8:perf===1||dense?16:30;
  FRAME.active=true;FRAME.energy=energy;FRAME.level=peakLayer;FRAME.phase=phase;FRAME.source=synced?'audio':'silent-clock';
  FRAME.quarter=whole;FRAME.eighth=eighth;FRAME.sixteenth=sixteenth;FRAME.stamps=0;FRAME.actors=0;FRAME.sparks=0;FRAME.budget=perf===2?52:perf===1||dense?72:112;
  if(peakLayer>=3)syncHud(synced?scheduledStep:15/clamp(bpm,80,190));else hudOff();
  return true;
 }
 function stamp(g,index,row,x,y,w,h,alpha){
  if(alpha<=.006||w<=0||h<=0||renderedStamps>=FRAME.budget)return false;
  g.globalAlpha=clamp(alpha,0,.78);g.drawImage(atlas,index*64,row*64,64,64,x-w/2,y-h/2,w,h);
  renderedStamps++;FRAME.stamps=renderedStamps;return true;
 }
 function field(g,index,kind,x,y,w,h,alpha,angle=0){
  if(alpha<=.008||renderedStamps>=FRAME.budget)return;
  g.save();g.translate(x,y);if(angle)g.rotate(angle);
  g.globalAlpha=clamp(alpha,0,.81);
  g.drawImage(atlas,index*128,256+kind*128,128,128,-w/2,-h/2,w,h);
  g.restore();renderedStamps++;FRAME.stamps=renderedStamps;
 }
 function start(g){g.save();g.globalCompositeOperation='lighter';g.shadowBlur=0;g.shadowColor='transparent';}
 function finish(g){g.restore();}
 // Stage-native spectrum: rows of compact luminous segments inside the
 // side-wall margins. Each band is a genuine FFT bin group of the music.
 // At higher tiers a second mirrored spectrum is reflected on the floor.
 function meter(g,index,x,y,w,h,alpha){
  if(alpha<=.008||renderedStamps>=FRAME.budget)return;
  g.globalAlpha=clamp(alpha,0,.80);
  g.drawImage(atlas,768+index*64,0,64,64,x-w/2,y-h/2,w,h);
  renderedStamps++;eqStamps++;FRAME.stamps=renderedStamps;
 }
 function equalizer(g,W,H){
  const a=energy,step=perf===2?2:perf===1||dense?2:1,margin=peakLayer>=5?34:peakLayer>=3?27:18,n=12;
  for(let i=0;i<n;i+=step){
   const lo=i,hi=n-1-i,lv=eqValues[lo],rv=eqValues[hi],left=3+margin*Math.pow(lv,.67)*(.88+.12*beatPulse),right=3+margin*Math.pow(rv,.67)*(.88+.12*beatPulse);
   const y=90+i*(H-192)/(n-1),alpha=a*(.44+.49*beatPulse);
   meter(g,i%3?palette:accent,left*.5+1,y,left,19+peakLayer*1.25,alpha*(.48+.52*lv));
   meter(g,i%3?accent:palette,W-right*.5-1,y,right,19+peakLayer*1.25,alpha*(.48+.52*rv));
  }
  if(peakLayer>=4){
   // Floor-reflected musical spectrum behind the driver/crowd, not a
   // textual HUD. Low notes carry broad reflections; high notes flicker.
   const stride=perf===2?3:2;
   for(let i=0;i<n;i+=stride){
    const v=eqValues[i],x=36+i*(W-72)/(n-1),h=10+(peakLayer>=6?50:31)*v;
    g.save();g.translate(x,H-96-h*.5);g.rotate(-Math.PI/2);
    meter(g,i%2?palette:accent,0,0,h,22,a*(.27+.40*v)*(.60+.40*accentPulse));g.restore();
   }
  }
 }
 function paintPattern(g,W,H,id,a){
  if(a<.012)return;
  const beat=beatPulse,fast=accentPulse,period=peakLayer>=6?4:8;
  const t=fract(phase/period),q=fract(phase/period+.50),flow=fract(phase/(peakLayer>=6?16:32));
  const pulse=Math.sin(Math.PI*t),pulse2=Math.sin(Math.PI*q),angle=(measure%8)*.30+phase*.012;
  const power=a*(.37+.22*beat),second=a*(.25+.24*fast);
  // Every route has its own actual world-space origin and path. Only
  // ORBIT / IMPLOSION use a central radial field.
  switch(id){
   case 0: { // Original outward nebular wave, retained.
    const size=155+t*W*.92,r=145+q*W*.93;
    field(g,palette,0,W*.5,H*.48,size,size*.82,a*.80*pulse,angle);
    field(g,accent,0,W*.5,H*.55,r,r*.82,a*.70*pulse2,-angle*.6);
    if(peakLayer>=7){const u=fract(phase/8+.33),z=162+u*W*.62;
     field(g,(measure&1)?accent:palette,0,W*.5+Math.sin(phase*TAU/32)*W*.14,H*.35,z,z*.72,a*.48*Math.sin(Math.PI*u),angle*.8+.8);}
    field(g,palette,1,W*.5+(flow-.5)*45,H*.5,W*1.06,H*.96,power,.15);break;
   }
   case 1: { // Reverse: waves draw together toward the middle.
    const size=145+(1-t)*W*.99,r=145+(1-q)*W*.99;
    field(g,palette,0,W*.5,H*.54,size,size*.92,a*.78*pulse,-angle);
    field(g,accent,0,W*.5,H*.46,r,r*.91,a*.66*pulse2,angle+.8);
    field(g,accent,1,W*.5,H*.52,W*1.02,H*.92,second,-.26);break;
   }
   case 2: case 3: { // Horizontal lateral aurora, either direction.
    const d=id===2?1:-1,span=W*1.30,x=(d>0?-W*.15:W*1.15)+d*span*flow;
    const x2=(d>0?-W*.15:W*1.15)+d*span*fract(flow+.38);
    field(g,palette,1,x,H*.5,H*.94,W*.70,power,Math.PI/2);
    field(g,accent,1,x2,H*.5,H*.88,W*.56,second,-Math.PI/2);
    g.save();g.translate(x,H*.5);g.rotate(Math.PI/2);stamp(g,palette,1,0,0,H*.98,112,a*(.18+.19*beat));g.restore();break;
   }
   case 4: case 5: { // Top-to-bottom and bottom-to-top light curtains.
    const d=id===4?1:-1,span=H*1.26,y=(d>0?-H*.13:H*1.13)+d*span*flow;
    const y2=(d>0?-H*.13:H*1.13)+d*span*fract(flow+.4);
    field(g,palette,1,W*.5,y,W*1.16,H*.56,power,0);
    field(g,accent,1,W*.5,y2,W*1.08,H*.48,second,Math.PI);
    stamp(g,palette,1,W*.5,y,W*.94,104,a*(.20+.17*beat));break;
   }
   case 6: case 7: { // Two sweeping opposite diagonals.
    const d=id===6?1:-1,x=W*(d>0?flow:1-flow),y=H*(.13+.74*flow),opp=fract(flow+.48);
    field(g,palette,1,x,y,W*1.39,H*.53,power,d*.70);
    field(g,accent,1,W*(d>0?opp:1-opp),H*(.13+.74*opp),W*1.22,H*.52,second,d*.72);
    g.save();g.translate(x,y);g.rotate(d*.66);stamp(g,palette,1,0,0,W*1.4,97,a*(.20+.20*beat));g.restore();break;
   }
   case 8: { // Counter-rotating binary stars at opposite corners.
    const w=110+t*W*.70,r=110+q*W*.70;
    field(g,palette,0,W*.16,H*.25,w,w*.86,a*.82*pulse,angle);
    field(g,accent,0,W*.84,H*.75,r,r*.86,a*.76*pulse2,-angle);
    field(g,accent,1,W*.50,H*.51,W*1.1,H*.9,second,.42);break;
   }
   case 9: { // Wall-born, mirrored wave gates. No centre origin.
    const z=105+t*W*.92,r=105+q*W*.92;
    field(g,palette,0,-W*.05,H*.46,z,z*1.7,a*.82*pulse,angle);
    field(g,accent,0,W*1.05,H*.54,r,r*1.7,a*.78*pulse2,-angle);
    field(g,palette,1,W*.5,H*.50,H*.94,W*.77,power,Math.PI/2);break;
   }
   case 10: { // Serpentine flow: drifting S-shaped light ribbons.
    const x=W*(.5+.22*Math.sin(flow*TAU)),y=H*(.17+.66*flow),u=fract(flow+.5);
    field(g,palette,1,x,y,W*1.18,H*.51,power,.38*Math.cos(flow*TAU));
    field(g,accent,1,W*(.5+.22*Math.sin(u*TAU)),H*(.17+.66*u),W*1.16,H*.5,second,-.38*Math.cos(u*TAU));
    field(g,palette,0,x,y,W*.50,W*.44,a*.48*beat,angle);break;
   }
   case 11: { // Staggered falling star clusters, alternating sides.
    for(let k=0;k<3;k++){
     const u=fract(flow+k*.333),x=W*(k%2?.70:.32)+W*.11*Math.sin(u*TAU+k),y=H*(-.12+u*1.22);
     field(g,k%2?accent:palette,1,x,y,W*.92,H*.43,a*(.30+.25*fast),k%2?.52:-.52);
    }
    if(peakLayer>=5)field(g,accent,0,W*(.25+.50*flow),H*(.18+.64*flow),W*.56,W*.49,a*.46*pulse,-angle);break;
   }
  }
 }
 function floor(g,W,H){
  if(!FRAME.active)return;
  const a=energy,beat=beatPulse,offset=fract(phase/16);
  start(g);
  // Warm/cool opposing stage light sources. Light is behind all sprites,
  // its center is on the painted arena, never a flat white screen flash.
  stamp(g,palette,0,30+(pattern%3===1?20:0),H*.29,260,H*.80,a*(.25+.19*beat));
  stamp(g,accent,0,W-26,H*.64,286,H*.86,a*(.23+.16*beat));
  // The floor follows a musical phrase, while local glints follow tempo.
  if(peakLayer>=2){
   const sweep=pattern%3===1?1-offset:pattern%3===2?.5-.5*Math.cos(offset*TAU):offset;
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
    const direction=pattern%2?-1:1;
    g.save();g.translate(W*.5,H*.51);g.rotate(direction*(.32+.10*Math.sin(phase*TAU/64)));
    stamp(g,palette,1,0,0,W*1.10,122,a*(.15+.18*beat));g.restore();
    if(peakLayer>=6&&!dense&&perf===0){g.save();g.translate(W*.5,H*.49);g.rotate(-direction*.42);
     stamp(g,accent,1,0,0,W*1.08,100,a*(.11+.065*beat));g.restore();}
   }
  }
  if(peakLayer>=3){
   if(patternBlend<1&&previousPattern!==pattern)paintPattern(g,W,H,previousPattern,a*(1-patternBlend));
   paintPattern(g,W,H,pattern,a*patternBlend);
  }
  equalizer(g,W,H);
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
  const a=energy*(elemental?.10:.30)*(0.45+.55*beatPulse),size=r*(elemental?4.5:5.2);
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
   const direction=pattern%3===2?1:-1;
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
 function snapshot(){return {...FRAME,atlasReady:ready,palette:colors[palette],accent:colors[accent],pattern,patternName:PATTERN_NAMES[pattern],patternBlend,patternCount:PATTERN_NAMES.length,eqSource,eqReads,eqStamps,eqBands:[...eqValues],subdivision,beatPulse,accentPulse,fastPulse,maxActorStamps:lightBudget+9,maxSparks:particleBudget};}
 window.ZZComboRhythm=Object.freeze({prewarm,bindMusicBus,schedule,resetBeat,beginFrame,floor,ground,ball,pickup,foreground,surface,isActive:()=>FRAME.active,snapshot});
})();
