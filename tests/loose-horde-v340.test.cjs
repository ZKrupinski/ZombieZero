'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('dist/game.js','utf8');
const a=source.indexOf('// V337 '),b=source.indexOf('function march(dt){',a);
const code=source.slice(a,b);
function make(n,k,runMode){
 let calls=0;
 const math=Object.create(Math);
 math.random=()=>{calls++;return calls===2?(n===20?.93:n===10?.60:.1):
   calls===3?(k+.1)/6:.15};
 const ctx={Math:math,clock:50,runMode,mode:'playing',balls:[{held:false}],
  foes:[],ENEMY_TOP_Y:70,DEFENSE_Y:565,foeColumns:()=>18,foeStartX:()=>45,foePitch:()=>20.2,
  zombieMinX:()=>42,zombieMaxX:z=>408-z.w,enemySlowRate:()=>1,
  clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),isMiniHorde:()=>runMode==='mini'||runMode==='fortress',
  isFortress:()=>runMode==='fortress',fortress:null,clearShortStep:()=>{},
  canKnockback:(z,x,y)=>x>=42&&x+z.w<=408&&y>=70&&y+z.h<=549&&
   !(runMode==='fortress'&&y+z.h>218&&y<232&&x<290&&x+z.w>80)&&
   !ctx.foes.some(o=>o!==z&&x<o.x+o.w+1&&x+z.w+1>o.x&&y<o.y+o.h+1&&y+z.h+1>o.y)};
 // Deliberately irregular survivors, with gaps, displaced columns and rows.
 for(let i=0;i<n;i++)ctx.foes.push({x:50+(i%7)*47+(i%3)*3,
  y:130+Math.floor(i/7)*65+(i%3)*8,w:16.5,h:22,hp:2,row:Math.floor(i/7),
  col:i%7,arrivalTime:-1});
 // For large groups leave the mock wall outside the pack at startup.
 if(n>7&&runMode==='fortress')for(const z of ctx.foes)z.y+=115;
 vm.createContext(ctx);vm.runInContext(code,ctx);return ctx;
}
const state=ctx=>vm.runInContext('wormParade',ctx);
for(const mode of ['mini','fortress'])for(let k=0;k<6;k++){
 const ctx=make(7,k,mode);
 assert(ctx.startLooseHordeParade("short"));
 const p=state(ctx);assert(p&&p.kind==='loose');
 assert.equal(p.members.length,7);
 assert.equal(p.motif,['snake','orbit','figure8','zigzag','fan','ripple'][k]);
 ctx.updateWormParade(1/60);
 assert(p.members.slice(1).every(m=>m.z.x===m.baseX&&m.z.y===m.baseY));
 let extent=0;
 for(let i=0;i<600&&state(ctx);i++){
  ctx.clock+=1/60;ctx.updateWormParade(1/60);
  if(i===70)p.members[2].z.hitHold=.3;
  if(i===71)assert(!p.members[2].z.wormParade);
  for(const m of p.members){
   const z=m.z;
   assert(z.y+z.h<=475+1e-6&&z.x>=42&&z.x+z.w<=408+1e-6);
   if(mode==='fortress')assert(!(z.y+z.h>218&&z.y<232&&z.x<290&&z.x+z.w>80));
   extent=Math.max(extent,Math.hypot(z.x-m.baseX,z.y-m.baseY));
  }
  for(const z of ctx.foes)for(const o of ctx.foes)if(z!==o)
   assert(!(z.x<o.x+o.w-1e-6&&z.x+z.w>o.x+1e-6&&z.y<o.y+o.h-1e-6&&z.y+z.h>o.y+1e-6));
 }
 assert(extent>20);assert.equal(state(ctx),null);
 assert(ctx.foes.every(z=>!z.wormParade));
}
for(const n of [3,10,20]){
 // V615: use DEFENSE to exercise the legacy selection sizing; SWARM
 // excludes blocked rows from its new, full-speed takeoff group.
 const ctx=make(n,0,'fortress');assert(ctx.startLooseHordeParade());
 assert.equal(state(ctx).members.length,n);
}
for(const mode of ['campaign','endless']){
 const ctx=make(7,0,mode);assert.equal(ctx.startLooseHordeParade(),false);
}
{
 const ctx=make(7,0,'mini');for(const z of ctx.foes)z.y=480;
 assert.equal(ctx.startLooseHordeParade(),false);
}
assert(fs.readFileSync('dist/index.html','utf8').includes('v340-staggered-loose-horde'));
assert(fs.readFileSync('dist/sw.js','utf8').includes('v340-staggered-loose-horde'));
console.log('PASS v340: irregular groups, stagger, six motifs, collision safety and hit release.');
// A packed real-size first wave launches only from its open front. Verify
// actual positions, not the requested trajectory of a blocked follower.
{
 const ctx=make(0,1,'mini');
 for(let row=0;row<4;row++)for(let col=0;col<18;col++)
  ctx.foes.push({x:45+col*20.2,y:70+row*26.5,row,col,w:16.5,h:22,hp:2,arrivalTime:0});
 assert(ctx.startLooseHordeParade());const p=state(ctx);
 assert.equal(p.members.length,7);
 assert(p.members.every(m=>m.dive&&m.z.row===3));
 assert(p.duration<2.8);
 const metrics=p.members.map(m=>({x:0,y:0,speed:0,px:m.z.x,py:m.z.y}));
 for(let f=0;f<220&&state(ctx);f++){
  ctx.clock+=1/60;ctx.updateWormParade(1/60);
  p.members.forEach((m,i)=>{
   const z=m.z,r=metrics[i];
   r.x=Math.max(r.x,Math.abs(z.x-m.baseX));
   r.y=Math.max(r.y,z.y-m.baseY);
   r.speed=Math.max(r.speed,60*Math.hypot(z.x-r.px,z.y-r.py));r.px=z.x;r.py=z.y;
   assert(z.y+z.h<=475+1e-6&&z.x>=42&&z.x+z.w<=408+1e-6);
   assert(!ctx.foes.some(o=>o!==z&&z.x<o.x+o.w&&z.x+z.w>o.x&&z.y<o.y+o.h&&z.y+z.h>o.y));
  });
 }
 assert(metrics.filter(r=>r.x>=70&&r.y>=120&&r.speed>=250).length>=3,JSON.stringify(metrics));
 assert.equal(state(ctx),null);
 assert(ctx.foes.every(z=>!z.wormParade));
}
for(const key of ['index.html','sw.js'])
 assert(fs.readFileSync('dist/'+key,'utf8').includes('v615-swarm-dive'));
