'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('dist/combo-rhythm-v787.js','utf8'),game=fs.readFileSync('dist/game.js','utf8');
const no=()=>{},gradient={addColorStop:no};
let creates=0,saves=0,paints=0,draws=[],media={matches:false};
const g={save(){saves++},restore(){saves--},drawImage(...args){paints++;draws.push(args)},fillRect:no,beginPath:no,rect:no,clip:no,moveTo:no,lineTo:no,bezierCurveTo:no,arc:no,closePath:no,fill:no,stroke:no,translate:no,rotate:no,scale:no,
 createRadialGradient:()=>gradient,createLinearGradient:()=>gradient};
const hud={attrs:{},style:{setProperty:no,removeProperty:no},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}};
const window={},context={window,document:{createElement(){creates++;return{getContext:()=>g}},querySelector:()=>hud},matchMedia:()=>media,Math};
vm.createContext(context);vm.runInContext(src,context);
const api=window.ZZComboRhythm;assert(api.prewarm(g));assert.equal(api.prewarm(g),api.prewarm());assert.equal(creates,1);assert.equal(saves,0);
let clock=0;
function sample(count,tier,opts={}){
 for(let k=0;k<60;k++){clock+=1/60;api.beginFrame({clock,count,tier,wave:2,active:true,enabled:true,bpm:150,...opts});}
 return api.snapshot();
}
let low=sample(5,1),mid=sample(30,5),high=sample(1000,32);
assert(low.active&&low.level===1&&mid.level===3&&high.level===7);
assert(low.energy<mid.energy&&mid.energy<high.energy&&high.energy>.9);
assert.equal(low.subdivision,4);assert.equal(mid.subdivision,4);assert.equal(high.subdivision,1);
assert.notEqual(low.palette,mid.palette);
api.schedule(100,100,.1);
clock+=1/60;api.beginFrame({clock,count:1000,tier:32,active:true,enabled:true,bpm:150,playingAudio:true,audioTime:99.95});
let snap=api.snapshot();assert.equal(snap.source,'audio');assert(Math.abs(snap.phase-99.5)<1e-8);assert.equal(snap.quarter,24);
clock+=1/60;api.beginFrame({clock,count:1000,tier:32,active:true,enabled:true,bpm:150,playingAudio:true,audioTime:100.025});
snap=api.snapshot();assert(Math.abs(snap.phase-100.25)<1e-8);assert.equal(snap.quarter,25);
api.resetBeat();clock+=1/60;api.beginFrame({clock,count:1000,tier:32,active:true,enabled:true,bpm:172,playingAudio:true,audioTime:100.025});
assert.equal(api.snapshot().source,'silent-clock');
const foes=Array.from({length:144},(_,i)=>({x:25+i%18*22,y:80+Math.floor(i/18)*39,w:22,h:25,hp:1,miniScale:.65}));
const citizens=Array.from({length:18},(_,i)=>({x:35+i*22,y:682,alive:true}));const before=JSON.stringify({foes,citizens});
for(const perfTier of [0,1,2]){
 sample(5000,39,{perfTier,balls:6,enemies:144});
 const at=paints;api.floor(g,450,710);api.ground(g,foes,citizens,225,627,.6,.8,z=>z);
 for(let i=0;i<20;i++)api.pickup(g,100+i,200);api.surface(g,450,710);
 for(let i=0;i<6;i++)api.ball(g,150+i*20,300,12,true);api.foreground(g,450,710);
 const a=api.snapshot();
 assert(a.stamps<=a.budget&&a.stamps===paints-at&&a.actors<=a.maxActorStamps&&a.sparks<=a.maxSparks&&a.eqStamps>0,JSON.stringify(a));
 assert.equal(saves,0);assert.equal(creates,1);assert.equal(JSON.stringify({foes,citizens}),before);
 console.log('dense six balls / 144 zombies',perfTier,a.stamps,'of',a.budget,'stamps');
}
const hi=api.snapshot().energy;
clock+=.1;api.beginFrame({clock,count:0,tier:0,active:true,enabled:true,bpm:150});
assert(api.snapshot().energy<hi&&api.snapshot().energy>0,'not an abrupt cut');
sample(0,0);sample(0,0);assert.equal(api.snapshot().active,false);
sample(1000,32);clock+=.016;assert.equal(api.beginFrame({clock,count:1000,tier:32,active:true,enabled:false}),false);
assert.equal(api.snapshot().energy,0);assert(!hud.attrs['data-zz-rhythm']);
sample(1000,32);clock+=.016;assert.equal(api.beginFrame({clock,count:1000,tier:32,active:false,enabled:true}),false);
// A real read-only analyzer branch, only to the BGM gain. Different input
// bins must affect different EQ bands, and no output link may be created.
let inputLinks=0,outputLinks=0,reads=0,highInput=false;
const analyser={frequencyBinCount:256,connect(){outputLinks++},getByteFrequencyData(data){reads++;data.fill(0);if(highInput){for(let j=55;j<95;j++)data[j]=242;}else for(let j=0;j<4;j++)data[j]=238;}};
const contextAudio={sampleRate:48000,createAnalyser:()=>analyser};
const bus={connect(n){assert.equal(n,analyser);inputLinks++},disconnect:no};
assert(api.bindMusicBus(contextAudio,bus));assert(api.bindMusicBus(contextAudio,bus));assert.equal(inputLinks,1);assert.equal(outputLinks,0);
function spectrumFor(second){
 for(let f=0;f<60;f++){clock+=1/60;api.beginFrame({clock,count:1000,tier:32,wave:1,active:true,enabled:true,bpm:150,playingAudio:true,audioTime:second+f/60});}
 return api.snapshot();
}
let eqA=spectrumFor(20);assert.equal(eqA.eqSource,'spectrum');assert(eqA.eqBands[0]>.6&&eqA.eqBands[9]<.1);
assert(reads<=25,'bounded FFT reads per second');
highInput=true;let eqB=spectrumFor(21);assert(eqB.eqBands[9]>.3&&eqB.eqBands[0]<.15);
assert(eqB.eqReads<=50&&eqB.eqReads>=35);
assert.equal(eqB.patternCount,12);
const seen=new Set();
for(let slot=0;slot<12;slot++){
 let k=100+slot*4;api.schedule(k,slot*32,.10);clock+=.1;
 api.beginFrame({clock,count:1000,tier:32,wave:9,active:true,enabled:true,bpm:150,playingAudio:true,audioTime:k+.04});
 const f=api.snapshot();seen.add(f.pattern);
 if(slot)assert(f.patternBlend<1,'new phrase blends, not hard cuts');
}
assert.equal(seen.size,12,'full no-repeat pattern deck across musical phrases');
const beforeReset=api.snapshot().pattern;
api.resetBeat();clock+=.016;
api.beginFrame({clock,count:1000,tier:32,wave:9,active:true,enabled:true,bpm:150,playingAudio:true,audioTime:200});
assert.equal(api.snapshot().pattern,beforeReset,'scheduler gap keeps the current style');
api.schedule(200.07,0,.10);clock+=.016;
api.beginFrame({clock,count:1000,tier:32,wave:9,active:true,enabled:true,bpm:150,playingAudio:true,audioTime:200});
assert.equal(api.snapshot().pattern,beforeReset,'future downbeat does not change the pattern early');
clock+=.1;api.beginFrame({clock,count:1000,tier:32,wave:9,active:true,enabled:true,bpm:150,playingAudio:true,audioTime:200.09});
assert.equal(api.snapshot().pattern,(beforeReset+5)%12,'one transition at next track actual downbeat');

