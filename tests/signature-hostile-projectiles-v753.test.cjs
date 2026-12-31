'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const game=fs.readFileSync('dist/game.js','utf8'),runtime=fs.readFileSync('dist/new-enemy-runtime.js','utf8');
const noop=()=>{},els={},draws=[],audio=[];
const cv=new Proxy({}, {get:(o,k)=>o[k]??noop,set:(o,k,v)=>(o[k]=v,true)});
cv.drawImage=(...a)=>draws.push(a);
const el=id=>els[id]??={textContent:'',innerHTML:'',style:{},hidden:false,addEventListener:noop,setAttribute:noop,getContext:()=>cv,getBoundingClientRect:()=>({width:450,height:710,left:0,top:0}),setPointerCapture:noop};
class AudioMock{constructor(){this.currentTime=0;this.sampleRate=44100;this.destination={}}resume(){}createBuffer(n,len){return{getChannelData:()=>new Float32Array(len)}}createBufferSource(){return{connect:noop,start:noop,stop:noop}}createDelay(){return{delayTime:{value:0},connect:noop}}createDynamicsCompressor(){return{threshold:{value:0},ratio:{value:0},connect:noop}}createGain(){return{gain:{value:1,setValueAtTime:noop,exponentialRampToValueAtTime:noop},connect:noop}}createOscillator(){return{frequency:{setValueAtTime:noop,exponentialRampToValueAtTime:noop},connect:noop,start:noop,stop:noop}}}
function setup(){
 const box={navigator:{},document:{getElementById:el,addEventListener:noop},window:{AudioContext:AudioMock,addEventListener:noop,ZZThrowablesV159:{request:noop,draw:()=>true}},localStorage:{getItem:()=>0,setItem:noop},Path2D:class{},requestAnimationFrame:noop,setTimeout:()=>0,clearTimeout:noop,Math:Object.create(Math),console,draws,audio,ZZAudioCue:(...a)=>audio.push(a),assert};
 vm.createContext(box);vm.runInContext(game+'\nstart();serve();',box);
 let api;box.Image=class{set src(v){v=v.split("?")[0];this._src=v;const c=Object.values(api.catalog).find(x=>Object.values(x.files).includes(v));const k=Object.keys(c.files).find(k=>c.files[k]===v);[this.naturalWidth,this.naturalHeight]=c.dims[k];queueMicrotask(()=>this.onload());}decode(){return Promise.resolve()}};
 vm.runInContext(runtime,box);api=box.window.ZZNewEnemySprites;
 vm.runInContext(`
 const api=window.ZZNewEnemySprites;
 function fixture(id,seq,mini,targetIndex=0,heroX=225){
  mode='playing';runMode=mini<1?'mini':'campaign';wave=38;clock+=10;car=target=heroX;
  clearSkills();poison=poisonGrace=groggyTime=poisonFlash=0;resetCitizens();
  const p=citizens[targetIndex];for(const q of citizens)if(q!==p)q.alive=false;
  bossTrashShots.length=0;api.reset();signatureSharedNextAt=0;trashContactFX.length=0;
  balls=[newBall(car,PY,0,0,true)];
  const c=api.catalog[id],a={newEnemyId:id,boss:c.boss,x:targetIndex===0?60:heroX-c.baseWidth*mini/2,y:100,w:c.baseWidth*mini,h:c.baseHeight*mini,miniBaseW:c.baseWidth,miniBaseH:c.baseHeight,miniScale:mini,seed:1,row:0,col:0,newSignatureSeq:seq,newSignatureNext:clock,hp:50,max:50};
  foes=[a];const ctx={foes,canMove:()=>true,minX:16,maxX:()=>420,bottom:DEFENSE_Y-18,canLaunch:canStartSignatureShot,launchHostile:launchSignatureShot};
  for(let i=0;i<Math.ceil((c.timing[0]+.06)/.016);i++)api.stepSignature(a,.016,clock+i*.016,ctx);
  assert(bossTrashShots.length>0,id+'/'+seq+' did not launch');
  assert(bossTrashShots.every(s=>s.type==='signature'&&s.newId===id&&s.enemyScale===mini));
  assert(bossTrashShots.length<=projectileFlightCap());
  return {a,p,shots:bossTrashShots.slice()};
 }
 function stepFlight(seconds){for(let i=0;i<Math.ceil(seconds*60);i++)updateBossTrashShots(1/60);}
 `,box);
 return {box,api};
}
test('all 42 attack patterns in regular and mini modes actually reach and kill a civilian; new art is drawn in shared hostile pass',async()=>{
 const {box,api}=setup();let count=0,min=Infinity;
 for(const c of Object.values(api.catalog)){
  assert(await api.request([c.id]));
  for(const seq of c.boss?[0,1]:[0])for(const mini of [1,.5]){
   box.id=c.id;box.seq=seq;box.mini=mini;
   const res=vm.runInContext(`(()=>{
    const {p,shots}=fixture(id,seq,mini),first=shots[0];
    assert(p.alive);assert.equal(first.ty,p.y-13);
    const t0=bossTrashProjectilePosition(first);stepFlight(.65);
    assert(p.alive&&bossTrashShots.includes(first),'projectile vanished early');
    const pos=bossTrashProjectilePosition(first);
    draws.length=0;drawBossTrashShots();
    assert(draws.some(a=>a[0]?._src===api.catalog[id].files.props),'actual prop atlas draw missing');
    // Attacker cancellation/defeat does not remove a released shared shot.
    api.cancel(foes[0],clock);assert(bossTrashShots.includes(first));
    stepFlight(4);assert(!p.alive&&p.dying>0,'actual citizen death not applied');
    assert.equal(poison,0,'far-side shot should miss hero');
    assert.equal(bossTrashShots.length,0);
    assert(trashContactFX.some(f=>f.target===p),'citizen hit comic stamp');
    return Math.hypot(pos.x-t0.x,pos.y-t0.y);
   })()`,box);min=Math.min(min,res);count++;
  }
 }
 assert.equal(count,84);assert(min>55);console.log({count,minTravel065:min});
});
test('hero intercept: poison payload, mini scale, saturation/groggy, shield, slow, pause and held serve',async()=>{
 const {box,api}=setup();assert(await api.request(['E01']));
 vm.runInContext(`(()=>{
  for(const mini of [1,.5]){
   let {p}=fixture('E01',0,mini,8,citizens[8].x);
   stepFlight(4);
   assert(p.alive,'hero must intercept before citizen');
   const expected=(POISON_TRASH*mini)*(1-Math.min(75,(hero().resist||0)+garageCombat().resist)/100);
   assert(poison>=expected-1e-6&&poison<=expected*2+1e-6,'normal mini payload applies once per shot');
   assert(trashContactFX.some(f=>f.target==='hero'),'hero comic hit');
  }
  let {p,shots}=fixture('E01',0,1,8,citizens[8].x);active={shield:5};stepFlight(4);
  assert(p.alive&&poison===0,'shield blocks without poisoning');
  ({p,shots}=fixture('E01',0,1,0));active={slow:10};
  const first=shots[0];stepFlight(.5);assert(first.t<.1&&p.alive,'hostile slow rate preserved');
  const t=first.t;mode='paused';stepFlight(.3);assert.equal(first.t,t);mode='playing';active={};
  stepFlight(4);assert(!p.alive,'held serve continues incoming projectile');
  ({p,shots}=fixture('E01',0,1,8,citizens[8].x));poison=99;stepFlight(4);
  assert(poison===100&&groggyTime>0,'shared groggy threshold');
  ({p,shots}=fixture('E01',0,1,0));window.ZZProgression={level:k=>k==='citizenArmor'?5:0};
  // One isolated projectile: guard protection prevents actual citizen death.
  bossTrashShots.splice(1);stepFlight(4);assert(p.alive&&p.guardSpent);
 })()`,box);
});
test('shared projectile cap, one windup and no homing, all-dead citizen fallback',async()=>{
 const {box,api}=setup();assert(await api.request(['E01']));
 vm.runInContext(`(()=>{
  let {a,shots}=fixture('E01',0,1,0);
  const end=projectileFlightCap();while(bossTrashShots.length<end)bossTrashShots.push({...shots[0]});
  signatureSharedNextAt=0;assert(!canLaunchSignatureShot());
  assert(!launchSignatureShot(a,a.newSignature,api.catalog.E01,api.ruleFor('E01'),{x:100,y:100,seen:new WeakSet()}));
  assert.equal(bossTrashShots.length,end);
  bossTrashShots.length=0;for(const p of citizens)p.alive=false;signatureSharedNextAt=0;
  const s={sign:1};assert(launchSignatureShot(a,s,api.catalog.E01,api.ruleFor('E01'),{x:60,y:100,seen:new WeakSet()}));
  const shot=bossTrashShots[0],tx=shot.tx;assert.equal(tx,car);assert.equal(shot.citizen,null);
  car=370;target=370;assert.equal(shot.tx,tx);stepFlight(4);
  assert.equal(poison,0);assert.equal(bossTrashShots.length,0);
  assert(trashContactFX.some(f=>f.target==='world'),'miss creates ground impact');
  ({a,shots}=fixture('E01',0,1,0));const moving=shots[0],pos=bossTrashProjectilePosition(moving),b=newBall(pos.x,pos.y,0,450,false);balls=[b];
  updateBossTrashShots(1/60);assert(Math.abs(b.vx)>1,'ball gets bounded deflection');
  const vx=b.vx,vy=b.vy;updateBossTrashShots(1/60);assert.equal(b.vx,vx);assert.equal(b.vy,vy);
  assert(bossTrashShots.includes(moving),'ball contact does not erase hostile projectile');
 })()`,box);
});
