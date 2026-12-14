'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const S=require('../dist/zombie-soccer-sim');
function game(kind,team){
 const s=S.make(19,90,undefined,team?[kind===0?1:0,kind]:[kind,kind===0?1:0]);
 s.phase='play';s.claimAt=120;s.volleyAt=120;s.z.forEach(z=>{z.stun=100;z.x=z.team?405:74;z.y=190+z.role*65;});
 const z=s.z.find(z=>z.team===team),b=s.balls[0];
 Object.assign(z,{x:240,y:385,tx:240,ty:385,hx:240,hy:385,stun:0});
 return {s,z,b};
}
let dribbles=0,bounces=0;
for(let k=0;k<S.CLUBS.length;k++)for(const team of [0,1]){
 for(const x of [S.X0+18,240,S.X1-18]){
  const {s,z,b}=game(k,team);
  Object.assign(z,{x,tx:x,hx:x});Object.assign(b,{x,y:z.y,owner:z.id,carry:1,carryDir:team?1:-1});
  for(let f=0;f<10;f++){
   S.tick(s,[{},{}]);assert.equal(b.owner,z.id);
   assert.ok(!S.zombieBallOverlap(k,b.x-z.x,b.y-z.y),'carried ball has a clear outline: '+[k,team,x,f]);
   assert.ok(b.x>=S.X0+S.BALL_R&&b.x<=S.X1-S.BALL_R);
  }
  dribbles++;
 }
 for(const direction of [-1,1]){
  const {s,z,b}=game(k,team);
  Object.assign(b,{x:240+direction*37,y:z.y-18,vx:-direction*838,vy:0,owner:null,inv:0});
  S.tick(s,[{},{}]);
  assert.ok(s.events.some(e=>e.type==='bump'));
  assert.ok(direction*b.vx>0,'still rebounds away');
  assert.ok(!S.zombieBallOverlap(k,b.x-z.x,b.y-z.y),'bounce leaves the ball outside torso');
  bounces++;
 }
}
const v=fs.readFileSync('dist/zombie-soccer-view.js','utf8'),render=v.slice(v.indexOf('function render(){'),v.indexOf('function drawImpactFX'));
assert(render.indexOf('occludedBalls)paintBallFace')<render.indexOf(')actor(q'));
assert(render.indexOf('fieldBalls)paintBallFace')>render.indexOf(')actor(q'));
assert.match(v,/b.goalMouth!=null\)return false/);
console.log({dribbles,bounces,kindCount:S.CLUBS.length});
