'use strict';
const A=require('node:assert/strict'),S=require('../dist/zombie-soccer-sim');
const n=(s,t=1,c0={},c1={})=>{while(t--)S.tick(s,[c0,c1]);};
const make=()=>{const s=S.make(123);s.phase='play';s.z=[];return s;};
const prep=(s,team,id)=>{const a=s.support[team];a.first=S.SUPERS.indexOf(id);a.seq=0;a.lastGift=-900;a.tackles=1;a.contest={x:s.keep[team].x,y:S.receivePoint(s.keep[team]).y+(team?34:-34),tick:s.tick};n(s);return a;};
const catchIt=(s,team,id)=>{
 const k=s.keep[team],a=prep(s,team,id);
 const {x,y}=a.item,dir=team?-1:1;
 A.equal(a.item.skill,id);
 A.equal(y,S.receivePoint(k).y-dir*34);
 for(let i=0;i<25&&a.item;i++)n(s,1,team?{}:{x},team?{x}:{});
 A.equal(a.item,null);A.equal(a.active[id],s.tick+S.SKILL_SECONDS[id]*60);
 const e=s.events.findLast(e=>e.type==='superReady'&&e.team===team);
 A.equal(e.x,x);A.ok(Math.abs(e.y-S.receivePoint(k).y)<=S.CATCH_DEPTH);
};
function shoot(s,t){
 const k=s.keep[t],d=t?1:-1,b=s.balls[0];
 Object.assign(b,{x:k.x,y:k.y+d*30,vy:-d*510,vx:0,goalMouth:null,lock:0,owner:null,last:-1});
 n(s);return b;
}
for(const t of [0,1]){
 const s=make(),a=s.support[t];
 catchIt(s,t,'fire');catchIt(s,t,'pierce');catchIt(s,t,'power');
 const timers={...a.active};
 for(let i=0;i<2;i++){
  const b=shoot(s,t);A.ok(b.special.fire&&b.special.pierce&&b.special.power);
  A.equal(b.special.hits,4);A.deepEqual(a.active,timers,'returns never spend the timer');
 }
 catchIt(s,t,'dual');A.equal(s.balls.length,2);
 catchIt(s,t,'triple');A.equal(s.balls.length,6);
 A.ok(s.balls.slice(1).every(b=>b.vy*(t?1:-1)>0&&b.special?.power));
 const old=s.balls.slice(),before=s.score[0];
 for(const b of old)Object.assign(b,{x:90,y:S.CY,vx:0,vy:90,goalMouth:null,owner:null});
 // An extra scores in regulation, without resetting the original or all extras.
 Object.assign(old[1],{x:S.CX,y:S.Y0-S.BALL_R,vx:0,vy:-280,goalMouth:0,owner:null});n(s);
 A.equal(s.score[0],before+1);A.equal(s.balls[0],old[0]);A.notEqual(s.balls[1],old[1]);A.equal(s.balls.length,6);
 a.active.dual=s.tick+1;n(s);A.equal(s.balls.length,3);A.ok(!('dual' in a.active));
 a.active.triple=s.tick+1;n(s);A.equal(s.balls.length,1);
 for(const id of ['fire','pierce','power'])a.active[id]=s.tick+1;
 A.equal(shoot(s,t).special,null);
 A.ok(!Object.keys(s.support[1-t].active).length);
}
{
 const s=make();catchIt(s,0,'triple');s.overtime=true;s.time=0;s.score=[2,2];
 for(const b of s.balls.slice(1))Object.assign(b,{x:S.CX,y:S.Y0-S.BALL_R,vx:0,vy:-280,goalMouth:0,owner:null});
 n(s);A.equal(s.phase,'end');A.deepEqual(s.score,[3,2]);n(s,60);A.deepEqual(s.score,[3,2]);
}
{
 const s=make();catchIt(s,0,'dual');catchIt(s,1,'triple');
 A.equal(s.balls.length,3,'separate teams do not multiply each other');
}
const picks=[0,0],both=[false,false],counts=new Set();
for(let seed=1;seed<=12;seed++){
 const s=S.make(seed,50),got=new Set();
 for(let t=0;t<7800&&s.phase!=='end';t++){
  const b=s.balls.reduce((best,p)=>p.vy>60&&p.y>420&&(!best||(S.Y1-p.y)/p.vy<(S.Y1-best.y)/best.vy)?p:best,null);
  const item=s.support[0].item,eta=item?(S.receivePoint(s.keep[0]).y-item.y)/S.SUPPLY_SPEED:Infinity;
  S.tick(s,[{x:b?b.x:item&&eta<1&&eta>-.08?item.x:240}]);counts.add(s.balls.length);
  A.ok(s.balls.length<=6);
  for(const e of s.events){
   if(e.type!=='superSupply'||got.has(e.id))continue;
   got.add(e.id);picks[e.team]++;A.ok(e.y>S.Y0&&e.y<S.Y1);
  }
  for(const a of [0,1])if(Object.values(s.support[a].active).filter(x=>x>s.tick).length>1)both[a]=true;
  const owners=s.balls.map(b=>b.owner).filter(o=>o!==null);A.equal(new Set(owners).size,owners.length);
 }
}
A.ok(picks.every(n=>n>10));A.ok(counts.has(2)&&counts.has(3));
console.log('Contest sources, both teams, repeated stacked returns, 2/3/6 balls, independent expiry, regulation and one golden goal',picks,[...counts]);
