'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const noop=()=>{},els={},saved={};
const ctx=new Proxy({},{get:(o,k)=>o[k]??noop,set:(o,k,v)=>(o[k]=v,true)});
function el(id){return els[id]??={textContent:'',innerHTML:'',style:{},hidden:false,onclick:noop,setAttribute:noop,addEventListener:noop,getContext:()=>ctx,getBoundingClientRect:()=>({width:450,height:710,left:0,top:0}),setPointerCapture:noop}}
class AudioMock{constructor(){this.currentTime=0;this.sampleRate=44100;this.destination={}}resume(){}createBuffer(n,len,sr){return{getChannelData:()=>new Float32Array(len)}}createBufferSource(){return{connect:noop,start:noop,stop:noop}}createDelay(){return{delayTime:{value:0},connect:noop}}createDynamicsCompressor(){return{threshold:{value:0},ratio:{value:0},connect:noop}}createGain(){return{gain:{value:1,setValueAtTime:noop,exponentialRampToValueAtTime:noop},connect:noop}}createOscillator(){return{frequency:{setValueAtTime:noop,exponentialRampToValueAtTime:noop},connect:noop,start:noop,stop:noop}}}
const sandbox={navigator:{},document:{getElementById:el,addEventListener:noop},window:{AudioContext:AudioMock,addEventListener:noop},localStorage:{getItem:k=>saved[k]||null,setItem:(k,v)=>{saved[k]=v}},Path2D:class{},requestAnimationFrame:noop,setTimeout:()=>0,clearTimeout:noop,Math:Object.create(Math),console};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('dist/game.js','utf8'),sandbox);
const r=expr=>vm.runInContext(expr,sandbox);
const game=fs.readFileSync('dist/game.js','utf8'),html=fs.readFileSync('dist/index.html','utf8');
r("start('endless')");
assert.equal(r('wave'),51);
assert.equal(r('foes.length'),36,'endless begins with a complete 4x9 formation');
assert.equal(r('new Set(foes.map(z=>z.form)).size'),8,'all canonical zombie types appear in the packed cast');
assert.equal(r('Math.max(...foes.map(z=>z.max))'),3,'opening enemies stay easy to defeat despite large numbers');
assert(!r('foes.some(z=>z.boss)'),'boss appears later');
const artBefore=r('stageArtIndex');
r("active.fire=7;items=[{k:'dual',x:130,y:150}];foes=foes.slice(0,5);update(.016)");
assert.equal(r('mode'),'playing','stage does not reset with a few enemies still alive');
assert.equal(r('wave'),51,'wave does not advance prematurely');
r("foes=[];update(.016)");
assert.equal(r('mode'),'endlessShift','empty stage starts a short in-world transition');
assert.equal(r('wave'),51,'new wave spawns during the transition, not immediately');
assert.equal(r('items.length'),0,'old pickups cleared');
assert.equal(r('Object.keys(active).length'),0,'old skill effects cleared');
assert.equal(r('balls.length'),1);
assert.equal(r('balls[0].held'),true,'new serve waits on the racket');
assert.equal(r('endlessSurvival'),0,'survival countdown does not run before serve');
r('update(.35)');
assert.equal(r('wave'),52,'next wave appears during the shift');
assert.notEqual(r('stageArtIndex'),artBefore,'background crossfade starts while paused');
assert.equal(r('foes.length'),36,'a completely fresh four-row grid appears');
assert(r('foes.filter(z=>Number.isFinite(z.arrivalTime)).length')>=30,'zombies appear in staggered sequence');
assert.equal(r('mode'),'endlessShift','no input during the background transition');
r('update(1.50)');
assert.equal(r('mode'),'playing','play resumes after short transition without result window');
assert.equal(r('balls[0].held'),true,'fresh ball must be served manually');
assert.equal(r('Object.keys(active).length'),0,'reset items stay cleared');
r("foes=[];update(.016);update(.36);update(1.5)");
assert.equal(r('mode'),'playing');
assert.equal(r('wave'),53);
assert(r('foes.some(z=>z.boss)'),'third endless group includes a boss');
assert(!game.includes("if(runMode==='endless'){beginClear()"),'no campaign clear modal in endless');
const bossWave=r('wave');
r("foes=foes.filter(z=>z.boss);update(.016)");
assert.equal(r('wave'),bossWave,'living boss prevents intermission');

