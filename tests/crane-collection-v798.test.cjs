'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx={window:{},Math,performance:{now:()=>Date.now()}};vm.createContext(ctx);
for(const f of ['hero-expansion-v759','crane','garage'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),ctx);
ctx.window.ZZHeroExpansion=ctx.ZZHeroExpansion;
const C=ctx.window.ZZCrane,G=ctx.window.ZZGarage,E=ctx.ZZHeroExpansion;
const roster=[...['ace','ruby','liam','mechanic','scarlet','luna','bunny','zero','riot','yuki','peach'],...E.ids].map(id=>({id}));G.configureRoster(roster);G.enableCrane();
const alpha=new Uint8Array(C.MASK*C.MASK);for(let y=27;y<69;y++)for(let x=29;x<67;x++)alpha[y*C.MASK+x]=255;
for(const h of [...roster,...C.CATALOG_ZOMBIES])C.registerMask(h.id,alpha);
for(let i=0;i<36;i++)C.registerMask(C.mascotLookKey(i),alpha);
assert(C.catalogReady());assert.equal(C.CATALOG_ZOMBIES.length,80);assert.equal(new Set(C.CATALOG_ZOMBIES.map(z=>z.id)).size,80);
const d=G.blank();C.migrate(d,roster);
let groups=C.collectionGroups(d,roster);
assert.deepEqual(Array.from(groups,g=>g.total),[11,8,8,8,36,28,16]);assert.equal(groups[0].count,1);
const fresh=C.stockPolicy(d,roster);assert.equal(fresh.zombies.length,80);assert.equal(fresh.grade,0);
const rngFor=i=>{let s=i+1;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)};
const reach=new Set();for(let round=1;round<=40;round++){
 const a=C.cabinetStockIds(fresh,39,rngFor(round),round),z=a.filter(C.isZombie),h=a.filter(id=>!C.isZombie(id));
 assert.equal(a.length,39);assert(h.length<=6);assert(h.filter(id=>!C.owned(d,id)).length<=2);assert(z.length>=33);z.forEach(id=>reach.add(id));
}
assert.equal(reach.size,80);
const saved={best:{campaign:0},craneOwned:['ace'],craneCaughtCounts:{z_green_zombie:4,'z_trash-bag':3},crane:{version:9,round:2,attempts:0,kicks:3,stirs:0,bodies:[],last:{rewards:[{id:'z_green_zombie',zombie:true,look:'z_green_zombie@12'}]}},tickets:10};
C.migrate(saved,roster);assert.equal(C.collectionCount(saved,'z_green_zombie'),4);assert.equal(C.collectionCount(saved,'z_mascot_12'),1);assert.equal(C.collectionCount(saved,'z_mascot_13'),0);
const actual=G.blank();actual.tickets=10;actual.crane={version:9,round:2,kicks:3,attempts:0,stirs:0,last:null,bodies:[{id:'z_E01',serial:'2-collection',x:44,y:575,a:0,vx:0,vy:180,w:0}]};
C.migrate(actual,roster);assert.equal(C.modify(actual,'crane-settle',{kind:'settle',x:240},roster),0);
assert.equal(C.collectionCount(actual,'z_E01'),1);assert.equal(C.collectionCount(actual,'z_E02'),0);assert.equal(actual.craneNuts,3);assert.equal(actual.tickets,10);
assert.equal(C.modify(actual,'crane-collection-claim','elite',roster),undefined);
const objects=['z_red_barrel','z_black_barrel','z_red_brain_cube','z_cardboard_box','z_wooden_crate','z_black_brain_cube','z_yellow_brain_cube'];
for(const id of objects){assert.equal(C.CATALOG_ZOMBIES.find(z=>z.id===id).group,'elite');assert.equal(C.stockTier(id),1);assert.equal(C.zombieNuts(id),3);assert.equal(C.catchLimit(id),30);}
const elite=C.collectionGroups(actual,roster).find(g=>g.id==='elite');assert.equal(elite.total,28);for(const id of elite.ids)actual.craneCatalogCounts[id]=1;
const full=JSON.parse(JSON.stringify(actual));
for(const [oldElite,oldObject,reward] of [[false,false,15],[true,false,5],[false,true,10],[true,true,0]]){
 const copy=JSON.parse(JSON.stringify(full));copy.craneCatalogClaims={elite:oldElite,object:oldObject};C.migrate(copy,roster);
 const e=C.collectionGroups(copy,roster).find(g=>g.id==='elite');assert.equal(e.ready,reward>0);
 const before=[copy.tickets,copy.craneNuts];assert.equal(C.modify(copy,'crane-collection-claim','elite',roster),reward?0:undefined);
 assert.equal(copy.tickets,before[0]+reward);assert.equal(copy.craneNuts,before[1]+reward);
 assert.equal(C.modify(copy,'crane-collection-claim','elite',roster),undefined);assert.equal(C.modify(copy,'crane-collection-claim','object',roster),undefined);
 const reload=JSON.parse(JSON.stringify(copy));C.migrate(reload,roster);assert.equal(C.collectionCount(reload,'z_E01'),1);assert(C.collectionGroups(reload,roster).find(g=>g.id==='elite').claimed);assert.equal(C.modify(reload,'crane-collection-claim','elite',roster),undefined);
}
console.log('PASS 35 heroes, 80 distinct zombies in actual stock policy, all reached, real chute award, historic migration, one-time reward reload');
