'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
let saved,blocked=false;
function boot(){
 const ctx=vm.createContext({window:{},document:{getElementById:()=>null},localStorage:{
  getItem:()=>saved,setItem:(k,v)=>{if(blocked)throw Error('quota');saved=v}
 }});
 for(const name of ['crane','garage','progression'])vm.runInContext(fs.readFileSync('dist/'+name+'.js','utf8'),ctx);
 ctx.window.ZZGarage.enableCrane();
 return ctx.window.ZZProgression;
}
let p=boot();
assert.equal(p.garage().tickets,10);
assert(!p.claimGoal('campaign1'));
p.startRun('campaign');
assert(p.grant('wave',1,10));
assert(!p.grant('wave',1,10));
assert(p.grant('boss',1,25));
const r=p.finishRun(400,0,'ace');
assert.equal(r.clears,1);assert.equal(r.coins,1);assert.equal(r.rank,1);
assert.equal(p.finishRun(400,0,'ace'),null);
blocked=true;
assert(!p.claimGoal('campaign1'));assert.equal(p.chips(),35);
blocked=false;
assert(p.claimGoal('campaign1'));assert.equal(p.chips(),40);
assert(p.purchase('dual'));assert(p.claimGoal('upgrade1'));
assert.equal(p.garage().tickets,13);
p=boot();
assert(!p.claimGoal('campaign1'));assert(!p.claimGoal('upgrade1'));
assert.equal(p.records('campaign').length,1);
for(let i=1;i<=6;i++){
 p.startRun('endless');p.grant('wave',1,10);
 p.finishRun(100-i,i,'ace');
}
assert.equal(p.records('endless').length,5);
assert.equal(p.records('endless')[0].seconds,6);
assert.equal(p.records('campaign')[0].score,400);
assert(p.claimGoal('mastery1'));
const legacy=JSON.parse(saved);
delete legacy.garage.milestones;
delete legacy.garage.records;
legacy.garage.best.campaign=10;
legacy.garage.craneOwned=['ace','ruby'];
saved=JSON.stringify(legacy);
p=boot();
assert.equal(p.records('campaign').length,0);
assert(p.claimGoal('collection2'));
assert(!p.claimGoal('campaign10'));
for(const n of [1,5,10])assert(p.claimGoal('campaign'+n));
assert.equal(p.garage().best.campaign,10);
assert.equal(p.garage().xp[0],7);
console.log('Career goals, failed save rollback, legacy claims, replay and separate top fives verified');
