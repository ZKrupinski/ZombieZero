'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),S=require('../dist/zombie-soccer-sim.js');
const serial=s=>JSON.stringify(s);
let a=S.make(84,18),b=S.make(84,18);
for(let i=0;i<1100;i++){
 const commands=[{dx:i%120<60?1:-1,kick:i%56===0},{x:233+(i%117),kick:i%66===0}];
 S.tick(a,commands);S.tick(b,commands);
}
assert.equal(serial(a),serial(b),'same tick input and seed produce byte-identical match state');
for(const s of [a,b]){
 assert.equal(s.z.filter(p=>p.team===0).length,4);
 assert.equal(s.z.filter(p=>p.team===1).length,4);
 assert.ok(s.keep.every(k=>k.x>=S.G0-43&&k.x<=S.G1+43));
}
const s=S.make(69);s.phase='play';s.ball={x:240,y:S.Y1-43,vx:0,vy:531,owner:null,touch:null,block:.1};S.tick(s,[{kick:true},{}]);
assert.ok(s.ball.vy<0&&s.stats.save===1,'player dive turns a shot away');
const score=(x,y,vy,team)=>{s.phase='play';s.ball={x,y,vx:0,vy,owner:null,touch:null,block:1};s.stats.lastTeam=team;S.tick(s,[{},{}]);};
score(300,S.Y0-3,-620,0);assert.deepEqual(s.score,[1,0]);
score(300,S.Y1+3,620,0);assert.deepEqual(s.score,[1,1]);assert.equal(s.stats.own,1);
score(74,S.Y0-3,-620,0);assert.deepEqual(s.score,[1,1]);assert.ok(s.ball.vy>0);
const draw=S.make(455,0);draw.phase='play';S.tick(draw,[{},{}]);assert.equal(draw.overtime,true);
draw.ball={x:300,y:S.Y0-3,vx:0,vy:-650,owner:null,touch:null,block:1};S.tick(draw,[{},{}]);for(let i=0;i<90;i++)S.tick(draw,[{},{}]);
assert.equal(draw.phase,'end','golden goal ends the match');
const totals={pass:0,shot:0,save:0,foul:0,mishap:0,tumble:0,whiff:0,own:0};
for(let seed=186;seed<234;seed++){
 const m=S.make(seed);let ticks=0,signs=0;
 while(m.phase!=='end'&&ticks++<9000){
  S.tick(m,[{x:240+Math.sin(ticks/38)*45,kick:ticks%62===0}]);
  assert.ok(Math.hypot(m.ball.vx,m.ball.vy)<=S.MAX_KICK+.001,'ball speed always stays within the readable limit');
  if(m.z.some(z=>z.wind?.life>=.38))signs++;
 }
 assert.ok(signs>12,'a visible wind-up precedes shots');
 assert.equal(m.phase,'end');assert.ok(m.stats.shot>0&&m.stats.pass>0);
 assert.ok(m.score.every(v=>v>=0&&v<22));
 for(const k of Object.keys(totals))totals[k]+=m.stats[k];
}
for(const n of ['foul','mishap','save','whiff'])assert.ok(totals[n]>=30);
assert.ok(totals.tumble>=8);
assert.equal(S.BALL_R,12);
assert.match(fs.readFileSync('dist/index.html','utf8'),/id="soccer-entry" href=".\/zombie-soccer.html\?v=645"/);
assert.match(fs.readFileSync('dist/zombie-soccer.html','utf8'),/width="480" height="760"/);
assert.equal(fs.readFileSync('dist/zombie-soccer-pitch.webp').subarray(8,12).toString(),'WEBP');
console.log('PASS schoolyard match: input replay, keeper save, goals and own goals, side boards, golden goal, slower shots and comic accidents in 48 seeded fixtures',totals);