// The actual scheduled percussion has a syncopated kick at step 6, not
// a generic every-quarter pulse. Bass and snare have their own envelopes.
function percussionAt(sub,boss=false,contact=null,wave=9,offset=.018){
 api.setBossBeat(boss);api.schedule(300,sub,.10);clock+=.016;
 if(contact)api.noteImpact(contact[0],contact[1],clock,wave);
 api.beginFrame({clock,count:1000,tier:32,wave,active:true,enabled:true,bpm:150,playingAudio:true,audioTime:300+offset});
 return api.snapshot();
}
const kick=percussionAt(6),snare=percussionAt(4),offKick=percussionAt(10),bossKick=percussionAt(10,true);
assert(kick.kickAge<.025&&kick.kickPulse>.6&&kick.bassPulse>.5,kick);
assert(snare.snareAge<.025&&snare.snarePulse>.55&&snare.kickPulse<.12,snare);
assert(bossKick.kickPulse>offKick.kickPulse+.35,[bossKick,offKick]);
const flashKick=percussionAt(6,false,null,9,.014),flashBetween=percussionAt(6,false,null,9,.085);
const flashSnare=percussionAt(4,false,null,9,.012);
assert(flashKick.flashPulse>flashBetween.flashPulse+.27&&flashSnare.flashPulse>flashBetween.flashPulse+.20,[flashKick,flashBetween,flashSnare]);
console.log('PASS sharp localized kick and snare glints peak on actual audio timestamps, decay between notes.');
// At the close 6→8 / boss 8→10 attack pairs, the outgoing wave
// remains in the actual draw list at its expanded size.
for(const [sub,boss] of [[8,false],[10,true]]){
 const start=percussionAt(sub-2,boss,[112,118],11+sub);
 assert(start.anchor.valid&&start.anchor.x===112);
 const f=percussionAt(sub,boss,[287,156],11+sub);
 assert.equal(f.priorKickIndex,sub-2);
 assert(f.outgoing.valid&&f.outgoing.x===112&&f.anchor.valid&&f.anchor.x===287);
 assert(f.priorKickAge>.19&&f.priorKickAge<.25);
 draws=[];api.floor(g,450,710);
 const radial=draws.filter(a=>a.length===9&&a[2]===256&&a[3]===128);
 assert(radial.some(a=>a[7]>220)&&radial.some(a=>a[7]<220),'new and previous expanding rims coexist');
 assert(api.snapshot().ringBottom<710*.76&&api.snapshot().ringOffset<45);
}
// No fabricated empty-board origin; a fresh contact binds only at the
// next musical onset. A late impact never moves a wave already traveling.
let anch=percussionAt(0,false,[125,135],40);
assert(anch.anchor.valid&&anch.anchor.x===125);
api.noteImpact(310,202,clock,40);
anch=percussionAt(0,false,null,40,.12);assert.equal(anch.anchor.x,125);
anch=percussionAt(6,false,null,40);assert.equal(anch.anchor.x,310);
draws=[];api.floor(g,450,710);assert(api.snapshot().ringCount>0&&api.snapshot().ringOffset<45);
// Near the player, deliberately omit the large radial and sweeping effects.
percussionAt(0,false,[225,575],41);draws=[];api.floor(g,450,710);
assert.equal(api.snapshot().ringCount,0);assert.equal(api.snapshot().sweepCount,0);
assert(api.snapshot().eqStamps>0,'EQ remains even with no radial.');
// A next-stage streak and quiet moments do not produce arbitrary rings.
percussionAt(0,false,null,42);api.floor(g,450,710);assert.equal(api.snapshot().ringCount,0);
percussionAt(0,false,[125,135],43);clock+=1.2;
percussionAt(6,false,null,43);api.floor(g,450,710);assert.equal(api.snapshot().ringCount,0);
let sawSweep=false;
for(let k=0;k<12;k++){
 const wave=80+k;
 const f=percussionAt(0,false,[220,180],wave,.15);api.floor(g,450,710);
 const snap=api.snapshot();
 assert(snap.ringCount>0&&snap.ringOffset<=45&&snap.ringBottom<=710*.76);
 if(snap.sweepCount){sawSweep=true;assert(snap.sweepBottom<=710*.68+1e-6);}
}
assert(sawSweep,'at least one local satin ribbon retained');
assert(game.includes('window.ZZComboRhythm?.noteImpact?.(hitPosition.x+z.w/2,hitPosition.y+z.h/2,clock,wave)'),'actual damage hook');
console.log('PASS hit anchors, frozen outgoing wave, stale/no-hit suppression, protected player lane, local ribbon.');
api.setBossBeat(false);
for(const perfTier of [0,1,2]){
 sample(1000,32,{perfTier,balls:1,enemies:24});
 draws=[];api.floor(g,450,710);
 const f=api.snapshot(),meters=draws.filter(a=>a.length===9&&a[1]>=768&&a[2]===0&&a[3]===64&&a[4]===64);
 const expected=perfTier?12:24;
 assert.equal(f.eqSpan,710);
 assert.equal(meters.length,expected);
 assert(Math.abs(meters.reduce((n,a)=>n+a[8],0)-1420)<1e-7,'each rail covers the full 710px height');
 assert(meters.every(a=>a[7]>=8&&a[7]<95),'luminous rail stays peripheral');
 assert(new Set(meters.map(a=>a[1])).size>=6,'a real multicolor spectrum');
}
console.log('PASS actual syncopated kick, bass, snare, boss accents and full-height color rail coverage, all performance tiers.');