// Final-death regression: all 15 canonical species, both kill flags.
// The real death queue and wave-transition update are exercised together.
// The production HD atlas test separately verifies the actual frame crops.
for(const [form,eliteKind,bossForm] of [
 ...Array.from({length:8},(_,i)=>[i,undefined,undefined]),
 ...Array.from({length:3},(_,i)=>[0,i,undefined]),
 ...Array.from({length:4},(_,i)=>[3,undefined,i])
])for(const critical of [false,true]){
 r("start('endless')");
 r(`foes=[{x:170,y:220,w:33,h:44,form:${form},kind:0,seed:1,hp:1,max:1,
 eliteKind:${eliteKind},bossForm:${bossForm},boss:${bossForm!==undefined},hitShakeUntil:clock+.12}];
 enemyDeath(foes[0],${critical});enemyDeaths[0].split=enemyDeaths[0].freeze+(${bossForm!==undefined}?.94:.72);
 foes=[];beginClear()`);
 const total=r('enemyDeaths[0].split');
 r('update(.35)');
 assert.equal(r('wave'),51,'no premature replacement of final dying sprite');
 assert.equal(r('enemyDeaths.length'),1);
 assert.equal(r('endlessShiftTime'),0);
 r(`update(${total-.35-.01})`);
 assert.equal(r('enemyDeaths.length'),1,'death queue retained to last fade');
 assert.equal(r('wave'),51);
 r('update(.02)');
 assert.equal(r('enemyDeaths.length'),0,'death completes before reset');
 assert.equal(r('wave'),51);
 r('update(.35)');
 assert.equal(r('wave'),52,'next wave resumes after completed death');
 r('update(1.5)');assert.equal(r('mode'),'playing');
}
// Restore the solo boss fixture for the original emergency checks.
r("start('endless');wave=53;rack();foes=foes.filter(z=>z.boss)");
// The emergency assist is reserved for the final approach AFTER the solo
// boss returns from its single retreat and survives near the defense line.
r("foes[0].mercyUsed=true;foes[0].mercyDescending=true;foes[0].y=DEFENSE_Y-foes[0].h-20;updateEmergencySupport(9)");
assert.equal(r("has('bazooka')"),false,'no rescue while boss is returning');
r("delete foes[0].mercyDescending;foes[0].y=DEFENSE_Y-foes[0].h-46;updateEmergencySupport(9)");
assert.equal(r("has('bazooka')"),false,'no rescue too far from the defense line');
r("foes[0].y=DEFENSE_Y-foes[0].h-34;updateEmergencySupport(3.4)");
assert.equal(r("has('bazooka')"),false,'boss must linger in danger for 3.5s');
r('updateEmergencySupport(.2)');
assert.equal(r("has('bazooka')"),true,'critical boss approach finally triggers citizen rockets');
assert.equal(r('endlessEmergencyUsed'),true);
r("updateBazooka(.016)");
assert.equal(r('rockets.length'),1,'the citizen launches the bazooka');

// Survival begins with serve, excludes pauses, and is retained on the result
// screen (the only results screen for endless is the final GAME OVER).
r("start('endless');update(1.2)");
assert.equal(r('endlessSurvival'),0,'waiting to serve cannot farm survival time');
r('serve();update(.5)');
const elapsed=r('endlessSurvival');
assert(elapsed>.4,'serving starts survival timer');
r('pause();update(10)');
assert.equal(r('endlessSurvival'),elapsed,'pause freezes survival');
r('pause();update(.5)');
assert(r('endlessSurvival')>elapsed,'timer resumes with the game');
r("endlessSurvival=83.2;hud();end('TEST OVER')");
assert.equal(r('mode'),'over');
assert.equal(el('result-stage-label').textContent,'SURVIVED');
assert.equal(el('result-stage').textContent,'01:23');
assert(el('result-cleared').textContent.includes('BEST 01:23'));
assert.equal(saved['zz-endless-best-seconds'],'83.2','personal survival best persists');
assert.equal(el('endless').textContent,'MAIN MENU');
r("start('endless')");
assert.equal(r('endlessSurvival'),0,'new run starts a fresh clock');
r("start('campaign')");
assert.equal(r('combatStage()'),1,'campaign stage and difficulty remain intact');
assert.equal(r('foes.length'),18,'campaign opening remains two rows');
assert(html.includes('id="result-stage-label"'),'results header is dynamic');
console.log('PASS v141: compact endless HUD, distinct four-row zombies, intermission/reset/serve, boss rescue timing, survival and campaign regression.');
