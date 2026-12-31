'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const C=require('../dist/boss-counter.js');
const mk=(bossForm=0,newEnemyId=null)=>({boss:true,bossForm,newEnemyId,hp:100});
const tele=(z,clip='attack',elapsed=.22,fired=false)=>{
 z.newSignature={clip,elapsed,t:[.65,.45,.4,3],fired};return z;
};
for(const mode of ['campaign','mini','fortress','endless']){
 assert(C.allowed(mode));
 for(let i=0;i<4;i++){
  const z=mk(i);assert.equal(C.bossType(z),C.LEGACY[i]);
  if(C.bossType(z)==='stop'){
   assert.equal(C.windowType(mode,z,0),null);
   z.spitWindup=.6;assert.equal(C.windowType(mode,z,0),'stop');
   assert.equal(C.hit(mode,z,{},false,0,20).bonus,1.5);
   assert.equal(C.windowType(mode,z,.5),null);
  }else{
   assert.equal(C.windowType(mode,z,0),'bank');
   assert.equal(C.hit(mode,z,{},false,0,20),null);
   assert.equal(C.hit(mode,z,{bossBank:true},false,0,20).bonus,2);
   assert.equal(C.hit(mode,z,{bossBank:true},false,.65,20),null);
   assert.equal(C.hit(mode,z,{bossBank:true},false,1.2,1).bonus,.5);
  }
 }
 for(const id of Object.keys(C.RENEWED)){
  const z=mk(0,id),type=C.bossType(z);
  assert.equal(type,C.RENEWED[id]);
  if(type==='bank'){
   assert.equal(C.windowType(mode,z,0),'bank');
   assert.equal(C.hit(mode,z,{bossBank:true},false,0,8).bonus,2);
  }else{
   assert.equal(C.windowType(mode,z,0),null);
   tele(z);
   assert.equal(C.windowType(mode,z,0),'stop');
   assert.equal(C.hit(mode,z,{},false,0,8).interrupt,true);
   tele(z,'attack',.8,true);assert.equal(C.windowType(mode,z,2),null);
  }
 }
 const z=tele(mk(0,'B01'),'special_b',.8,true);
 assert.equal(C.windowType(mode,z,0),'power');
 assert.equal(C.hit(mode,z,{},false,0,8),null,'normal hits neither forced nor bonus');
 assert.equal(C.hit(mode,z,{},true,0,8),null,'power bonus requires real shield break');
 const shieldBall={held:false,vy:-380,bossBankShot:true};
 assert(!C.breakShield(mode,z,shieldBall,false,0),'normal ball preserves shield');
 assert(C.breakShield(mode,z,shieldBall,true,0),'power breaks the real active shield');
 assert(!shieldBall.bossBankShot);
 assert.equal(C.badge(mode,z,.1).label,'BREAK!');
 assert.equal(C.hit(mode,z,{},true,0,8).bonus,2.5);
 assert.equal(C.badge(mode,z,.1).label,'WEAK!');
 assert.equal(C.badge(mode,z,.75),null);
 assert(C.breakShield(mode,z,{vy:-380},true,.75),'power continues to break shields even during shared bonus cooldown');
 tele(z,'special_b',1.2,true);
 assert.equal(C.windowType(mode,z,2),null,'no guard bonus during recovery');
}
assert.equal(Object.keys(C.RENEWED).length,12);
for(const mode of ['soccer','crane','menu','unknown']){
 assert.equal(C.hit(mode,mk(1),{bossBank:true},true,0,10),null);
 assert.equal(C.badge(mode,mk(1),0),null);
 assert(!C.breakShield(mode,tele(mk(0,'B01'),'special_b',.8,true),{vy:-300},true,0));
}
assert.equal(C.hit('campaign',{boss:false,bossForm:2,hp:100},{bossBank:true},true,0,10),null);
assert.equal(C.hit('campaign',mk(2),{bossBank:true},false,0,-1),null);
const b={held:false};
for(const kind of ['wall','ceiling']){
 C.ballImpact(b,kind);assert(C.takeBank(b));assert(!C.takeBank(b));
}
for(const kind of ['ball','paddle','citizen','shield','enemy']){
 C.ballImpact(b,'wall');C.ballImpact(b,kind);assert(!C.takeBank(b));
}
C.ballImpact(b,'wall');b.held=true;assert(!C.takeBank(b));
const other={held:false};C.ballImpact(other,'wall');assert(!C.takeBank(b));assert(C.takeBank(other));
const commands=[];const stub=new Proxy({},{get:(o,k)=>o[k]||((...x)=>commands.push([k,...x])),set:(o,k,v)=>(o[k]=v,true)});
assert(C.draw(stub,mk(2),{x:192,y:120,w:66,h:88},'campaign',0));
assert.equal(commands.find(v=>v[0]==='fillText')[1],'BANK');
assert(!commands.some(v=>['stroke','lineTo','arc'].includes(v[0])));
for(const locale of ['ko','en','ja'])assert(C.manual(locale)[1].length===3);
const g=fs.readFileSync('dist/game.js','utf8');
assert(g.includes('impact.bossBank=globalThis.ZZBossCounter.takeBank(b)'));
assert(g.includes("counter=z.boss&&globalThis.ZZBossCounter?.hit(runMode,z,impact,has('power'),clock,directDamage)"));
assert(g.includes('damage(z,directDamage+(counter?.bonus||0)+(ultimate?.profile.bonus||0),false,impact,critical,piercing)'));
assert(g.includes('globalThis.ZZBossCounter?.breakShield(runMode,z,b,has(\'power\'),clock)'));
assert(fs.readFileSync('dist/new-enemy-runtime.js','utf8').includes('onShieldBreak?.(b,e.actor)===true'));
const a=g.indexOf('function hit(z,impact=null,piercing=false)'),d=g.indexOf('function damage(z,n=1');
assert(a!==-1&&d!==-1&&!g.slice(d,a).includes('ZZBossCounter?.hit'));
assert(fs.readFileSync('dist/index.html','utf8').includes('boss-counter.js?v=weak-points-1'));
assert(fs.readFileSync('dist/sw.js','utf8').includes('boss-counter.js?v=weak-points-1'));
assert(!fs.readFileSync('dist/zombie-soccer.html','utf8').includes('boss-counter.js'));
console.log('PASS: all 16 boss identities across 4 modes; bonus cooldown, bank token, live windows, optional power, soccer exclusion, compact badge/manual and direct-hit integration.');