// Restore a real analyzer frame for the following off-state assertion.
percussionAt(6);
const captured=api.snapshot();assert.equal(captured.eqSource,'spectrum');
clock+=.016;api.beginFrame({clock,count:1000,tier:32,active:true,enabled:false,playingAudio:true,audioTime:150});
assert.equal(api.snapshot().eqSource,'idle');assert.equal(api.snapshot().eqStamps,0);assert.equal(api.snapshot().eqReads,captured.eqReads);
assert(game.includes('window.ZZComboRhythm?.bindMusicBus?.(ctx,bus)'),'BGM-only bus connection in actual audio unlock');
console.log('PASS 12 unique phrase patterns, bounded actual frequency-bin data, single read-only BGM branch, no sound-output link.');

media.matches=true;assert.equal(sample(1000,32).active,false);
assert(game.includes('window.ZZComboRhythm?.schedule(nextBeat,beat,step)'),'actual scheduled music clock');
assert(game.includes('window.ZZComboRhythm?.prewarm(g)'),'before gameplay');
assert(game.includes("v.count=killTimer>0&&!balls[0]?.held?killCombo:0"),'only active real streak');
assert(game.includes('if(!rhythm.beginFrame(v))rhythm=null;'),'zero rendering when inactive');
console.log('PASS 7 intensity bands, lookahead clock interpolation, bound six-ball budget, no actor mutation, smooth loss and all off states.');

