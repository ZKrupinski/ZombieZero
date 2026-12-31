'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
function fixture(){
 const context={window:{},performance:{now:()=>0}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist/crane.js'),'utf8'),context);
 const C=context.window.ZZCrane,alpha=new Uint8Array(C.MASK*C.MASK);
 for(let y=28;y<68;y++)for(let x=28;x<68;x++)alpha[y*C.MASK+x]=255;
 const roster=['ace','ruby','liam','mechanic','luna','bunny','zero','riot','yuki','peach','scarlet'].map(id=>({id}));
 for(const item of [...roster,...C.ZOMBIES])C.registerMask(item.id,alpha);
 return {C,roster,alpha};
}
const rngFor=i=>{let s=i+1;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)};
test('mascot stock: many common green dolls, exact aggregate hero/zombie split and caps',()=>{
 const {C,roster}=fixture();let count=0,zh=0;
 for(let i=0;i<1000;i++){
  const p=C.stockPolicy({best:{campaign:0},craneOwned:['ace'],craneCaughtCounts:{}},roster);
  const ids=C.stockIds(p.heroes,p.zombies,34,rngFor(i),p.featured,p.remaining,p.returning);
  const n=ids.filter(id=>id==='z_green_zombie').length;count+=n;zh+=ids.filter(C.isZombie).length;
  assert.ok(n>=2);assert.equal(ids.length,34);assert.ok(ids.every(id=>C.stockTier(id)===0));
  for(const limit of [0,1,2,3]){
   const q=C.stockPolicy({best:{campaign:0},craneOwned:['ace'],craneCaughtCounts:{z_green_zombie:30-limit}},roster);
   const selected=C.stockIds(q.heroes,q.zombies,34,rngFor(i),q.featured,q.remaining,q.returning).filter(id=>id==='z_green_zombie').length;
   assert.ok(selected<=Math.max(1,limit));if(limit)assert.ok(selected>=Math.min(2,limit));
  }
 }
 assert.equal(zh,15942);assert.equal(count,4791);
});
test('serial appearance: 34 unique per fresh board; visual keys not stock IDs; exact prize key',()=>{
 const {C,roster,alpha}=fixture();
 assert.equal(C.visualKey('z_green_zombie','1-mix-2'),'z_green_zombie');
 for(let i=0;i<C.MASCOT_LOOK_COUNT;i++)C.registerMask(C.mascotLookKey(i),alpha);
 const keys=Array.from({length:34},(_,i)=>C.visualKey('z_green_zombie','1-mix-'+i));
 assert.equal(new Set(keys).size,34);assert.ok(keys.every(k=>!C.isZombie(k)));
 assert.equal(C.visualKey('z_red_barrel','1-mix-2'),'z_red_barrel');
 const d={best:{campaign:0},craneOwned:['ace'],craneCaughtCounts:{},tickets:10,crane:{version:7,round:1,attempts:0,kicks:3,stirs:0,bodies:[{id:'z_green_zombie',serial:'1-mix-2',x:44,y:560,a:0,vx:0,vy:180,w:0}]}};
 C.migrate(d,roster);assert.equal(C.modify(d,'crane-init',null,roster),0);assert.equal(C.modify(d,'crane-settle',{kind:'settle',x:240},roster),0);
 const prize=d.crane.last.rewards[0];assert.equal(prize.id,'z_green_zombie');assert.equal(prize.look,keys[2]);assert.equal(prize.nuts,1);assert.equal(d.craneCaughtCounts.z_green_zombie,1);assert.equal(d.craneNuts,1);assert.equal(d.tickets,10);assert.equal(d.craneCredits,0);
});
