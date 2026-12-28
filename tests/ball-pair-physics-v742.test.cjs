'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),P=require('../dist/ball-pair-physics.js'),S=require('../dist/zombie-soccer-sim.js');
const bounds={left:0,right:450,top:0,bottom:710};
const ball=(x,y,vx,vy,extra={})=>({x,y,vx,vy,...extra});
function step(bs,dt,r=8,cb){
 const snap=P.capture(bs,dt);for(const b of bs){b.x+=b.vx*dt;b.y+=b.vy*dt;}return P.resolve(bs,snap,dt,()=>r,bounds,cb);
}
test('single ball unchanged; no allocation or contact',()=>{
 const b=ball(100,200,600,0);assert.equal(P.capture([b],1/60),null);assert.equal(step([b],1/60),0);assert.equal(b.x,110);assert.equal(b.vx,600);
});
test('head-on fast swept contact; no crossing, no repeat, conserve skill payload',()=>{
 const fire={skill:'fire'},pierce={skill:'pierce'};
 const a=ball(180,240,1250,0,{special:fire}),b=ball(220,240,-1250,0,{special:pierce});
 let count=0;assert.equal(step([a,b],.034,8,(aa,bb,h)=>{count++;assert.equal(h.swept,true)}),1);
 assert(a.x<b.x&&a.vx<0&&b.vx>0);assert.equal(a.special,fire);assert.equal(b.special,pierce);
 assert(Math.hypot(a.vx,a.vy)<=1250&&Math.hypot(b.vx,b.vy)<=1250);assert.equal(step([a,b],.016,8),0);assert.equal(count,1);
});
test('oblique reflection, small and enlarged ball radius, no unbounded speed',()=>{
 for(const r of [4.8,8,12,16])for(let i=0;i<40;i++){
  const a=ball(150,220,600,30),b=ball(150+2*r+8,220+r*.6+(i%3-1)*.2,-420,-20);const e=a.vx*a.vx+a.vy*a.vy+b.vx*b.vx+b.vy*b.vy;
  assert.equal(step([a,b],.04,r),1);const next=a.vx*a.vx+a.vy*a.vy+b.vx*b.vx+b.vy*b.vy;assert(next<=e+1e-6);assert(Math.hypot(a.x-b.x,a.y-b.y)>=2*r-.15);assert(Number.isFinite(a.vy));
 }
});
test('split grace, held, retired, dribbled and goal mouth exclusions',()=>{
 for(const extra of [{pairGrace:P.SPAWN_GRACE},{held:true},{owner:7},{goalMouth:0}]){
  const a=ball(220,330,500,0,extra),b=ball(222,330,-500,0);assert.equal(step([a,b],.016),0);assert.equal(a.vx,500);
 }
 const a=ball(140,240,500,0),b=ball(180,240,-500,0);const s=P.capture([a,b],.05);a.x+=25;b.x-=25;
 assert.equal(P.resolve([a],s,.05,()=>8,bounds),0);
});
test('coincident split and six-ball chained collision remain finite and bounded',()=>{
 let a=ball(220,240,500,0),b=ball(220,240,500,0);assert.equal(step([a,b],.016),0);assert(Math.hypot(a.x-b.x,a.y-b.y)>=16);
 const bs=Array.from({length:6},(_,i)=>ball(160+i*26,310,i%2?-500:500,0));
 for(let i=0;i<600;i++){const snap=P.capture(bs,1/60);for(const b of bs){b.x+=b.vx/60;if(b.x<8||b.x>442){b.x=Math.max(8,Math.min(442,b.x));b.vx*=-1;}}P.resolve(bs,snap,1/60,()=>8,bounds);for(const b of bs){assert(Number.isFinite(b.x)&&Number.isFinite(b.vx));assert(b.x>=8&&b.x<=442);}}
});
test('actual soccer fixed tick deflects two balls and keeps original skill owner',()=>{
 const s=S.make(741);s.phase='play';s.support[0].active.dual=s.tick+120;
 for(const z of s.z){z.stun=5;z.x=350;z.y=410;}
 const a=s.balls[0],b={...a,id:++s.ballId};
 const spec={skill:'fire',seconds:5,team:0,hits:2,hitIds:0,pierce:false,power:false};
 Object.assign(a,{x:105,y:230,vx:610,vy:0,team:0,playTeam:0,touchTeam:0,pairGrace:0,special:spec,cleanKick:true,directPlayerShot:true,owner:null});
 Object.assign(b,{x:132,y:230,vx:-610,vy:0,team:1,playTeam:1,touchTeam:1,pairGrace:0,special:null,cleanKick:true,directPlayerShot:true,owner:null});s.balls.push(b);
 S.tick(s,[{},{}]);
 assert(a.vx<0&&b.vx>0);assert.equal(a.special,spec);assert.equal(b.special,null);assert.equal(a.playTeam,0);assert.equal(b.playTeam,1);assert.equal(a.cleanKick,false);assert.equal(b.cleanKick,false);assert.equal(a.directPlayerShot,false);assert(s.events.some(e=>e.type==='ballPair'));assert.deepEqual(s.score,[0,0]);
});
