'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx={window:{},Math,performance:{now:()=>Date.now()}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('dist/crane.js','utf8'),ctx);
const C=ctx.window.ZZCrane,roster=['ace','ruby','mechanic'].map(id=>({id}));
const common=C.ZOMBIES.filter(z=>C.stockTier(z.id)===0),elite=C.ZOMBIES.filter(z=>C.stockTier(z.id)===1),boss=C.ZOMBIES.filter(z=>C.stockTier(z.id)===2);
assert(common.every(z=>C.dollSize(z.id)===56));
assert(elite.every(z=>C.dollSize(z.id)===88*2/3));
assert.deepEqual(Array.from(boss,z=>C.dollSize(z.id)),[70*2/3,70*2/3,56,60]);
assert.equal(C.dollSize('ace'),84);
for(const id of [...common,...elite].map(z=>z.id)){assert(Math.abs(C.dollScale(id,100,140)*140-C.dollSize(id))<1e-6);assert(Math.abs(C.dollScale(id,120,80)*120-74*2/3)<1e-6);}
for(const h of [...roster,...C.ZOMBIES]){
 const a=new Uint8Array(C.MASK*C.MASK);for(let y=12;y<84;y++)for(let x=12;x<84;x++){
  const xx=x-47.5,yy=y-47.5;
  if((Math.abs(xx)<21&&yy>-36&&yy<7)||(Math.abs(xx)<34&&yy>3&&yy<32))a[y*96+x]=255;
 }C.registerMask(h.id,a);
}
const doll=(id,serial,x,y=502)=>({id,serial,x,y,a:0,vx:0,vy:0,w:0});
const board=(bodies)=>({version:C.BOARD_VERSION,round:1,attempts:0,kicks:3,bodies});
const target=doll('z_green_zombie','left',210),other=doll('z_green_zombie','right',270);
const c={x:240,y:460,tilt:0,gap:30,leftGap:30,rightGap:30,leftBlocked:'left',rightBlocked:'right',active:true};
assert(C.separateSplitGrip(c,[target,other],240));assert.equal(c.target,'left');assert.equal(c.splitGripTarget,'left');assert(c.x<240&&other.vx>0);assert.equal(target.vx,0);
// No fake opposed contact merely from the arbitration; no free capture.
assert.equal(C.gripKind(c,target),null);
assert.equal(C.gripKind(c,other),null);
const wall={...c,rightBlocked:'wall'};assert(!C.separateSplitGrip(wall,[target,other],240));
const b=board([doll('z_green_zombie','left',220),doll('z_green_zombie','right',298)]);
const hit=C.simulate(b,{kind:'grab',x:220,depth:520},true);
assert.equal(hit.caught.length,1);assert.equal(hit.caught[0],'z_green_zombie');
assert(hit.frames.some(f=>f.claw.heldSerial==='left'));
assert(hit.frames.every(f=>!f.claw.heldSerial||f.claw.heldSerial==='left'));
assert(hit.board.bodies.some(v=>v.serial==='right'));
assert.equal(hit.frames.at(-1).prizes.length,1);
const miss=C.simulate(b,{kind:'grab',x:405,depth:520},true);assert.equal(miss.caught.length,0);
const saved={tickets:9,craneCredits:2,craneNuts:4,craneOwned:['ace'],craneCaughtCounts:{},badges:0,best:{campaign:0},crane:{...board([doll('z_green_zombie','falling',45,580),doll('ace','kept',300)]),version:7,round:3,attempts:7}};
assert.equal(C.modify(saved,'crane-init',null,roster),0);
assert.equal(saved.crane.version,9);assert(saved.crane.sizeReflow);
assert.equal(saved.crane.bodies[0].serial,'falling');assert.equal(saved.crane.attempts,7);
assert.equal(C.modify(saved,'crane-settle',{x:240},roster),0);assert(!saved.crane.sizeReflow);
assert.equal(saved.craneCaughtCounts.z_green_zombie,1);assert.equal(saved.craneNuts,5);
assert.equal(saved.craneCredits,2);assert.equal(saved.tickets,9);assert.equal(saved.crane.bodies[0].serial,'kept');
assert.equal(C.modify(saved,'crane-settle',{x:240},roster),0);assert.equal(saved.craneCaughtCounts.z_green_zombie,1);
console.log('PASS v761: 2/3 v761 zombie sizes, rigid chute width, split-contact selection, single held serial, actual chute award, no phantom prize and v7 save migration');