// Real vector fireworks: contact-only, independent spinning solids and
// points, no phantom bursts from a music tick, no sprites for the new layer.
media.matches=false;
function fireFrame(wave,count=1000,opts={}){
 clock+=1/60;api.beginFrame({clock,count,tier:count>=1000?32:1,wave,active:true,enabled:true,bpm:150,...opts});
 api.surface(g,450,710);return api.snapshot();
}
function warmFire(wave,count){
 for(let i=0;i<60;i++)fireFrame(wave,count);
}
warmFire(150,5);assert.equal(api.snapshot().fireCount,0);
api.noteImpact(211,155,clock,150);let lo=fireFrame(150,5);
assert(lo.fireCount>0&&lo.fireCount<=7&&lo.fireCubes>0&&lo.fireDots>0,lo);
assert.deepEqual([...lo.fireOrigin],[211,155]);
warmFire(151,1000);assert.equal(api.snapshot().fireCount,0);
api.noteImpact(244,192,clock,151);let hiFire=fireFrame(151);
assert(hiFire.fireCount>=30&&hiFire.fireCount>lo.fireCount&&hiFire.fireCubes>lo.fireCubes&&hiFire.fireTrails>0,hiFire);
assert.deepEqual([...hiFire.fireOrigin],[244,192]);
assert(hiFire.fireBottom<710*.70);
// A single real upper-field contact, with no further impact or beat cue,
// should produce a genuinely wide shell by the time the ring expands.
let reach=0,wide=0,wideFrame;
for(let i=0;i<30;i++){
 const f=fireFrame(151);if(f.fireReach>reach){reach=f.fireReach;wideFrame=f;}
 wide=Math.max(wide,f.fireWide);
}
assert(reach>=145&&wide>=12&&wideFrame.fireBottom<710*.70,{reach,wide,wideFrame});
console.log('PASS wide shell at actual impact:',reach.toFixed(1),'logical px;',wide,'sparks at >=90px');
for(let f=0;f<120;f++)fireFrame(151);
assert.equal(api.snapshot().fireCount,0,'firework fully dies without new contact');
api.noteImpact(225,575,clock,151);assert.equal(fireFrame(151).fireCount,0,'no bright player-lane burst');
for(const perfTier of [0,1,2]){
 const wave=170+perfTier;warmFire(wave,1000);
 for(let i=0;i<120;i++){
  for(let j=0;j<12;j++)api.noteImpact(40+j*28,155+j%3*30,clock,wave);
  const snap=fireFrame(wave,5000,{perfTier,balls:6,enemies:144});
  assert(snap.fireCount<=snap.fireLimit&&snap.fireBottom<=710*.70&&snap.fireCubes+snap.fireDots===snap.fireCount,snap);
  assert.equal(snap.fireLimit,perfTier===2?22:40);
 }
}
assert.equal(fireFrame(174,1000).fireCount,0,'no prior-wave particles');
api.noteImpact(220,120,clock,174);assert(fireFrame(174).fireCount>0);
const fireOff=fireFrame(174,1000,{enabled:false});assert.equal(fireOff.fireCount,0);assert.equal(fireOff.flashPulse,0);
assert.equal(fireFrame(174).fireCount,0,'no resurrection after FX LIGHT');
console.log('PASS actual contact-driven vector firework count, combo growth, cube/dot mix, trails, fresh-stage isolation, player lane and adaptive six-ball caps.');

