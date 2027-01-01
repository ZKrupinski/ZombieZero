'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx={window:{},Math,performance:{now:()=>Date.now()}};vm.createContext(ctx);
for(const f of ['hero-expansion-v759','crane','garage'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),ctx);
ctx.window.ZZHeroExpansion=ctx.ZZHeroExpansion;
const C=ctx.window.ZZCrane,G=ctx.window.ZZGarage,E=ctx.ZZHeroExpansion;
const original=['ace','ruby','liam','mechanic','scarlet','luna','bunny','zero','riot','yuki','peach'];
assert.equal(E.ids.length,24);
// Use the production expansion roster and canonical IDs.
const extras=E.ids;
const roster=[...original,...extras].map(id=>({id}));
G.configureRoster(roster);G.enableCrane();
for(const h of [...roster,...C.ZOMBIES]){
 const alpha=new Uint8Array(C.MASK*C.MASK),scale=C.dollSize(h.id)/C.ART;
 for(let y=0;y<C.MASK;y++)for(let x=0;x<C.MASK;x++){
  const xx=(x-47.5)/scale,yy=(y-47.5)/scale;if(Math.abs(xx)<22&&Math.abs(yy)<29)alpha[y*C.MASK+x]=255;
 }C.registerMask(h.id,alpha);
}
const seeded=i=>{let x=i+1;return()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);};
for(const grade of [0,1,2,3]){
 const d=G.blank();d.best.campaign=grade?50:0;
 d.craneOwned=grade===0?['ace']:grade===1?['ace','ruby','liam']:grade===2?['ace','ruby','liam','mechanic','luna','bunny']:['ace','ruby','liam','mechanic','luna','bunny','zero','riot','yuki','peach'];
 const p=C.stockPolicy(d,roster),reached=new Set();
 assert.equal(p.grade,grade);
 for(let i=1;i<=80;i++){
  const ids=C.cabinetStockIds(p,C.BOARD_SIZE-1,seeded(i),i),heroes=ids.filter(id=>!C.isZombie(id)),z=ids.filter(C.isZombie),newIds=heroes.filter(id=>!C.owned(d,id));
  assert.equal(ids.length,C.BOARD_SIZE-1);
  assert(heroes.length<=C.CABINET_HERO_LIMIT);assert(newIds.length<=2&&new Set(newIds).size===newIds.length);
  assert(z.length>=33);assert(new Set(z.filter(id=>C.stockTier(id)===0)).size===8);
  assert(z.filter(id=>id==='z_green_zombie').length>=2);
  assert(ids.every(id=>p.heroes.includes(id)||p.zombies.includes(id)));
  if(p.featured)assert(newIds.includes(p.featured));
  newIds.forEach(id=>reached.add(id));
 }
 assert(reached.size>=Math.min(2,p.newHeroes.length));
 console.log('PASS grade',grade,'eligible regular new',p.newHeroes.length,'seen across rotations',reached.size);
}
const d=G.blank(),p=C.stockPolicy(d,roster),rand=seeded(52);
const initial=C.makeBoard(roster,rand,1,null,p);
const newIn=b=>b.bodies.filter(v=>!v.preview&&!C.isZombie(v.id)&&!C.owned(d,v.id));
assert(newIn(initial).length<=2);
assert(initial.bodies.filter(v=>C.isZombie(v.id)).length>initial.bodies.filter(v=>!C.isZombie(v.id)).length*3);
d.crane=initial;const caught=newIn(initial)[0];
assert(caught);
d.craneOwned.push(caught.id);d.craneCaughtCounts[caught.id]=1;d.crane.bodies=d.crane.bodies.filter(v=>v.serial!==caught.serial);
const before=JSON.stringify(d.crane);
assert.equal(C.modify(d,'crane-init',null,roster,rand),undefined,'reopen cannot introduce the next regular hero');
assert.equal(JSON.stringify(d.crane),before);
d.craneNuts=5;const cmd=C.resetCommand(d,roster);
assert.equal(C.modify(d,'crane-reset',cmd,roster,rand),0);
assert(newIn(d.crane).length<=2);
assert.equal(d.crane.round,2);assert(newIn(d.crane).every(v=>v.id!==caught.id));
assert(d.craneNuts>=0);assert(d.craneOwned.includes(caught.id));
const migrated=G.blank();migrated.best.campaign=50;migrated.craneOwned=['ace','ruby','liam'];migrated.craneNuts=8;migrated.craneCredits=2;migrated.tickets=9;
const body=(id,serial,x,y)=>({id,serial,x,y,a:0,vx:0,vy:0,w:0});
const crowded=roster.slice(0,18).map((h,i)=>body(h.id,'old-'+i,140+(i%5)*60,200+Math.floor(i/5)*55));
crowded.push(body('z_green_zombie','pending-prize',45,580));
migrated.crane={version:8,round:7,kicks:2,attempts:12,bodies:crowded};
assert.equal(C.modify(migrated,'crane-init',null,roster,rand),0);assert.equal(migrated.crane.version,9);
assert(migrated.crane.sizeReflow);
assert(migrated.crane.bodies.some(v=>v.serial==='pending-prize'));assert.equal(migrated.crane.bodies.filter(v=>!C.isZombie(v.id)).length<=6,true);
assert(migrated.crane.bodies.filter(v=>C.isZombie(v.id)).length>=12);
assert.equal(migrated.crane.round,7);assert.equal(migrated.crane.attempts,12);assert.equal(migrated.craneCredits,2);assert.equal(migrated.tickets,9);
assert.equal(C.modify(migrated,'crane-settle',{x:240},roster,rand),0);assert.equal(C.catchCount(migrated,'z_green_zombie'),1);
assert.equal(migrated.craneCredits,2);assert.equal(migrated.tickets,9);
console.log('PASS v776 real stock allocation: 8 common types, 2 unowned per shelf, max six regular heroes, no free reroll, paid refresh, version 8 geometry/stock migration and exact prize/credits');

// Older V5/V6 reopens may not introduce two additional regular characters
// over and above the two already on the saved shelf.
for(const version of [5,6,7,8]){
 const legacy=G.blank();legacy.tickets=10;legacy.craneCredits=2;legacy.craneNuts=7;
 legacy.crane={version,round:7,kicks:3,attempts:4,bodies:[body('ace','a',180,480),body('ruby','r',245,480),body('liam','l',315,480),body('z_red_barrel','z',380,488),body('z_green_zombie','chute',45,580)]};
 assert.equal(C.modify(legacy,'crane-init',null,roster,seeded(version)),0);
 assert.equal(legacy.crane.version,9);assert.equal(legacy.crane.round,7);assert.equal(legacy.crane.attempts,4);
 assert.deepEqual(Array.from(legacy.crane.bodies.filter(v=>!v.preview&&!C.isZombie(v.id)&&!C.owned(legacy,v.id)),v=>v.id),['ruby','liam']);
 assert(legacy.crane.bodies.some(v=>v.serial==='chute'));
 assert.equal(C.modify(legacy,'crane-settle',{x:240},roster,seeded(version)),0);
 assert.equal(C.catchCount(legacy,'z_green_zombie'),1);assert.equal(legacy.tickets,10);assert.equal(legacy.craneCredits,2);
}
console.log('PASS V5/V6/V7/V8 legacy reopen keeps existing two collectibles, does not mint extra regular stock, and awards physical chute exactly once');
