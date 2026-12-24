'use strict';
const S=require('../dist/zombie-soccer-sim.js'),assert=require('node:assert/strict');
function sample(seed,level){
 const s=S.make(seed,90,undefined,undefined,level),seen=[{},{}],last=new Map();
 let secondShots=0;
 for(let i=0;i<5400&&s.phase!=='end';i++){
  S.tick(s,[{x:s.balls[0].x}]);
  for(const team of [0,1]){
   assert(s.z.filter(z=>z.team===team&&z.role===0&&z.run).length<=1);
  }
  for(const z of s.z){
   const r=z.run;if(!r||r.start!==s.tick)continue;
   assert(s.tick>=120&&s.tick>=(last.get(z.id)||0));
   last.set(z.id,z.nextRun);
   assert(s.balls.some(b=>b.id===r.ball));
   assert.equal(z.role,['cover','block'].includes(r.kind)?0:2);
   assert(Math.hypot(z.vx,z.vy)<1,'readable pause before committing');
   seen[z.team][r.kind]=(seen[z.team][r.kind]||0)+1;
  }
  for(const e of s.events)if(e.tick===s.tick&&e.type==='volley'&&e.ballId)secondShots++;
 }
 return {seen,secondShots,score:s.score};
}
assert.deepEqual(sample(127,1),sample(127,1));
const types=[new Set(),new Set()];let shots=0;
for(const level of [1,9])for(let i=1;i<=6;i++){
 const {seen,secondShots}=sample(i*127,level);
 for(const team of [0,1])for(const k of Object.keys(seen[team]))types[team].add(k);
 shots+=secondShots;
}
for(const t of types)assert.deepEqual([...t].sort(),['block','cover','cutback','decoy','far','feint','near','rebound']);
assert(shots>0);
for(const team of [0,1]){
 const s=S.make(55);s.phase='play';s.tick=151;
 const z=s.z.find(z=>z.team===team&&z.role===2);
 z.run={ball:999,kind:'near',end:200,start:130,prep:8,side:1,weak:-1};
 S.tick(s,[{},{}]);assert.equal(z.run,null,'retired ball releases its runner');
}
console.log('PASS mirrored box runs, recovery, replay determinism, live rebounds and single-back coverage');
