'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const S=require('../dist/zombie-soccer-sim.js');
const make=(level,seed=677)=>S.make(seed,90,[{id:'ace'},{id:'ace'}],[1,0],level);
assert.deepEqual([0,1,2,3,7,8,9,100,-1,NaN].map(S.difficultyForStreak),[1,2,3,4,8,9,9,9,1,1]);
for(let i=1;i<9;i++){
 const a=make(i).difficulty,b=make(i+1).difficulty;
 for(const key of ['zone','speed','aim','shot'])assert.ok(a.keeper[key]<b.keeper[key],key);
 for(const key of ['jitter','specialJitter','reaction','idle'])assert.ok(a.keeper[key]>b.keeper[key],key);
 for(const team of [0,1]){
  for(const key of ['read','pace','press','volley','shot','pass'])assert.ok(a.zombie[team][key]<b.zombie[team][key],key);
  assert.ok(a.zombie[team].tackle>b.zombie[team].tackle);
 }
}
function shots(level){
 let goals=0,returns=0;
 // Same player shots, aimed to the less-covered edges, from differing angles.
 for(let i=0;i<96;i++){
  const s=make(level,1+i*997);s.phase='play';s.z=[];
  const x= i%2 ? S.G0+S.BALL_R+9+(i%4)*8 : S.G1-S.BALL_R-9-(i%4)*8;
  const vx=(i%3-1)*175,speed=460+(i%5)*68,y=335;
  Object.assign(s.balls[0],{x:x-vx*(y-S.Y0)/speed,y,vx,vy:-speed,team:0});
  for(let t=0;t<72&&!s.score[0]&&!s.stats.returns[1];t++)S.tick(s,[{}]);
  goals+=s.score[0];returns+=s.stats.returns[1];
 }
 return {goals,returns};
}
const targets=[1,3,5,7,9].map(shots);console.log('Identical player shots by tier:',targets);
assert.ok(targets[0].goals>targets[4].goals+15);
assert.ok(targets[0].returns<targets[4].returns);
assert.ok(targets.slice(1).every((x,i)=>x.returns>=targets[i].returns-3));
function returnAt(level,t,cpu){
 const s=make(level);s.phase='play';s.z=[];
 const k=s.keep[t],d=t?1:-1;
 Object.assign(s.balls[0],{x:k.x,y:k.y+d*30,vy:-d*645,vx:0});
 S.tick(s,cpu?[{}]:[{},{}]);assert.equal(s.stats.returns[t],1);
 return Math.abs(s.balls[0].vy);
}
assert.equal(returnAt(1,0,true),returnAt(9,0,true),'player physics untouched');
assert.equal(returnAt(1,1,false),returnAt(9,1,false),'direct rival input not subject to CPU tuning');
assert.ok(returnAt(1,1,true)<returnAt(9,1,true)*.81,'early rival return gives more reaction time');
const view=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
assert.match(view,/state=S\.make\(seed,MATCH_SECONDS,match,pair,S\.difficultyForStreak\(winStreak\)\)/);
console.log('PASS gradual goalie and both teams’ intelligence, approachable early saves, capped streak, unchanged player/direct controls');
