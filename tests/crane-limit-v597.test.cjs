'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx={window:{},Math};vm.createContext(ctx);for(const f of ['crane','garage'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),ctx);
const C=ctx.window.ZZCrane,G=ctx.window.ZZGarage,roster=['ace','ruby','liam','mechanic','luna','bunny','zero','riot','yuki','peach','scarlet'].map(id=>({id}));G.configureRoster(roster);G.enableCrane();
assert.equal(C.catchLimit('ace'),30);assert.equal(C.catchLimit('mechanic'),20);assert.equal(C.catchLimit('zero'),10);assert.equal(C.catchLimit('scarlet'),Infinity);
assert.equal(C.catchLimit('z_green_zombie'),30);assert.equal(C.catchLimit('z_trash-bag'),20);assert.equal(C.catchLimit('z_water_jug'),10);
for(const h of [...roster,...C.ZOMBIES]){
 const alpha=new Uint8Array(C.MASK*C.MASK);
 for(let y=0;y<C.MASK;y++)for(let x=0;x<C.MASK;x++){
  const r=C.dollSize(h.id)/C.ART,xx=(x-47.5)/r,yy=(y-47.5)/r;
  if((Math.abs(xx)<21&&yy>-36&&yy<7)||(Math.abs(xx)<34&&yy>3&&yy<32)||(xx<-23&&xx>-36&&yy>-22&&yy<5))alpha[y*C.MASK+x]=255;
 }
 C.registerMask(h.id,alpha);
}
const d=G.blank();assert.equal(C.catchCount(d,'ace'),0,'starter grant is not a catch');d.best.campaign=50;d.craneOwned=roster.map(h=>h.id);d.craneCaughtCounts={ace:30,ruby:29,mechanic:20,luna:19,zero:10,riot:9,scarlet:500,'z_trash-bag':20};
const policy=C.stockPolicy(d,roster),returnPool=['ace','mechanic','zero','z_trash-bag'];
for(const id of returnPool)assert(policy.returning.includes(id));
for(const id of ['ace','mechanic','zero'])assert(!policy.heroes.includes(id));assert(policy.heroes.includes('scarlet'));
const qty=(ids,id)=>ids.filter(v=>v===id).length;
const collect=(p,rng)=>C.stockIds(p.heroes,p.zombies,34,rng,p.featured,p.remaining,p.returning);
let seed=51446,appeared=0;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(let i=0;i<300;i++){
 const ids=collect(policy,rng);
 for(const id of ['ruby','luna','riot'])assert(qty(ids,id)<=1);
 const included=ids.filter(id=>returnPool.includes(id));assert(included.length<=1);if(included.length)appeared++;
 assert(C.stockAllowed({bodies:ids.map(id=>({id}))},policy));
}
assert(appeared>=18&&appeared<=65,'regular full piles include occasional, never guaranteed returning stock');
assert(!C.stockAllowed({bodies:[{id:'ruby'},{id:'ruby'}]},policy));
assert(C.stockAllowed({bodies:[{id:'ace'}]},policy));
assert(!C.stockAllowed({bodies:[{id:'ace'},{id:'mechanic'}]},policy));
assert.equal(C.stockIds(['ruby'],[],34,()=>0,null,{ruby:1}).length,1);
assert.equal(C.stockIds([],[],34,()=>.98,null,null,policy.returning).length,1,'return remains playable without any ordinary stock');
assert.equal(C.resetCommand(d,roster).remaining.ruby,1);
assert(C.resetCommand(d,roster).returning.includes('ace'));
const gated={...d,best:{campaign:49}};
assert(!C.stockPolicy(gated,roster).returning.some(id=>['mechanic','zero','z_trash-bag'].includes(id)));
const featured=G.blank();featured.best.campaign=50;featured.craneOwned=['ace','ruby','liam'];featured.craneCaughtCounts={ace:30};
const fp=C.stockPolicy(featured,roster),f=collect(fp,()=>0);
assert.equal(qty(f,fp.featured),1,'returning stock does not replace a featured new hero');
assert.equal(qty(f,'ace'),1);
const returningSave=G.blank();returningSave.craneCaughtCounts={ace:30};
returningSave.crane={version:C.BOARD_VERSION,round:2,bodies:[{id:'ace',serial:'return',x:240,y:502,a:0,vx:0,vy:0,w:0}],kicks:3,attempts:0};returningSave.craneCredits=1;
assert(C.stockAllowed(returningSave.crane,C.stockPolicy(returningSave,roster)),'a previously returning doll is valid stock before adding the preview');
assert.equal(G.modify(returningSave,'crane-grab',{x:240,depth:520},0,0),0);
assert.equal(C.catchCount(returningSave,'ace'),31);
assert.equal(returningSave.crane.last.rewards[0].id,'ace');assert.equal(returningSave.xp[0],1);
const exhausted=G.blank();
exhausted.craneCaughtCounts=Object.fromEntries([...roster,...C.ZOMBIES].filter(h=>C.stockTier(h.id)===0).map(h=>[h.id,C.catchLimit(h.id)]));
const ep=C.stockPolicy(exhausted,roster);assert.equal(ep.heroes.length+ep.zombies.length,0);assert(ep.returning.length>0);
assert.equal(C.modify(exhausted,'crane-init',null,roster,()=>.98),0);
assert.equal(exhausted.crane.bodies.filter(v=>!v.preview).length,1);
exhausted.craneNuts=C.RESET_COST;
const reset=C.resetCommand(exhausted,roster,43);
assert.equal(C.modify(exhausted,'crane-reset',reset,roster),0,'paid reset works even when only returns remain');
assert.equal(exhausted.crane.bodies.filter(v=>!v.preview).length+exhausted.crane.last.rewards.length,1);
console.log('PASS 30/20/10 only reduce stock: occasional single return, normal rewards, rarity gates and refresh preserved');