// Combo break is one local release, not a new hit, and is held long enough
// to see the fracture. It dies at 1.34s, does not renew on repeated zero,
// and cancels on a new streak, wave, pause or FX LIGHT.
warmFire(180,1000);api.noteImpact(225,170,clock,180);fireFrame(180);
const beforeBreak=api.snapshot().energy;
const exit0=fireFrame(180,0);assert(exit0.breakGlint>.95&&exit0.lightGain>1.4&&exit0.breakShards>0,exit0);
let exitMid;for(let i=0;i<48;i++)exitMid=fireFrame(180,0);
assert(exitMid.active&&exitMid.breakAge>.65&&exitMid.energy<beforeBreak&&exitMid.energy>.10&&exitMid.breakShards>0,exitMid);
for(let i=0;i<50;i++)fireFrame(180,0);
assert.equal(api.snapshot().active,false);assert.equal(api.snapshot().breakShards,0);
warmFire(181,1000);fireFrame(181,0);assert(api.snapshot().breakGlint>.9);
fireFrame(181,1000);assert.equal(api.snapshot().breakGlint,0);
fireFrame(182,0);assert.equal(api.snapshot().breakShards,0);
warmFire(183,1000);fireFrame(183,0);fireFrame(183,0,{enabled:false});assert.equal(api.snapshot().breakShards,0);
console.log('PASS brighter local lighting, one-shot fracture, slow decay, cancellation and wave isolation.');

