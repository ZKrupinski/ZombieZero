'use strict';
const A=require('node:assert/strict'),S=require('../dist/zombie-soccer-sim');
const n=(s,t=1,home={},away={})=>{while(t--)S.tick(s,[home,away]);};
function prep(team,x,y){
 const s=S.make(673);s.phase='play';s.z=[];
 const a=s.support[team];a.first=0;a.seq=0;a.tackles=1;a.contest={x,y,tick:s.tick};
 n(s);A.equal(a.item.x,x);A.equal(a.item.y,y);
 return s;
}
for(const team of [0,1]){
 const d=team?-1:1,x=77;
 const miss=prep(team,x,S.CY),a=miss.support[team];
 n(miss,45,{x:400},{x:400});
 A.equal(a.item.x,x);A.ok(Math.abs(a.item.y-S.CY-d*45*S.DT*S.SUPPLY_SPEED)<1e-6);
 A.equal(Object.keys(a.active).length,0);
 n(miss,150,{x:400},{x:400});A.equal(a.item,null);
 A.ok(!miss.events.some(e=>e.type==='superReady'));
 const caught=prep(team,x,S.CY),c=caught.support[team];
 n(caught,24,{x:345},{x:345});
 const near={x},far={x:400};
 n(caught,120,team?far:near,team?near:far);
 A.ok(c.active.fire>caught.tick);A.equal(c.item,null);
 A.equal(caught.events.find(e=>e.type==='superReady').x,x);
 A.ok(!Object.keys(caught.support[1-team].active).length);
}
// Taking a wide pickup can cost a goal: middle is blocked only if the keeper stays.
for(const chase of [false,true]){
 const s=prep(0,76,476),b=s.balls[0],v=chase?76:S.CX;
 n(s,32,{x:v});
 Object.assign(b,{x:S.CX,y:510,vx:0,vy:342,owner:null,lock:0,inv:0,last:-1,goalMouth:null});
 n(s,70,{x:v});
 A.equal(s.score[1],chase?1:0);
 A.equal(Boolean(s.support[0].active.fire),chase);
}
console.log('Straight mirrored lanes, no magnet catches, timed expiry, player choice between a wide item and goal coverage');
