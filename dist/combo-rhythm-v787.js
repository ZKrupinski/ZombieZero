'use strict';
/*
 * ZOMBIE ZERO / RHYTHM LIGHTING
 * A purely visual instrument driven by the already scheduled original BGM.
 * No audio generation, playback rate changes, physics, scoring or actor edits.
 * Every frame reuses a small bitmap atlas and pooled, live projected vector geometry.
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
 const peaks=[0,.27,.44,.62,.79,.925,.963,.992];
 const gates=[0,5,15,30,50,100,300,1000];
 const canvasW=1536,canvasH=640,cell=64,fieldCell=128;
 const PATTERN_NAMES=['ORBIT','DOUBLE HALO','NORTH BLOOM','SOUTH BLOOM','LEFT BLOOM','RIGHT BLOOM','DIAGONAL ECHO','CROSS ECHO','TWIN STARS','SIDE GATES','TRIPLE HALO','STAR SHOWER'];
 // Phrase styles specify only small LOCAL offsets and diameter around an
 // actual recent enemy impact. No absolute screen-position origins.
 const origins=[[.50,.49,1.00],[.50,.52,.89],[.43,.26,.87],[.57,.72,.93],[.23,.51,.88],[.77,.46,.88],[.32,.30,.95],[.68,.70,.94],[.25,.32,.80],[.10,.50,.88],[.50,.45,1.09],[.65,.30,.78]];
 const waveColors=['#32ffb1','#37aaff','#ffbd35','#ff3fa4','#9860ff','#ff742c','#19eaff','#a6ff33','#ff6555','#5775ff','#ef83ff','#e6ff8b'];
 const eqPalette=['#ff315f','#ff782e','#ffe13d','#bbff38','#35fa77','#19eecb','#20cfff','#4380ff','#8254ff','#c943ff','#ff4fc8','#ff8a63'];
 const bandEdges=[40,110,200,330,530,850,1350,2200,3500,5600,9000,14000,20000];
 const bandLo=new Uint16Array(12),bandHi=new Uint16Array(12),eqTargets=new Float32Array(12),eqValues=new Float32Array(12);
 let analyser=null,analysisBus=null,analysisContext=null,spectrum=null,lastSpectrumAt=-Infinity,eqSource='idle',eqReads=0,eqStamps=0;
 let previousPattern=0,patternKey=null,patternBlend=1,patternInitialized=false;
 let atlas=null,ready=false,failed=false,media=null,hud=null,hudBeat=null;
 let scheduledAt=NaN,scheduledIndex=0,scheduledStep=60/146/4,trackEpoch=0;
 let energy=0,lastClock=NaN,lastTier=0,lastLive=false,live=false;
 let phase=0,whole=0,eighth=0,sixteenth=0,measure=0,stage=0,palette=0,accent=1,pattern=0,subdivision=4;
 let beatPulse=0,accentPulse=0,fastPulse=0,peakLayer=0,perf=0,dense=false,lightBudget=0,particleBudget=0;
 let kickPulse=0,bassPulse=0,snarePulse=0,kickAge=0,bassAge=0,snareAge=0,kickIndex=0,priorKickAge=Infinity,priorKickIndex=0,bossBeat=false,eqSpan=0;
 let bassStrength=0,trebleStrength=0,flashPulse=0;
 // On a genuine combo break, release the existing light into a single
 // bright fracture and a longer, smoothly decaying tail. No white flash.
 const BREAK_DURATION=1.34;
 let priorStage=0,priorWave=-1,breakAt=-Infinity,breakAge=Infinity,breakFrom=0,breakLevel=0,breakX=0,breakY=0,breakHasImpact=false,breakShards=0,breakGlint=0;
 function resetBreak(){breakAt=-Infinity;breakAge=Infinity;breakFrom=breakLevel=breakShards=breakGlint=0;breakHasImpact=false;}
 // Gradual fever lift at every band, already energetic by 50 and near
 // peak at 100. This is local additive glow, not a whole-screen flash.
 const lightGain=()=>1.24+energy*.82+breakGlint*.37;
 const cameraGain=count=>media?.matches||!Number.isFinite(count)||count<5?1:1+1.30*Math.sqrt(clamp((count-4)/96));
 function fracture(g,W,H){
  if(breakAge>=BREAK_DURATION||breakAge<0)return;
  const u=clamp(breakAge/BREAK_DURATION),n=perf===2?8:perf===1||dense?12:24;
  const opacity=Math.pow(1-u,1.55)*(.74+.26*breakGlint)*Math.min(1,breakFrom*1.1);
  start(g);
  for(let i=0;i<n;i++){
   // Fragments begin on the actual spectral rails and (when still
   // available) the prior impact's light rim. Never seed empty lower space.
   const seed=(i*73+lastTier*29)%131,side=i&1,fromRing=breakHasImpact&&i%3!==0;
   const angle=i*2.399963+seed*.021,travel=1-Math.exp(-breakAge*3.0);
   const dx=Math.cos(angle),dy=Math.sin(angle);
   const x=fromRing?breakX+dx*(25+travel*(75+seed%70)):(side?W-1:1)+(side?-1:1)*(7+seed%19+travel*(18+seed%25));
   const y=fromRing?breakY+dy*(24+travel*(62+seed%50)):(.08+(seed%83)/100)*H+Math.sin(angle)*travel*28;
   const size=(2.0+seed%5*.62)*(1-u*.75);
   if(x<0||x>W||y<0||y>H||fromRing&&y+size*3>H*.69)continue;
   const a=opacity*(.6+.4*Math.sin(angle+1.57)**2);
   g.save();g.translate(x,y);g.rotate(angle+breakAge*(side?4:-4));
   g.fillStyle=waveColors[(palette+i%3*3)%12];g.globalAlpha=a*.30;g.fillRect(-size*1.9,-size*.9,size*3.8,size*1.8);
   g.fillStyle=colors[(palette+i%3*3)%12];g.globalAlpha=a*.9;g.beginPath();g.moveTo(-size,-size*.6);g.lineTo(size*1.2,-size);g.lineTo(size*.65,size*.85);g.lineTo(-size*.8,size*.45);g.closePath();g.fill();
   g.fillStyle='#fffce5';g.globalAlpha=a*.76;g.fillRect(-size*.7,-size*.55,size*1.35,Math.max(.65,size*.32));g.restore();breakShards++;
  }
  finish(g);
 }
 const lastImpact={x:0,y:0,time:-Infinity,wave:-1};
 const kickAnchor={x:0,y:0,valid:false,index:NaN,epoch:-1,wave:-1,source:false};
 const outgoingAnchor={x:0,y:0,valid:false,index:NaN,epoch:-1,wave:-1,source:false};
 let ringCount=0,ringBottom=0,ringOffset=0,sweepCount=0,sweepBottom=0;const contactLifetime=1.10;
 // Real impact firework geometry: a small fixed pool, not a sprite sheet.
 // Each point has independent velocity, ballistic height, lifetime and 3D
 // spin. Geometry is projected onto the existing Canvas2D board at its
 // actual backing resolution, without a second canvas or a WebGL context.
 const FIRE_CAP=84,EVENT_CAP=8;
 const firePool=Array.from({length:FIRE_CAP},()=>({born:-Infinity,life:0,wave:-1,x:0,y:0,vx:0,vy:0,vz:0,size:0,yaw:0,pitch:0,roll:0,spin:0,kind:0,color:0}));
 const hitQueue=Array.from({length:EVENT_CAP},()=>({x:0,y:0,time:0,wave:-1}));
 let eventRead=0,eventWrite=0,fireWave=-1,fireClock=0,lastFireAt=-Infinity,fireSeed=7619,fireLimit=0;
 let fireCount=0,fireCubes=0,fireDots=0,fireTrails=0,fireBottom=0,fireReach=0,fireWide=0,fireOriginX=0,fireOriginY=0,fireEmitted=0;
 const burstSizes=[0,7,15,23,34,48,55,60];
 let bloomCount=0,bloomBottom=0,bloomDiameter=0,bloomAlpha=0,bloomOriginX=0,bloomOriginY=0;
 const vertices=new Float32Array(16);
 // Counterclockwise face indices viewed from outside. Positive winding in
 // screen projection faces the camera; three illuminated faces per cube.
 const cubeFaces=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]];
 const cubeSigns=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
 const fireRandom=()=>{fireSeed=(Math.imul(fireSeed,1664525)+1013904223)>>>0;return fireSeed/4294967296;};
 function clearFire(clearEvents=true){
  for(const p of firePool)p.born=-Infinity;
  if(clearEvents)eventRead=eventWrite;
  lastFireAt=-Infinity;fireEmitted=0;
 }
 function emitFire(clock,wave,hit){
  const high=peakLayer,capacity=dense?Math.min(fireLimit,perf===2?12:20):fireLimit;
  let available=0;
  for(const p of firePool)if(p.wave!==wave||clock-p.born>=p.life)available++;
  const n=Math.min(burstSizes[high],available,capacity);
  if(n<1)return;
  const initial=fireRandom()*TAU,boost=.74+high*.14;
  let k=0,liveCount=0;
  for(const p of firePool)if(p.wave===wave&&clock-p.born<p.life)liveCount++;
  for(const p of firePool){
   if(k>=n||liveCount>=fireLimit)break;
   if(p.wave===wave&&clock-p.born<p.life)continue;
   const direction=initial+k*2.399963+(fireRandom()-.5)*.43;
   // Give the outer particles approximately the same radius as the
   // beat-driven ring (~150–175 logical pixels at high combo). The
   // velocity distribution keeps a dense inner core AND a wide shell.
   const speed=(135+fireRandom()*270)*boost;
   const kind=k%4===0||high>=5&&k%4===1?1:0;
   p.born=hit.time;p.life=.49+fireRandom()*.34+high*.032;p.wave=wave;
   p.x=hit.x;p.y=hit.y;p.vx=Math.cos(direction)*speed;p.vy=Math.sin(direction)*speed*.90;
   p.vz=(19+fireRandom()*47)*boost;p.size=(kind?2.1+fireRandom()*2.5:1.0+fireRandom()*1.7)*(1+high*.085);
   p.kind=kind;p.color=(k%7===0?(palette+5)%12:k%3===0?accent:palette);
   p.yaw=fireRandom()*TAU;p.pitch=fireRandom()*TAU;p.roll=fireRandom()*TAU;
   p.spin=(fireRandom()>.5?1:-1)*(2.8+fireRandom()*5.6);
   k++;liveCount++;
  }
  if(k){fireOriginX=hit.x;fireOriginY=hit.y;fireEmitted+=k;lastFireAt=clock;}
 }
 function updateFire(clock,wave){
  if(fireWave!==wave){clearFire(false);fireWave=wave;}
  fireClock=clock;
  fireLimit=perf===2?22:perf===1||dense?40:72;
  // Select the newest genuine contact in a burst window. Continuous
  // multi-ball impacts cannot allocate, grow the pool, or flood the field.
  let hit=null;
  while(eventRead!==eventWrite){
   const q=hitQueue[eventRead%EVENT_CAP];eventRead++;
   if(q.wave===wave&&clock-q.time>=-.002&&clock-q.time<.15&&q.y<=710*.66)hit=q;
  }
  if(hit&&stage>0&&clock-lastFireAt>=Math.max(.085,.19-peakLayer*.014))emitFire(clock,wave,hit);
 }
 function projectCube(g,x,y,size,t,p,brightness){
  // Euler rotation of eight actual 3D vertices, perspective projection.
  // View along +z toward the eye. No image, scaling stamp, or shadowBlur.
  const a=p.yaw+t*p.spin,b=p.pitch+t*p.spin*.73,r=p.roll+t*p.spin*.39;
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cr=Math.cos(r),sr=Math.sin(r);
  for(let i=0;i<8;i++){
   const v=cubeSigns[i],xx=v[0]*ca+v[2]*sa,zz=-v[0]*sa+v[2]*ca;
   const yy=v[1]*cb-zz*sb,z=v[1]*sb+zz*cb;
   const perspective=1/(1-z*.12);
   vertices[i*2]=x+(xx*cr-yy*sr)*size*perspective;
   vertices[i*2+1]=y+(xx*sr+yy*cr)*size*perspective;
  }
  // A low-alpha expanded silhouette supplies an additive glow; three
  // individually shaded faces form a sharp, rotating luminous solid.
  g.fillStyle=waveColors[p.color];g.globalAlpha=brightness*.23;
  g.beginPath();g.moveTo(x-size*2.8,y);g.lineTo(x,y-size*2.8);g.lineTo(x+size*2.8,y);g.lineTo(x,y+size*2.8);g.closePath();g.fill();
  let faces=0;
  for(let j=0;j<6;j++){
   const f=cubeFaces[j],a=f[0]*2,b=f[1]*2,c=f[2]*2,d=f[3]*2;
   const winding=(vertices[b]-vertices[a])*(vertices[c+1]-vertices[a+1])-(vertices[b+1]-vertices[a+1])*(vertices[c]-vertices[a]);
   if(winding<=0)continue;
   g.fillStyle=j%3===0?'#fff9df':waveColors[p.color];
   g.globalAlpha=brightness*(j%3===0?1:j%3===1?.90:.51);
   g.beginPath();g.moveTo(vertices[a],vertices[a+1]);g.lineTo(vertices[b],vertices[b+1]);g.lineTo(vertices[c],vertices[c+1]);g.lineTo(vertices[d],vertices[d+1]);g.closePath();g.fill();faces++;
  }
  return faces;
 }
 function impactFireworks(g,W,H){
  if(!FRAME.active||!fireLimit)return;
  let used=0;const lane=H*.70;
  const stride=Math.max(1,Math.ceil(firePool.reduce((n,p)=>n+(p.wave===fireWave&&fireClock-p.born<p.life?1:0),0)/fireLimit));
  let index=0;
  start(g);g.lineCap='round';g.lineJoin='round';
  for(const p of firePool){
   const t=fireClock-p.born;
   if(p.wave!==fireWave||t<0||t>=p.life)continue;
   if(index++%stride!==0||used>=fireLimit)continue;
   const u=t/p.life,drag=(1-Math.exp(-1.7*t))/1.7;
   // Independent ballistic lift gives a 3D sense of depth without
   // distorting the sprites. As sparks fall, their cores contract.
   const z=Math.max(0,p.vz*t-49*t*t);
   const perspective=1+z*.006;
   const x=p.x+p.vx*drag,y=p.y+p.vy*drag-z;
   const size=p.size*perspective*(1-.53*u);
   const laneFade=clamp((lane-y)/42);
   if(x<-14||x>W+14||y<-20||y+size*3.1>=lane||laneFade<=0)continue;
   const power=Math.pow(1-u,.64)*Math.min(1,.48+u*12)*(.62+.15*kickPulse+.11*snarePulse+.40*flashPulse);
   const brightness=clamp(power*laneFade*(.84+energy*.36)*lightGain(),0,1);
   if(brightness<.018)continue;
   // Tapered vector streaks: direction from actual travel, never a
   // screen-wide beam. Wide dim color and a crisp hot inner core.
   const back=Math.min(t,.048+.026*energy),tailDrag=(1-Math.exp(-1.7*(t-back)))/1.7;
   const tailX=p.x+p.vx*tailDrag,tailY=p.y+p.vy*tailDrag-Math.max(0,p.vz*(t-back)-49*(t-back)*(t-back));
   if(back>.012&&tailY+size*1.2<lane){
    g.strokeStyle=waveColors[p.color];g.globalAlpha=brightness*.34;g.lineWidth=size*2.8;
    g.beginPath();g.moveTo(tailX,tailY);g.lineTo(x,y);g.stroke();
    g.strokeStyle=colors[p.color];g.globalAlpha=brightness*.88;g.lineWidth=Math.max(.75,size*.78);
    g.beginPath();g.moveTo(tailX,tailY);g.lineTo(x,y);g.stroke();fireTrails++;
   }
   // A true soft halo for selected real particles, using the one
   // prewarmed lens. Dense/low detail keeps the stepped additive rings
   // and the shared radial bloom, without increasing particle work.
   if(peakLayer>=3&&perf===0&&!dense&&used%4===0&&y+size*4<lane)
    stamp(g,p.color,0,x,y,size*8,size*8,brightness*.48);
   if(p.kind&&size>1.05){projectCube(g,x,y,size,t,p,brightness);fireCubes++;}
   else{
    // Crisp point with a small, soft-looking stepped vector corona.
    g.fillStyle=waveColors[p.color];g.globalAlpha=brightness*.24;
    g.beginPath();g.arc(x,y,size*3.1,0,TAU);g.fill();
    g.globalAlpha=brightness*.57;g.beginPath();g.arc(x,y,size*1.65,0,TAU);g.fill();
    g.fillStyle='#fffef0';g.globalAlpha=brightness;g.beginPath();g.arc(x,y,Math.max(.75,size*.80),0,TAU);g.fill();fireDots++;
   }
   const reach=Math.hypot(x-p.x,y-p.y);
   fireReach=Math.max(fireReach,reach);if(reach>=90)fireWide++;
   fireBottom=Math.max(fireBottom,y+size*3.1,back>.012&&tailY+size*1.2<lane?tailY+size*1.2:0);used++;
  }
  fireCount=used;finish(g);
 }

 function noteImpact(x,y,time,wave){
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(time)||!Number.isFinite(wave))return;
  lastImpact.x=x;lastImpact.y=y;lastImpact.time=time;lastImpact.wave=wave;
  const q=hitQueue[eventWrite%EVENT_CAP];q.x=x;q.y=y;q.time=time;q.wave=wave;
  eventWrite++;if(eventWrite-eventRead>EVENT_CAP)eventRead=eventWrite-EVENT_CAP;
 }
 function clearAnchors(clearImpact=false){
  kickAnchor.valid=outgoingAnchor.valid=false;kickAnchor.index=outgoingAnchor.index=NaN;
  if(clearImpact){lastImpact.time=-Infinity;lastImpact.wave=-1;}
 }
 function chooseKickAnchor(clock,wave,synced){
  if(kickAnchor.index===kickIndex&&kickAnchor.epoch===trackEpoch&&kickAnchor.wave===wave&&kickAnchor.source===synced)return;
  // Freeze the contact at the musical onset. The previous wave keeps its
  // own authentic position when a second hit arrives before it decays.
  Object.assign(outgoingAnchor,kickAnchor);
  outgoingAnchor.valid=kickAnchor.valid&&kickAnchor.index===priorKickIndex&&kickAnchor.epoch===trackEpoch&&kickAnchor.wave===wave&&kickAnchor.source===synced;
  const age=clock-lastImpact.time;
  Object.assign(kickAnchor,{index:kickIndex,epoch:trackEpoch,wave,source:synced,
   valid:lastImpact.wave===wave&&age>=-.002&&age<=contactLifetime,
   x:lastImpact.x,y:lastImpact.y});
 }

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
    for(const [at,alpha] of [[0,.96],[.16,.81],[.36,.47],[.63,.18],[.86,.035],[1,0]])gr.addColorStop(at,rgba(alpha));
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
    for(const [width,alpha] of [[12,.065],[9,.10],[6,.17],[3.5,.32],[1.65,.84]]){
     oct();a.strokeStyle=rgba(alpha);a.lineWidth=width;a.lineJoin='bevel';a.stroke();
    }
    a.restore();
   }
   // Continuous spectral rails: a saturated vertical light blade, soft
   // inward glow, and glassy edge. No miniature horizontal LED islands.
   for(let i=0;i<colors.length;i++){
    const x=768+i*64,[r,g,b]=rgb(eqPalette[i]),rgba=q=>'rgba('+r+','+g+','+b+','+q+')';
    a.save();a.translate(x,0);a.beginPath();a.rect(0,0,64,64);a.clip();
    const gr=a.createLinearGradient(0,0,64,0);
    [[0,.96],[.09,1],[.22,.93],[.38,.77],[.55,.46],[.78,.15],[1,0]].forEach(([p,q])=>gr.addColorStop(p,rgba(q)));
    a.fillStyle=gr;a.fillRect(0,0,64,64);
    const core=a.createLinearGradient(0,0,13,0);
    [[0,.12],[.26,.68],[.55,.34],[1,0]].forEach(([p,q])=>core.addColorStop(p,'rgba(255,255,246,'+q+')'));
    a.fillStyle=core;a.fillRect(0,0,13,64);
    // Tiny transverse highlights add material without interrupting coverage.
    a.fillStyle=rgba(.28);a.fillRect(0,0,29,2);a.fillRect(0,62,29,2);
    a.restore();
   }
   // Two high-density, prepainted light-field masks per palette. Each
   // represents dozens of volumetric motes and light streaks in ONE
   // bitmap draw. The higher tiers stay rich even on the lowest FX budget.
   for(let i=0;i<colors.length;i++){
    const [r,g,b]=rgb(waveColors[i]),rgba=q=>'rgba('+r+','+g+','+b+','+q+')';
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
    [[0,0],[.21,.018],[.48,.075],[.63,.17],[.78,.10],[.93,.018],[1,0]].forEach(([p,q])=>gr.addColorStop(p,rgba(q)));
    a.fillStyle=gr;a.fillRect(0,0,128,128);
    for(let j=0;j<3;j++){
     const rad=42+j*8;
     a.strokeStyle=rgba(.18+j*.048);a.lineWidth=8-j; a.beginPath();a.arc(64,64,rad,0,TAU);a.stroke();
     a.strokeStyle=rgba(.54+j*.105);a.lineWidth=1.8; a.beginPath();a.arc(64,64,rad,.14+j*.34,TAU-.25+j*.34);a.stroke();
    }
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
     [[0,0],[.15,.055],[.35,.16],[.55,.28],[.77,.16],[1,0]].forEach(([p,q])=>beam.addColorStop(p,rgba(q)));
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
    // One prepainted radial explosion per palette. Fine luminous rays
    // spread into separated particles and individual glows; the empty
    // intervals keep the actual sprites readable. This extra atlas row
    // is generated only once, before the stage.
    a.save();a.translate(ox,512);a.beginPath();a.rect(0,0,128,128);a.clip();
    for(let j=0;j<32;j++){
     const theta=j*TAU/32+(rand(j+445)-.5)*.12;
     const ca=Math.cos(theta),sa=Math.sin(theta);
     const inner=10+rand(j+173)*12,outer=43+rand(j+379)*17;
     const x1=64+ca*inner,y1=64+sa*inner,x2=64+ca*outer,y2=64+sa*outer;
     const ray=a.createLinearGradient(x1,y1,x2,y2);
     [[0,0],[.19,.14],[.43,.82],[.76,.57],[1,0]].forEach(([at,q])=>ray.addColorStop(at,rgba(q)));
     a.strokeStyle=ray;a.lineCap='round';
     a.lineWidth=4.0+rand(j+507)*2.4;a.globalAlpha=.33;
     a.beginPath();a.moveTo(x1,y1);a.lineTo(x2,y2);a.stroke();
     a.lineWidth=.75+rand(j+607)*.95;a.globalAlpha=1;
     a.beginPath();a.moveTo(x1,y1);a.lineTo(x2,y2);a.stroke();
     const tip=inner+(outer-inner)*(.53+rand(j+809)*.33),px=64+ca*tip,py=64+sa*tip;
     glow(px,py,3.0+rand(j+137)*2.5,.57);
     gem(px,py,.52+rand(j+47)*.9,.91);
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
 function setBossBeat(boss){bossBeat=!!boss;}
 function resetBeat(){scheduledAt=NaN;trackEpoch++;}
 // These are precisely the percussion and bass trigger positions in the
 // original music() scheduler, including its syncopated kick on step 6.
 // Envelopes use elapsed AUDIO seconds, not a separate animation timer.
 function drumAge(p,notes){
  const sub=((p%16)+16)%16;
  let age=16;
  for(const n of notes)age=Math.min(age,(sub-n+16)%16);
  return age;
 }
 const normalKicks=[0,6,8],bossKicks=[0,6,8,10],snares=[4,12];
 const beatEnvelope=(seconds,attack,decay)=>seconds<attack?(.42+.58*seconds/attack):Math.exp(-(seconds-attack)/decay);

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
  if(Number.isFinite(lastClock)&&clock<lastClock){clearAnchors(true);clearFire();resetBreak();priorStage=0;priorWave=-1;}
  lastClock=clock;
  renderedStamps=actorStamps=sparkStamps=pickupStamps=eqStamps=eqSpan=ringCount=ringBottom=ringOffset=sweepCount=sweepBottom=0;
  fireCount=fireCubes=fireDots=fireTrails=fireBottom=fireReach=fireWide=breakShards=bloomCount=bloomBottom=bloomDiameter=bloomAlpha=0;
  if(!enabled||!active||!ready||media?.matches){
   energy=0;live=false;lastLive=false;resetBreak();priorStage=0;priorWave=-1;hudOff();patternKey=null;patternBlend=1;kickPulse=bassPulse=snarePulse=flashPulse=eqSpan=0;clearAnchors(true);clearFire();resetEQ();
   FRAME.active=false;FRAME.energy=0;FRAME.level=0;FRAME.source='idle';FRAME.stamps=FRAME.actors=FRAME.sparks=FRAME.budget=0;
   return false;
  }
  live=true;stage=profile(count);
  if(priorWave!==wave){resetBreak();priorStage=0;}
  if(stage>0){
   if(breakAt!==-Infinity)resetBreak();
  }else if(priorStage>0&&lastLive&&energy>.06){
   breakAt=clock;breakFrom=energy;breakLevel=priorStage;
   breakHasImpact=lastImpact.wave===wave&&clock-lastImpact.time>=0&&clock-lastImpact.time<=contactLifetime&&lastImpact.y<710*.62;
   breakX=lastImpact.x;breakY=lastImpact.y;
  }
  priorStage=stage;priorWave=wave;
  breakAge=clock-breakAt;
  breakGlint=breakAge>=0&&breakAge<.19?Math.exp(-breakAge/.075):0;
  if(stage>0){lastTier=clamp(tier,0,39)|0;palette=pairs[lastTier][0];accent=pairs[lastTier][1];}
  let target=stage>0?Math.min(.999,peaks[stage]+Math.min(.012,(tier%4)*.003)):0;
  // Fade into full flow immediately enough to reward a streak, decay gently
  // after loss; no pending visual timer can outlive another screen.
  if(!lastLive)energy=0;
  lastLive=true;
  if(stage===0&&breakAge>=0&&breakAge<BREAK_DURATION){
   energy=breakFrom*Math.pow(1-breakAge/BREAK_DURATION,1.45);
  }else if(stage===0&&breakAt!==-Infinity){
   energy=0;resetBreak();
  }else energy+=(target-energy)*(1-Math.exp(-dt*(target>energy?6.3:3.8)));
  if(target===0&&energy<.015&&breakAge>=BREAK_DURATION){energy=0;hudOff();patternKey=null;clearAnchors();clearFire();resetEQ();flashPulse=0;FRAME.active=false;FRAME.energy=0;FRAME.level=0;FRAME.source='idle';FRAME.stamps=FRAME.actors=FRAME.sparks=FRAME.budget=0;return false}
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
  peakLayer=stage||(breakAge<BREAK_DURATION?breakLevel:Math.max(1,Math.round(energy*7)));subdivision=peakLayer>=6?1:peakLayer>=4?2:4;
  // Rotate every two or three MUSICAL bars, with an uninterrupted deck
  // across song loops. A step of five traverses all 12 styles before any
  // repeat, including when a new song resets its local note counter.
  // The lookahead anchor may be in the future at a song change. Hold
  // the previous pattern until the scheduled downbeat actually arrives;
  // brief audio-clock gaps cannot skip entries in the twelve-style deck.
  const nextKey=synced&&phase>=0?wave+':audio:'+trackEpoch+':'+Math.floor(phase/32):
   !playingAudio?wave+':silent:'+Math.floor(phase/32):null;
  if(stage>0&&peakLayer>=3&&nextKey!==null&&nextKey!==patternKey){
   const next=patternInitialized?(pattern+5)%PATTERN_NAMES.length:((lastTier*5+wave*7)%PATTERN_NAMES.length);
   previousPattern=patternInitialized?pattern:next;pattern=next;
   patternBlend=patternKey===null?1:0;patternKey=nextKey;patternInitialized=true;
  }
  patternBlend=clamp(patternBlend+dt*2.8);
  sampleEQ(dt,playingAudio,audioTime);
  const step=synced?scheduledStep:15/clamp(bpm,80,190);
  const ka=drumAge(phase,bossBeat?bossKicks:normalKicks);
  kickAge=ka*step;bassAge=fract(phase/2)*2*step;snareAge=drumAge(phase,snares)*step;
  kickIndex=Math.floor(phase-ka+1e-5);
  // Adjacent syncopated kicks are 2 sixteenths apart. Retain exactly
  // one preceding wave to finish its existing decay across the onset.
  const note=((kickIndex%16)+16)%16,kicks=bossBeat?bossKicks:normalKicks;
  let gap=16;
  for(const k of kicks){const d=(note-k+16)%16;if(d>0&&d<gap)gap=d;}
  priorKickIndex=kickIndex-gap;priorKickAge=kickAge+gap*step;
  if(stage>0)chooseKickAnchor(clock,wave,synced);
  bassStrength=eqSource==='spectrum'?clamp((eqValues[0]+eqValues[1]+eqValues[2])/3):.52;
  trebleStrength=eqSource==='spectrum'?clamp((eqValues[7]+eqValues[8]+eqValues[9])/3):.42;
  kickPulse=beatEnvelope(kickAge,.018,.115)*(.73+.27*bassStrength);
  bassPulse=beatEnvelope(bassAge,.014,.083)*(.55+.45*bassStrength);
  snarePulse=beatEnvelope(snareAge,.012,.075)*(.72+.28*trebleStrength);
  // A short, beat-locked light accent rather than a full-screen strobe.
  // Kick and snare strike their actual audio timestamps; faster bass
  // subdivisions become noticeable at higher streaks. Only existing
  // localized lights, spark cores and peripheral EQ are modulated.
  const kickGlint=beatEnvelope(kickAge,.010,.043);
  const snareGlint=.84*beatEnvelope(snareAge,.008,.037);
  const bassGlint=(peakLayer>=4?.68:.26)*beatEnvelope(bassAge,.009,.032);
  flashPulse=clamp(Math.max(kickGlint,snareGlint,bassGlint)*(.70+.30*energy));



  perf=clamp(perfTier,0,2)|0;dense=balls>=4||enemies>100;
  updateFire(clock,wave);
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
  g.globalAlpha=clamp(alpha*lightGain(),0,.96);g.drawImage(atlas,index*64,row*64,64,64,x-w/2,y-h/2,w,h);
  renderedStamps++;FRAME.stamps=renderedStamps;return true;
 }
 function field(g,index,kind,x,y,w,h,alpha,angle=0){
  if(alpha<=.008||renderedStamps>=FRAME.budget)return;
  g.save();g.translate(x,y);if(angle)g.rotate(angle);
  g.globalAlpha=clamp(alpha*lightGain(),0,1);
  g.drawImage(atlas,index*128,256+kind*128,128,128,-w/2,-h/2,w,h);
  g.restore();renderedStamps++;FRAME.stamps=renderedStamps;
 }
 function start(g){g.save();g.globalCompositeOperation='lighter';g.shadowBlur=0;g.shadowColor='transparent';}
 function finish(g){g.restore();}
 // Full-height mirrored multicolour spectral walls. The spectrum is
 // segmented by actual frequency bands, but luminous coverage is continuous
 // from y=0 to H. A wide bass-driven inward halo and clear glassy rail
 // leave the central collision area readable. Low detail merges adjacent
 // frequency bins, preserving full height rather than leaving gaps.
 function meter(g,index,x,y,w,h,alpha,mirror=false){
  if(alpha<=.008||renderedStamps>=FRAME.budget)return;
  g.save();g.translate(x,y);if(mirror)g.scale(-1,1);
  g.globalAlpha=clamp(alpha*lightGain(),0,1);
  g.drawImage(atlas,768+index*64,0,64,64,0,0,w,h);
  g.restore();renderedStamps++;eqStamps++;FRAME.stamps=renderedStamps;
 }
 function equalizer(g,W,H){
  const step=perf===2||perf===1||dense?2:1,n=12;
  const reach=[0,32,41,54,70,86,92,94][peakLayer]||28;
  for(let i=0;i<n;i+=step){
   let lv=0,rv=0;
   for(let j=0;j<step;j++){lv=Math.max(lv,eqValues[i+j]);rv=Math.max(rv,eqValues[n-1-i-j]);}
   const y=i*H/n,h=step*H/n;
   // The kick expands the rail, bass adds body, actual FFT sets the
   // silhouette. Each band's luminosity also follows its own signal.
   const width=v=>Math.min(W*.20,8+reach*(.23+.66*Math.pow(v,.65)+.25*kickPulse+.13*bassPulse));
   const alpha=v=>energy*(.45+.34*v+.20*kickPulse+.08*snarePulse)*(.78+.68*flashPulse);
   const shift=Math.floor(lastTier/3)%12;
   meter(g,(i+shift)%12,0,y,width(lv),h,alpha(lv));
   meter(g,(n-1-i+shift)%12,W,y,width(rv),h,alpha(rv),true);
  }
  eqSpan=H;
 }
 // Keep the center within ~45 logical pixels of a real enemy hit.
 // Reduce diameter and luminance as a zombie approaches the driver.
 // The lowest 24% of the field is reserved for aiming and reading the ball.
 function drawContactRing(g,W,H,anchor,id,index,age,a,previous=false){
  if(!anchor.valid||anchor.y>H*.72||age>=.43||a<.012)return;
  const [ox,oy,scale]=origins[id];
  const x=clamp(anchor.x+(ox-.5)*32,0,W),y=clamp(anchor.y+(oy-.5)*24,0,H*.72);
  const zone=clamp(1-(Math.max(0,y-H*.43))/(H*.31),.24,1);
  const sizeLimit=yy=>Math.min(W*.78,Math.max(52,2*(H*.69-yy)));
  const life=clamp(age/.43),travel=1-Math.pow(1-life,1.6);
  const fade=Math.pow(1-life,.70),hit=a*zone*fade*(.75+.32*bassStrength+.42*flashPulse);
  // All radial draws share the local contact constraint. The upper limit
  // applies even to echo and bass; nothing flashes in an empty player lane.
  const draw=(color,xx,yy,desired,alpha,angle,small=false)=>{
   xx=clamp(xx,0,W);yy=clamp(yy,0,H*.72);
   const z=Math.min(desired,sizeLimit(yy)),before=renderedStamps;
   if(small)stamp(g,color,3,xx,yy,z,z*.90,alpha);
   else field(g,color,0,xx,yy,z,z*.91,alpha,angle);
   if(renderedStamps>before){ringCount++;ringBottom=Math.max(ringBottom,yy+z*.5);ringOffset=Math.max(ringOffset,Math.hypot(xx-anchor.x,yy-anchor.y));}
  };
  draw(palette,x,y,(102+W*.82*travel)*scale,hit,(index%32)*.08);
  const echo=clamp((age-.045)/.36);
  if(peakLayer>=3&&age>=.045&&echo<1&&(!previous||perf===0&&!dense))
   draw(accent,x,y,(59+W*.69*(1-Math.pow(1-echo,1.5)))*scale,a*zone*(.70+.30*flashPulse)*Math.pow(1-echo,.9),-(index%16)*.13);
  if(previous)return;
  const bLife=clamp(bassAge/.22);
  if(peakLayer>=3&&bLife<1)draw(accent,x,y,(58+W*.32*Math.sqrt(bLife))*scale,a*zone*(.15+.29*bassPulse)*(1-bLife),0,true);
  if(peakLayer>=4){
   // Preserve the 12 phrase silhouettes with paired/clustered rings
   // around this hit only; no mirrored pulse in empty lower field.
   const dx=(ox<.5?1:-1)*(id===8||id===9?29:21),dy=(oy<.5?1:-1)*17,q=clamp(snareAge/.29);
   if(id>=6){
    draw(accent,x+dx,y+dy,75+W*.47*travel,hit*.64,-(index%24)*.12);
   }else if(q<1){
    draw(accent,x-dx*.60,y-dy*.50,58+W*.32*q,a*zone*.40*snarePulse,0,true);
   }
   if((id===10||id===11)&&peakLayer>=6)
    draw((palette+5)%12,x-dx,y-dy,66+W*.35*travel,hit*.48,.4);
  }
 }
 // A secondary, beat-shaped satin ribbon remains, as requested. It
 // traverses only the impact neighborhood, rather than the full board.
 // Draw behind the main expanding rings; leave the lower lane untouched.
 function paintImpactSweep(g,W,H,id,a){
  if(!kickAnchor.valid||kickAnchor.y>H*.56||peakLayer<3||kickAge<.035||kickAge>.34||id%3===0)return;
  const u=clamp((kickAge-.035)/.305),dir=id%2?1:-1,theta=dir*(id%4<2?.22:.06);
  const width=W*(.60+.10*(id%3)),height=52+peakLayer*3.3;
  const halfY=(Math.abs(Math.sin(theta))*width+Math.cos(theta)*height)*.5;
  const x=clamp(kickAnchor.x+dir*(u-.5)*100,0,W);
  const y=clamp(kickAnchor.y+Math.sin(u*Math.PI)*8,0,H*.68-halfY);
  const envelope=Math.sin(Math.PI*u),before=renderedStamps;
  field(g,accent,1,x,y,width,height,a*envelope*(.18+.09*bassStrength+.05*snarePulse+.11*flashPulse),theta);
  if(renderedStamps>before){sweepCount++;sweepBottom=Math.max(sweepBottom,y+halfY);}
 }
 function paintPattern(g,W,H,id,a){
  if(a<.012)return;
  paintImpactSweep(g,W,H,id,a);
  if(priorKickAge<.43)drawContactRing(g,W,H,outgoingAnchor,id,priorKickIndex,priorKickAge,a,true);
  drawContactRing(g,W,H,kickAnchor,id,kickIndex,kickAge,a);
 }
 // Real-hit radial firework expands under the actors, in addition to
 // the music-anchored rings. At 5/15/30/50/100 the radius and strength
 // grow clearly. Wide glowing rays cost a single cached draw per burst.
 function paintContactBloom(g,W,H){
  const age=fireClock-lastFireAt;
  if(stage<1||age<0||age>=.49||!Number.isFinite(age))return;
  const y=fireOriginY,x=fireOriginX;
  if(y<0||y>H*.61)return;
  const u=age/.49,travel=1-Math.pow(1-u,2.0);
  const maxDiameter=Math.min(W*.87,2*(H*.69-y));
  const diam=Math.min(maxDiameter,(62+peakLayer*23)+(80+peakLayer*25)*travel);
  if(diam<48)return;
  const alpha=(.26+.081*peakLayer)*energy*Math.min(1,.46+u*10)*Math.pow(1-u,.72)*(.80+.24*flashPulse);
  const before=renderedStamps;
  field(g,(palette+1)%12,2,x,y,diam,diam,alpha,kickIndex*.13);
  if(renderedStamps>before){
   bloomCount++;bloomDiameter=diam;bloomBottom=y+diam*.5;bloomAlpha=clamp(alpha*lightGain());
   bloomOriginX=x;bloomOriginY=y;
  }
 }
 function floor(g,W,H){
  if(!FRAME.active)return;
  const a=energy;
  start(g);
  // Large but gentle ambient accents; distinct musical envelopes, not
  // sliding fog. They're behind the game sprites and do not flash white.
  stamp(g,palette,0,22,H*.30,202,H*.70,a*(.14+.20*kickPulse+.05*flashPulse));
  stamp(g,accent,0,W-22,H*.70,202,H*.70,a*(.13+.19*bassPulse+.04*flashPulse));
  paintContactBloom(g,W,H);
  const alpha=peakLayer>=3?a:a*.81;
  if(stage>0||breakAge<.08){
   if(patternBlend<1&&previousPattern!==pattern)paintPattern(g,W,H,previousPattern,alpha*(1-patternBlend));
   paintPattern(g,W,H,peakLayer>=3?pattern:0,alpha*patternBlend);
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
  stamp(g,palette,0,car,heroFoot-5,118*heroScale,41*heroScale,a*(.23+.25*beatPulse+.15*flashPulse));
  stamp(g,accent,1,car,heroFoot+2,84*heroScale,24*heroScale,a*(.21+.20*accentPulse+.12*flashPulse));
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
    stamp(g,l,0,z.x+z.w*.5,foot-2,z.w*1.55,(z.boss?23:12)*scale,a*local*(.09+.15*beatPulse+.09*flashPulse));
    if(peakLayer>=4&&i%2===0&&perf===0&&!dense)stamp(g,l,0,z.x+z.w*.5,z.y+z.h*.51,z.w*1.44,z.h*1.32,a*(.06+.07*beatPulse+.055*flashPulse));
    actorStamps++;seen++;
   }
   if(citizens){
    const cs=Math.max(1,Math.ceil(citizens.length/(perf===2?4:9)));
    for(let i=0;i<citizens.length;i+=cs){const p=citizens[i];if(!p?.alive)continue;
     stamp(g,(i+whole)%2?accent:palette,0,p.x,p.y+19*citizenScale,35*citizenScale,16*citizenScale,a*(.10+.15*beatPulse+.075*flashPulse));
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
  pickupStamps++;start(g);stamp(g,accent,0,x,y,40,40,energy*(.09+.14*accentPulse+.075*flashPulse));finish(g);
 }
 // Subtle surface reflection on actors/devices and arena art, but behind
 // the real ball, its skill trail and impact labels. No per-sprite filter.
 function surface(g,W,H){
  if(!FRAME.active)return;
  impactFireworks(g,W,H);
  fracture(g,W,H);
  if(peakLayer<3)return;
  start(g);
  const mix=energy*(.032+.054*kickPulse+.032*flashPulse);
  stamp(g,palette,0,W*.12,H*.36,W*.44,H*.62,mix);
  if(peakLayer>=5)stamp(g,accent,0,W*.88,H*.72,W*.44,H*.62,mix*.78);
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
   stamp(g,(seed+measure)%3===0?accent:palette,2,x,y,size,size,a*envelope*(.20+.26*bassPulse+.30*snarePulse+.12*sub+.26*flashPulse));
   sparkStamps++;
  }
  // Periphery responds like stage light hits, not beams sweeping the
  // playing surface. Kick/bass are visible on both edges; the snare glints
  // occur locally and disappear quickly.
  if(peakLayer>=3){
   const y=H*(.14+.72*((kickIndex%16+16)%16)/16);
   stamp(g,palette,0,0,y,64,128,a*(.10+.30*kickPulse+.22*flashPulse));
   stamp(g,accent,0,W,H-y,64,128,a*(.09+.30*kickPulse+.22*flashPulse));
  }
  if(peakLayer>=6){
   for(let k=0;k<(dense||perf===2?2:4);k++){
    const y=H*(.15+k*.22);
    stamp(g,(palette+3+k*2)%12,2,k%2?W-9:9,y,16,16,a*.50*snarePulse);
   }
  }
  FRAME.sparks=sparkStamps;finish(g);
 }
 function snapshot(){return {...FRAME,atlasReady:ready,palette:colors[palette],accent:colors[accent],pattern,patternName:PATTERN_NAMES[pattern],patternBlend,patternCount:PATTERN_NAMES.length,eqSource,eqReads,eqStamps,eqBands:[...eqValues],eqSpan,ringCount,ringBottom,ringOffset,sweepCount,sweepBottom,fireCount,fireCubes,fireDots,fireTrails,fireBottom,fireReach,fireWide,fireLimit,fireEmitted,fireOrigin:[fireOriginX,fireOriginY],bloomCount,bloomBottom,bloomDiameter,bloomAlpha,bloomOrigin:[bloomOriginX,bloomOriginY],flashPulse,breakAge,breakGlint,breakShards,lightGain:lightGain(),impact:{...lastImpact},anchor:{...kickAnchor},outgoing:{...outgoingAnchor},kickPulse,bassPulse,snarePulse,kickAge,bassAge,snareAge,kickIndex,priorKickAge,priorKickIndex,bassStrength,trebleStrength,subdivision,beatPulse,accentPulse,fastPulse,maxActorStamps:lightBudget+9,maxSparks:particleBudget};}
 window.ZZComboRhythm=Object.freeze({prewarm,bindMusicBus,schedule,setBossBeat,resetBeat,noteImpact,cameraGain,beginFrame,floor,ground,ball,pickup,foreground,surface,isActive:()=>FRAME.active,snapshot});
})();
