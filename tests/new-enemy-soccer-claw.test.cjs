'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const base=process.env.ZZ_MODE_SOURCE||path.join(__dirname,'../dist');
const S=require(path.join(base,'zombie-soccer-sim.js'));
const ids=(prefix,n)=>Array.from({length:n},(_,i)=>prefix+String(i+1).padStart(2,'0'));
const E=ids('E',18),B=ids('B',12);
assert.equal(S.CLUBS.length,11);assert.equal(S.EXTRA_CLUBS.length,18);
const hero=[{id:'ace'},{id:'liam'}],seen=new Set(),bossSeen=new Set();
const eligE=stage=>E.slice(0,Math.max(0,stage-1));
const eligB=stage=>B.slice(0,Math.max(0,stage-3));
for(let stage=1;stage<=31;stage++)for(let seed=1;seed<=40;seed++){
 const elites=eligE(stage),bosses=eligB(stage),pair=S.pickClubs(seed,[],elites,stage>=2&&stage<=19),strikers=S.pickBosses(seed,bosses,stage>=4&&stage<=15,pair);
 assert.notEqual(pair[0],pair[1]);assert(S.kitsDistinct(pair[0],pair[1]));
 assert.notEqual(strikers[0],strikers[1]);
 for(const kind of pair){const id=S.clubFor(kind).newId;if(id){assert(elites.includes(id));seen.add(id);}}
 for(const form of strikers){const id=S.bossId(form);if(id){assert(bosses.includes(id));bossSeen.add(id);}}
 if(stage>=2&&stage<=19)assert(pair.some(k=>S.clubFor(k).newId===elites.at(-1)));
 if(stage>=4&&stage<=15)assert(strikers.some(k=>S.bossId(k)===bosses.at(-1)));
}
assert.equal(seen.size,18);assert.equal(bossSeen.size,12);
// Force every actual new art form in a fully deterministic nonlethal match.
for(let i=0;i<18;i++){
 const k=11+i,pair=[k,S.clubFor(k).kit===S.CLUBS[0].kit?1:0],bosses=[4+i%12,4+(i+1)%12];
 const a=S.make(i+88,90,hero,pair,9,bosses),b=S.make(i+88,90,hero,pair,9,bosses);
 const expected=new Set([E[i],B[i%12],B[(i+1)%12]]);
 assert.equal(a.z.length,10);assert(a.z.every(z=>z.boss==null||z.role===2));
 const active=a.z.filter(z=>S.modelId(z));
 assert(active.every(z=>expected.has(S.modelId(z))));
 for(const z of active){const kind=S.bodyKind(z),id=S.modelId(z);
  assert(S.newSpriteSize(id)>45&&S.newSpriteSize(id)<150);
  assert(S.zombieBallOverlap(kind,0,-12));assert(!S.zombieBallOverlap(kind,200,0));
 }
 for(let n=0;n<1800;n++){
  const commands=[{x:240+Math.sin(n/40)*120}];
  S.tick(a,commands);S.tick(b,commands);
  assert.equal(a.z.length,10,'new striker cannot delete an actor');
  assert(a.balls.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)));
 }
 assert.equal(JSON.stringify(a),JSON.stringify(b),'same inputs retain determinism');
}
if(process.env.ZZ_ORIGINAL_SIM){
 const old=require(process.env.ZZ_ORIGINAL_SIM);
 for(let seed=5;seed<17;seed++){
  const pair=old.pickClubs(seed),a=old.make(seed,90,hero,pair,4),b=S.make(seed,90,hero,pair,4);
  assert.deepEqual(S.pickClubs(seed),pair);assert.deepEqual(S.pickBosses(seed),old.pickBosses(seed));
  for(let n=0;n<1400;n++){const c=[{x:240+Math.sin(n/30)*90}];old.tick(a,c);S.tick(b,c);}
  assert.equal(JSON.stringify(a),JSON.stringify(b),'unchanged legacy match '+seed);
 }
}
// The existing prize/identity contract is exercised with a virtual DOM-free
// engine. These artificial masks are solely a solver fixture; browser QA uses
// the real approved source-frame alpha contours.
const box={window:{ZZNewEnemySprites:{eligibleElites:()=>E,eligibleBosses:()=>B}},console,Math,JSON,Uint8Array,Float32Array,Set,Map,WeakMap,Array,Object,Number,String,Error,Infinity};
vm.runInNewContext(fs.readFileSync(path.join(base,'crane.js'),'utf8'),box);
const C=box.window.ZZCrane;
const roster=['ace','ruby','liam','mechanic','luna','bunny','zero','riot','yuki','peach','scarlet'].map(id=>({id}));
const all=[...roster,...C.ZOMBIES],mask=new Uint8Array(C.MASK*C.MASK);
for(let y=39;y<57;y++)for(let x=39;x<57;x++)mask[y*C.MASK+x]=255;
for(const {id} of all)C.registerMask(id,mask);
const state={best:{campaign:9},craneOwned:['ace','ruby','liam','mechanic','luna','bunny'],craneCaughtCounts:{}};
assert.equal(C.stockPolicy(state,roster).grade,0);assert.equal(C.plannedDollLooks(state,roster).length,0);
state.best.campaign=20;state.craneOwned=['ace','ruby','liam'];
assert.equal(C.stockPolicy(state,roster).grade,1);
const plan1=C.plannedDollLooks(state,roster);assert.equal(plan1.length,9);assert(plan1.every(s=>s.model.startsWith('E')&&C.stockTier(s.id)===1));
state.craneOwned.push('mechanic','luna','bunny');
assert.equal(C.stockPolicy(state,roster).grade,2);
const plan=C.plannedDollLooks(state,roster);assert.equal(plan.length,17);
state.crane={round:2,bodies:[{id:'z_trash_can',serial:'persisted~B01'},{id:'z_volume-bag',serial:'persisted~E02'}]};
const savedFirst=C.plannedDollLooks(state,roster);assert.equal(savedFirst[0].key,'z_trash_can@B01');assert.equal(savedFirst[1].key,'z_volume-bag@E02');assert(savedFirst[0].saved&&savedFirst[1].saved);delete state.crane;
for(const {key} of plan)C.registerMask(key,mask);
const p=C.stockPolicy(state,roster),oldWeights=p.looks;
assert(oldWeights.some(x=>x.startsWith('E'))&&oldWeights.some(x=>x.startsWith('B')));
assert.equal(C.ZOMBIES.length,15,'new visual looks cannot add new prize IDs');
assert.equal(C.zombieNuts('z_trash-bag'),3);assert.equal(C.zombieNuts('z_trash_can'),5);
assert.equal(C.catchLimit('z_trash-bag'),20);assert.equal(C.catchLimit('z_trash_can'),10);assert.equal(C.RESET_COST,5);
let random=12345;const rng=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/2**32);
const policy={heroes:[],zombies:['z_trash-bag','z_trash_can'],remaining:{'z_trash-bag':22,'z_trash_can':12},looks:p.looks};
const board=C.makeBoard(roster,rng,2,null,policy);assert(C.valid(board,roster));
const variants=board.bodies.filter(x=>/~[EB][0-9]{2}$/.test(x.serial));
assert(variants.length>0&&variants.length<=3);
assert(variants.filter(x=>C.stockTier(x.id)===1).length<=2);assert(variants.filter(x=>C.stockTier(x.id)===2).length<=1);
for(const v of variants){
 const vis=C.visualKey(v.id,v.serial);assert.notEqual(vis,v.id);assert(C.shapes(vis).length);
 assert.equal(C.visualKey(v.id,JSON.parse(JSON.stringify(v)).serial),vis);
 assert(C.ZOMBIES.some(z=>z.id===v.id));assert(Number.isFinite(C.distance(v,v.x,v.y)));
 C.dropVariantMask(vis);assert.equal(C.visualKey(v.id,v.serial),v.id,'missing optional cosmetic gives original mask and art');
}
console.log('Soccer: exact legacy public roster, 18 new teams, 12 distinct strikers, 1240 seeded gated/contrast pairings, 18 deterministic 1800-tick nonlethal scenarios. Claw: stage and tier gating, bounded cosmetic looks, unchanged prize IDs/nuts/caps, stable saved alpha keys and legacy fallback.');
