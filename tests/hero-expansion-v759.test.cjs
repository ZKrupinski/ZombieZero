'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const E=require('../dist/hero-expansion-v759'),P=require('../dist/hero-play-profiles'),S=require('../dist/zombie-soccer-sim');
const base=['ace','ruby','liam','mechanic','scarlet','luna','bunny','zero','riot','yuki','peach'];
assert.equal(E.ids.length,24);
assert.equal(new Set([...base,...E.ids]).size,35);
assert.equal(new Set(E.rows.map(r=>JSON.stringify(r.profile))).size,24);
assert.equal(new Set(E.rows.map(r=>r.names.ja)).size,24);
assert.equal(new Set(E.rows.map(r=>r.descs.en)).size,24);
const paths=new Set();
for(const [i,h] of E.rows.entries()){
 const profile=P.get(h.id);
 assert.equal(profile.speed,h.speed);assert.equal(profile.reach,h.paddle);assert.equal(profile.power,h.damage);
 assert.equal(h.geometry.face*108*P.faceScaleIndex(i+11)/192,23.625);
 assert.equal(P.chassisFor(h.id).length,2);assert(P.chassisFor(h.id).every(([l,t,r,b])=>l<r&&t<b));
 assert(h.tier>=0&&h.tier<=3);assert(P.serveSpeed(h.id,400)>0);
 const art=E.path(h.id);for(const k of ['portrait','poses','ball']){
  const p='dist/'+art+'-'+k+'.webp';assert(fs.existsSync(p),p);assert(!paths.has(p));paths.add(p);
 }
}
assert.equal(paths.size,72);
let pairs=0;
for(const a of [...base,...E.ids])for(const b of [...base,...E.ids]){
 const state=S.make(100,90,[{id:a},{id:b}]);
 assert.equal(state.keep[0].profile.id,a);assert.equal(state.keep[1].profile.id,b);
 for(const k of state.keep){assert(Number.isFinite(k.faceScale)&&k.faceScale>0);assert(k.guardLeft>0&&k.guardRight>0)}
 pairs++;
}
const box={window:{ZZHeroExpansion:E}};vm.createContext(box);vm.runInContext(fs.readFileSync('dist/crane.js','utf8'),box);const C=box.window.ZZCrane;
const roster=[...base.map(id=>({id})),...E.roster()];
const fixture={best:{campaign:0},craneOwned:['ace']};
C.migrate(fixture,roster);
assert.deepEqual(Array.from(fixture.craneOwned),['ace']);
assert(C.stockPolicy(fixture,roster).heroes.includes('scout'));
assert(!C.stockPolicy(fixture,roster).heroes.includes('glint'));
fixture.craneOwned=['ace','ruby','liam'];fixture.best.campaign=10;
const policy=C.stockPolicy(fixture,roster);assert(policy.heroes.includes('glint'));assert(policy.heroes.includes('siren'));
assert.equal(C.tier('scout'),0);assert.equal(C.tier('volt'),3);assert.equal(C.tier('shade'),2);
// Preserve a legitimate in-flight prize on upgrading the roster; the new
// guaranteed featured doll becomes available at the next natural refill.
const mask=new Uint8Array(C.MASK*C.MASK);for(let y=28;y<68;y++)for(let x=28;x<68;x++)mask[y*C.MASK+x]=255;
for(const h of [...roster,...C.ZOMBIES])C.registerMask(h.id,mask);
const oldSave={best:{campaign:40},craneOwned:base.slice(),tickets:10,craneStarterGrant:10,craneCredits:0,craneReserved:false,craneNuts:12,craneCaughtCounts:{'z_trash-bag':19},crane:{version:C.BOARD_VERSION,round:2,kicks:3,attempts:0,bodies:[{id:'z_trash-bag',serial:'old-prize',x:45,y:575,a:0,vx:0,vy:0,w:0},{id:'z_green_zombie',serial:'old-mascot',x:403,y:508,a:0,vx:0,vy:0,w:0}],last:null}};
C.migrate(oldSave,roster);assert(C.valid(oldSave.crane,roster));assert(C.stockPolicy(oldSave,roster).featured);
assert.equal(C.needsStockRefresh(oldSave.crane,oldSave,roster),false);
assert.equal(C.modify(oldSave,'crane-init',null,roster),undefined);
assert.equal(oldSave.crane.bodies[0].serial,'old-prize');
assert.equal(C.modify(oldSave,'crane-settle',{x:240},roster),0);
assert.equal(C.catchCount(oldSave,'z_trash-bag'),20);assert.equal(oldSave.craneNuts,15);
console.log('PASS expansion: 24 stat/ball/pose identities, 1225 keeper pairs, fresh/legacy rarity progression and unique IDs');
