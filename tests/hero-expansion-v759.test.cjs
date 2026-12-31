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
console.log('PASS expansion: 24 stat/ball/pose identities, 1225 keeper pairs, fresh/legacy rarity progression and unique IDs');
