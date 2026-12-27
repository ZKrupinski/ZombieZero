'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),S=require('../dist/zombie-soccer-sim.js');
const make=()=>{const s=S.make(667,90);s.phase='play';s.z=[];return s;};
const n=(s,t,cmd={},ai={})=>{while(t--)S.tick(s,[cmd,ai]);};
const put=(s,x,y,vx,vy,ext={})=>Object.assign(s.balls[0],{x,y,vx,vy,owner:null,lock:0,inv:0,last:-1,playTeam:-1,touchTeam:-1,cleanKick:false,goalMouth:null,special:null,pass:null,...ext});
const launch=(s,team,dx=0)=>{const k=s.keep[team],d=team?1:-1;put(s,k.x+dx,k.y+d*30,0,-d*472);
 const c={dx:Math.sign(dx)};n(s,1,team?{}:c,team?c:{});return s.balls[0]};
for(const team of [0,1]){
 const s=make(),a=s.support[team],other=s.support[1-team];
 a.tackles=1;a.contest={x:177,y:328,tick:s.tick};
 put(s,52,280,0,236);n(s,1);
 assert.ok(a.item);assert.equal(other.item,null);
 assert.deepEqual({x:a.item.x,y:a.item.y},{x:177,y:328});
 assert.equal(s.events.find(e=>e.type==='superSupply').team,team);
 const type=a.item.skill,from={...a.item},dir=team?-1:1;
 n(s,32,{x:395},{x:395});
 assert.equal(a.item.x,from.x,'x stays at the contest');
 assert.ok(Math.abs(a.item.y-from.y-dir*S.SUPPLY_SPEED*S.DT*32)<.001);
 const steer={x:from.x};
 for(let i=0;i<180&&a.item;i++)n(s,1,team?{x:395}:steer,team?steer:{x:395});
 assert.ok(a.active[type]>s.tick);
 assert.equal(s.events.find(e=>e.type==='superReady').x,from.x);
}
{
 const s=make();put(s,55,330,0,260);n(s,1560);
 assert.equal(s.events.filter(e=>e.type==='superSupply').length,0,'no supply without a contest');
}
for(const skill of ['fire','pierce','power'])for(const team of [0,1]){
 const left=make(),right=make();
 left.support[team].active[skill]=right.support[team].active[skill]=500;
 const a=launch(left,team,-21),b=launch(right,team,21);
 assert.equal(a.special.skill,skill);assert.equal(b.special.skill,skill);
 assert.ok(Math.hypot(a.vx,a.vy)>630);
 left.keep[1-team].x=395;right.keep[1-team].x=83;
 const goalX=s=>{for(let i=0;i<85&&!s.score[team];i++)n(s,1);return s.events.find(e=>e.type==='goal');};
 assert.ok(goalX(left)?.x<S.CX-15&&goalX(right)?.x>S.CX+15,skill+' can aim toward either corner');
 assert.equal(left.score[team],1);assert.equal(left.balls[0].special,null);
}
{
 const s=make(),[a,b,c]=S.make(1).z;s.z=[a,b,c];
 for(const [i,z] of s.z.entries()){z.x=z.hx=240+i*35;z.y=z.hy=350;z.stun=0;}
 const special=skill=>({skill,team:0,seconds:1,hits:skill==='pierce'?3:0,hitIds:0});
 let ball=put(s,240,365,0,-830,{special:special('power'),playTeam:0});
 n(s,1);
 assert.ok(ball.y>352,'power shot must resolve at contact, not phase through');
 assert.ok(ball.vy<-470&&ball.vy> -800&&Math.abs(ball.vx)>20,'power maintains forward drive with momentum loss and deflection');
 assert.ok(s.z.every(z=>z.fall>.45&&Math.abs(z.kx)>200),'all nearby zombies are pushed physically');
 assert.equal(s.z.length,3);
 const impact=s.events.find(e=>e.type==='superBreak');
 assert.equal(impact.skill,'power');assert.equal(impact.team,0);
 s.z=[a];a.stun=0;a.x=240;a.y=350;
 ball=put(s,240,365,0,-830,{special:special('pierce'),playTeam:0});
 n(s,1);
 assert.equal(ball.special.hits,2);assert.ok(Math.abs(ball.vx)<1&&ball.vy< -800,'pierce keeps direction and speed');
}
for(const shooting of [0,1]){
 const s=make(),saving=1-shooting,k=s.keep[saving],d=saving?-1:1;
 const a=s.support[shooting];a.shot=100;
 put(s,k.x,k.y-d*29,0,d*710,{special:{skill:'power',team:shooting,seconds:1,hits:0,hitIds:0},playTeam:shooting});
 n(s,1);assert.equal(s.stats.returns[saving],1);assert.equal(s.balls[0].special,null);
 assert.equal(a.misses,1);
}
const view=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
assert.match(view,/window\.ZZItemIcons/);
assert.match(view,/g\.arc\(0,0,12\.2[^\n]+ratio/);
assert.doesNotMatch(view,/MOON CURVE|\bcurve:'/);
console.log('Two-sided supply and launch, original icons and vertical manual catches, six aimed-goal cases, colliding area knockback vs piercing, both keepers can save.');
