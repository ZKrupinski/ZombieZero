'use strict';
const assert=require('node:assert/strict');
const S=require('../dist/zombie-soccer-sim.js');
const visuals=[
 ['BLK','BBR','BBC'],['WHT','PET'],['GRN'],['RBR','RBC'],['BOX','CRT','YBC']
];
const families=new Map(visuals.flatMap((codes,group)=>codes.map(code=>[code,group])));
assert.equal(families.size,S.CLUBS.length);
const expected=new Set();
for(const a of S.CLUBS)for(const b of S.CLUBS)if(families.get(a.code)!==families.get(b.code))expected.add(a.code+':'+b.code);
const seen=new Set(),homes=new Set(),aways=new Set();let samples=0;
for(const ph of [-1,...S.CLUBS.keys()])for(const pa of [-1,...S.CLUBS.keys()]){
 if(ph===pa&&ph!==-1)continue;
 const prev=[ph,pa];
 for(let seed=0;seed<251;seed++){
  const [home,away]=S.pickClubs(seed*0x1c1f3^0x751e,prev);
  const pair=S.CLUBS[home].code+':'+S.CLUBS[away].code;
  assert(expected.has(pair), 'visually similar opponents: '+pair);
  assert.notEqual(home,ph);assert.notEqual(away,pa);
  seen.add(pair);homes.add(home);aways.add(away);samples++;
 }
}
assert.deepEqual(seen,expected);
assert.equal(homes.size,11);assert.equal(aways.size,11);
console.log(samples+' seeded draws, '+seen.size+' contrast-safe pairs, all 11 families on each side.');