// v796: measure a controlled actual-contact burst through every fever step.
// Same upper-field origin, no phantom lower-field flash. Single cached
// radial layer on top of the original independently projected solids.
const fever=[];
for(const n of [5,15,30,50,100]){
 const wave=200+n;
 warmFire(wave,n);
 api.noteImpact(225,165,clock,wave);
 let d=0,alpha=0,particles=0;
 for(let f=0;f<28;f++){
  clock+=1/60;api.beginFrame({clock,count:n,tier:1,wave,active:true,enabled:true,bpm:150});
  const at=paints;api.floor(g,450,710);api.surface(g,450,710);
  const a=api.snapshot();
  assert(a.stamps<=a.budget&&a.stamps===paints-at);
  assert(a.bloomCount<=1&&a.bloomBottom<=710*.69+1e-7&&a.fireBottom<710*.70,a);
  if(a.bloomCount)assert.deepEqual([...a.bloomOrigin],[225,165]);
  d=Math.max(d,a.bloomDiameter);alpha=Math.max(alpha,a.bloomAlpha);particles=Math.max(particles,a.fireCount);
 }
 fever.push({n,d,alpha,particles,gain:api.cameraGain(n)});
}
for(let i=1;i<fever.length;i++){
 assert(fever[i].d>fever[i-1].d+15,fever);
 assert(fever[i].alpha>=fever[i-1].alpha,fever);
 assert(fever[i].particles>fever[i-1].particles,fever);
 assert(fever[i].gain>fever[i-1].gain,fever);
}
assert(fever[4].d>300&&fever[4].alpha>.78&&fever[4].particles>=30,fever);
assert(fever[4].gain>=2.25);
console.log('PASS progressive 5→100 fever: ',JSON.stringify(fever));
media.matches=true;assert.equal(api.cameraGain(100),1);media.matches=false;
assert.equal(api.cameraGain(0),1);
assert.equal(api.cameraGain(5000),api.cameraGain(100));
let cameraNow=1000;
const camSource=game.slice(game.indexOf('const screenShake='),game.indexOf('const feedbackDiagnostics='));
const cam=new Function('env',`
 let cameraKick=0,lastCameraFeedback=0,killCombo=0,killTimer=6,mode='playing',fxEnabled=true;
 const performance={now:env.now},window={ZZComboRhythm:env.api};
 ${camSource}
 return {set:(c,on=true,m='playing')=>{killCombo=c;fxEnabled=on;mode=m},cameraFeedback,cameraOffset,screenShake}
`)({api,now:()=>cameraNow});
const shake=[];
for(const n of [0,5,15,30,50,100]){
 cam.set(n);cameraNow+=150;cam.cameraFeedback(2.6,true);
 shake.push(cam.screenShake.power);
 const end=cam.screenShake.until;
 for(let i=0;i<75;i++){cameraNow++;const v=cam.cameraOffset();if(v?.overscan){
  assert((v.overscan-1)*450/2+1e-8>=Math.abs(v.x));
  assert((v.overscan-1)*710/2+1e-8>=Math.abs(v.y));
 }cam.cameraFeedback(2.6,true);assert.equal(cam.screenShake.until,end)}
}
assert(shake.every((k,i)=>i===0||k>shake[i-1]),shake);
assert(shake[5]/shake[0]>=2.25,shake);
cameraNow+=250;cam.set(100);cam.cameraFeedback(4.6,true,true);assert.equal(cam.screenShake.power,14);
const deadline=cam.screenShake.until;
for(let i=0;i<80;i++){cameraNow++;cam.cameraFeedback(4.6,true,true);assert.equal(cam.screenShake.until,deadline)}
cameraNow+=200;cam.set(100,false);cam.cameraFeedback(2.6,true);assert.equal(cam.screenShake.power,shake[0]);
cameraNow+=200;cam.set(100,true,'paused');cam.cameraFeedback(2.6,true);assert.equal(cam.screenShake.power,shake[0]);
cameraNow+=200;cam.set(100);cam.cameraFeedback(2.6,false);assert.equal(cam.screenShake.combo,false);
console.log('PASS stronger whole-world impact shake 0→100, bounded critical, no stacking, no edge gaps, off modes unchanged:',shake);
