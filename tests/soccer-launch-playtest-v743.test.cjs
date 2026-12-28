'use strict';
const assert=require('node:assert/strict'),S=require('../dist/zombie-soccer-sim.js');
// Identical approximate, imperfect steering for each tier. This is not a
// human win-rate forecast: the test checks whole matches, state and direction
// of difficulty rather than deliberately forcing a goal or injecting a result.
const results=[];
for(const level of [1,5,9]){
 let wins=0,losses=0,over=0,goals=0,conceded=0;
 for(let j=0;j<12;j++){
  const seed=786+997*j,pair=S.pickClubs(seed,[],[]),hero={id:'ace',speed:510,reach:68,power:1};
  const s=S.make(seed,90,[hero,hero],pair,level);
  let target=225;
  for(let t=0;t<60*240&&s.phase!=='end';t++){
   if(t%12===0){
    const approaching=s.balls.filter(b=>b.vy>35).sort((a,b)=>b.y-a.y)[0];
    const b=approaching||s.balls[0];
    if(b){const x=b.x+b.vx*Math.max(0,Math.min(.28,(s.keep[0].y-b.y)/Math.max(50,b.vy)));
     target=Math.max(65,Math.min(415,x+Math.sin(j+t/90)*18));}
   }
   S.tick(s,[{x:target}]);
   assert.equal(s.z.length,10);assert(s.balls.length<=S.MAX_BALLS);
   assert(s.balls.every(b=>Number.isFinite(b.x+b.y+b.vx+b.vy)));
  }
  assert.equal(s.phase,'end','normal or golden-goal match ends in finite time');
  assert.notEqual(s.score[0],s.score[1]);assert.equal(s.time,0);
  wins+=+(s.score[0]>s.score[1]);losses+=+(s.score[0]<s.score[1]);over+=+s.overtime;goals+=s.score[0];conceded+=s.score[1];
 }
 results.push({level,wins,losses,over,goals,conceded});
}
assert(results[0].goals-results[0].conceded>results[1].goals-results[1].conceded);
assert(results[1].goals-results[1].conceded>results[2].goals-results[2].conceded);
console.log('PASS 36 complete seeded matches, progressive difficulty, no disappearing players, finite multiball and golden goal:',JSON.stringify(results));