console.log('PASS v615: SWARM snakes out of a dense row into fast, wide dives within real collider bounds.');
// Real scheduler, reusing a fully packed board so every category has room.
{
 const ctx=make(0,0,'mini');let seed=539;
 ctx.Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const refill=()=>{
  ctx.foes.length=0;
  for(let row=0;row<4;row++)for(let col=0;col<18;col++)ctx.foes.push({
   x:44+col*20.2,y:70+row*26.5,row,col,w:16.5,h:22,hp:2,arrivalTime:0});
 };
 const seen={short:new Set,dive:new Set,mass:new Set},sizes=new Set,previous={};
 for(let e=0;e<36;e++){
  refill();ctx.clock+=6;
  ctx.updateWormParade(1/60);
  const p=state(ctx);assert(p,'scheduler starts a pattern');
  assert.notEqual(p.motif,previous[p.style],'do not repeat a style’s last shape');
  previous[p.style]=p.motif;seen[p.style].add(p.motif);
  let moved=0,massX=0;
  if(p.style==='mass')sizes.add(p.members.length);
  for(let f=0;f<620&&state(ctx);f++){
   ctx.clock+=1/60;ctx.updateWormParade(1/60);
   const active=p.members.filter(m=>m.z.wormParade===p);
   moved=Math.max(moved,active.filter(m=>m.z.y-m.baseY>48).length);
   massX=Math.max(massX,...active.map(m=>Math.abs(m.z.x-m.baseX)));
   for(const m of active){
    const z=m.z;assert(z.y+z.h<=475+1e-6&&z.x>=42&&z.x+z.w<=408+1e-6);
    assert(!ctx.foes.some(o=>o!==z&&z.x<o.x+o.w-1e-6&&z.x+z.w>o.x+1e-6&&z.y<o.y+o.h-1e-6&&z.y+z.h>o.y+1e-6));
   }
  }
  if(p.style==='mass'){
   assert(p.members.length>=26);assert.equal(moved,p.members.length,'whole cluster moves together');
   assert(massX>=15,'cluster visibly banks, '+p.motif+' '+p.members.length+' reached '+massX);
  }
  assert.equal(state(ctx),null);
 }
 assert(seen.short.size===6&&seen.dive.size===6&&seen.mass.size===3);
 assert(sizes.has(26)&&sizes.has(36));
}
for(const key of ['index.html','sw.js'])
 assert(fs.readFileSync('dist/'+key,'utf8').includes('v616-swarm-variety'));
console.log('PASS v616: shuffled small/fast/mass events, distinct shapes, 26/36 moving colliders, field boundaries and safe release.');
