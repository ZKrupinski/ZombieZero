'use strict';
const assert=require('node:assert/strict'),S=require('../dist/zombie-soccer-sim.js');
const make=()=>{const s=S.make(667,90);s.phase='play';s.z=[];return s;};
const n=(s,t,cmd={},ai={})=>{while(t--)S.tick(s,[cmd,ai]);};
const put=(s,x,y,vx,vy,ext={})=>Object.assign(s.balls[0],{x,y,vx,vy,owner:null,lock:0,inv:0,last:-1,playTeam:-1,touchTeam:-1,cleanKick:false,goalMouth:null,special:null,pass:null,...ext});
const launch=(s,dx=0)=>{const k=s.keep[0];put(s,k.x+dx,k.y-45,0,472);n(s,1,{dx:Math.sign(dx)});return s.balls[0]};
{
 const s=make();s.support.tackles=2;put(s,52,280,0,236);n(s,1);
 assert.ok(s.support.item&&!s.support.armed);
 const type=s.support.item.skill;
 n(s,42);assert.equal(s.support.armed,type);
 const k=s.keep[0];put(s,k.x,k.y-45,0,300);n(s,1);
 assert.equal(s.balls[0].special.skill,type);assert.equal(s.support.armed,null);
 assert.equal(s.events.filter(e=>e.type==='superShot').length,1);
 n(s,3);assert.equal(s.balls.length,1);
}
{
 const s=make();
 for(let i=0;i<3;i++){launch(s);put(s,75,240,0,-238);n(s,151);}
 assert.equal(s.events.filter(e=>e.type==='superSupply').length,1);
 assert.equal(s.events.filter(e=>e.type==='superShot').length,0);
}
{
 const s=make();put(s,55,330,0,260);n(s,1560);
 assert.equal(s.events.filter(e=>e.type==='superSupply').length,0);
 n(s,54+75,{x:420});
 assert.equal(s.events.filter(e=>e.type==='superSupply').length,1);
 assert.ok(s.support.armed,'missed drops magnetize');
 n(s,1600);assert.equal(s.events.filter(e=>e.type==='superSupply').length,1);
}
for(const skill of ['fire','pierce','curve']){
 const left=make(),right=make();
 left.support.armed=right.support.armed=skill;
 const a=launch(left,-21),b=launch(right,21);
 assert.equal(a.special.skill,skill);assert.equal(b.special.skill,skill);
 assert.ok(Math.hypot(a.vx,a.vy)>630);
 assert.ok(a.vy<0&&b.vy<0);
 assert.ok(S.previewTarget(left.keep[0],{x:218,y:470,vx:0,vy:400})<S.CX-16);
 left.keep[1].x=395;right.keep[1].x=83;
 const goalX=s=>{for(let i=0;i<85&&!s.score[0];i++)n(s,1);return s.events.find(e=>e.type==='goal');};
 const l=goalX(left),r=goalX(right);
 assert.ok(l?.x<S.CX-15&&r?.x>S.CX+15,skill+' can aim at opposite corners');
 assert.equal(left.score[0],1);assert.equal(left.balls[0].special,null);
}
{
 const s=make(),z=S.make(1).z[0];s.z=[z];z.x=z.hx=240;z.y=z.hy=360;s.support.armed='pierce';launch(s);
 put(s,z.x,z.y+1,0,-760,{special:{skill:'pierce',steer:0,seconds:1,hits:3,hitIds:0},playTeam:0});
 n(s,1);assert.equal(s.balls[0].special.hits,2);assert.equal(s.z.length,1);assert.ok(s.balls[0].vy<0);
 assert.ok(s.events.some(e=>e.type==='superBreak'));
}
{
 const s=make(),k=s.keep[1];s.support.armed='fire';
 put(s,k.x,k.y+39,0,-650,{special:{skill:'fire',steer:0,seconds:1,hits:1,hitIds:0},playTeam:0});
 n(s,1);assert.equal(s.stats.returns[1],1);assert.equal(s.balls[0].special,null);
 assert.equal(s.support.armed,'fire');assert.equal(s.events.filter(e=>e.type==='superShot').length,0);
}
console.log('Soccer support: earned toss, miss count, dry spell, pickup, aimed finishers, knockback, one ball and keeper saves.');
