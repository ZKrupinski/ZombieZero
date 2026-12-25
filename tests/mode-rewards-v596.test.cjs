'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const store=new Map(),ctx={window:{},document:{getElementById:()=>null},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
vm.createContext(ctx);
for(const f of ['crane','garage','progression'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),ctx);
const G=ctx.window.ZZGarage,P=ctx.window.ZZProgression;
G.configureRoster([{id:'ace'},{id:'ruby'},{id:'liam'}]);G.enableCrane();
const data=P.garage();assert.equal(data.tickets,10);assert.equal(data.craneCredits,0);assert.equal(JSON.stringify(data.craneOwned),'["ace"]');
for(const mode of ['mini','fortress','endless','soccer'])assert(!P.modeUnlocked(mode));
P.startRun('campaign');
for(let i=1;i<=30;i++){
 assert(P.grant('wave',i,10,0));assert(!P.grant('wave',i,10,0));
 assert.equal(P.modeUnlocked('mini'),i>=3);assert(!P.modeUnlocked('fortress'));assert(!P.modeUnlocked('endless'));assert(!P.modeUnlocked('soccer'));
}
assert.equal(data.tickets,40);
for(const mode of ['campaign','mini','fortress','endless']){
 P.startRun(mode);const before=data.tickets;
 assert(P.grant('wave',1,10,0));assert(!P.grant('wave',1,10,0));assert(P.grant('boss',1,25,0));assert.equal(data.tickets,before+1);
}
assert.equal(data.tickets,44);
assert.equal(JSON.parse(store.get('zz-growth-v1')).garage.tickets,44);
assert.equal(data.best.campaign,30);
assert.deepEqual(JSON.parse(store.get('zz-growth-v1')).legacyUnlockedModes,[]);
P.startRun('mini');assert(P.grant('wave',2,10,0));assert(!P.modeUnlocked('fortress'));assert(P.grant('wave',3,10,0));assert(P.modeUnlocked('fortress'));assert(!P.modeUnlocked('endless'));
P.startRun('fortress');assert(P.grant('wave',2,10,0));assert(!P.modeUnlocked('endless'));assert(P.grant('wave',3,10,0));assert(P.modeUnlocked('endless'));
assert(!P.modeUnlocked('soccer'));P.startRun('endless');assert(P.grant('wave',2,10,0));assert(!P.modeUnlocked('soccer'));assert(P.grant('wave',3,10,0));
for(const mode of ['mini','fortress','endless','soccer']){assert(P.modeUnlocked(mode));}
function reload(saved){
 const x={window:{},document:{getElementById:()=>null},localStorage:{getItem:()=>JSON.stringify(saved),setItem(){}}};
 vm.createContext(x);x.window.ZZGarage=G;
 vm.runInContext(fs.readFileSync('dist/progression.js','utf8'),x);
 return x.window.ZZProgression;
}
const persisted=JSON.parse(store.get('zz-growth-v1'));
assert(reload(persisted).modeUnlocked('endless'));assert(reload(persisted).modeUnlocked('soccer'));
for(const campaign of [0,2,3,4,5,10,20,30]){
 const old=reload({version:1,garage:{best:{campaign}}});
 assert.equal(old.modeUnlocked('mini'),campaign>=3);
 assert.equal(old.modeUnlocked('fortress'),campaign>=20);
 assert.equal(old.modeUnlocked('endless'),campaign>=30);
}
const revised=reload({version:1,legacyUnlockedModes:[],garage:{best:{campaign:30}}});
assert(revised.modeUnlocked('mini'));assert(!revised.modeUnlocked('fortress'));assert(!revised.modeUnlocked('endless'));

const game=fs.readFileSync('dist/game.js','utf8'),start=game.indexOf('function canStartMode('),end=game.indexOf('const STAND_BANNER_SECONDS',start);
const els={};const node=id=>els[id]??={setAttribute(k,v){this[k]=v}};
const launched=[];let unlocked=false;const harness={window:{ZZProgression:{modeUnlocked:()=>unlocked}},mode:'menu',$:node,start(id){assert(unlocked);launched.push(id)},backToSelection(){}};
vm.createContext(harness);vm.runInContext(game.slice(start,end)+';endlessUI()',harness);
for(const id of ['mini-horde','fortress-horde','endless','soccer-entry']){assert(els[id].disabled);assert.equal(els[id].onclick,null);}
unlocked=true;vm.runInContext('endlessUI()',harness);for(const id of ['mini-horde','fortress-horde','endless']){assert(!els[id].disabled);els[id].onclick();}assert.deepEqual(launched,['mini','fortress','endless']);assert(!els['soccer-entry'].disabled);assert.equal(typeof els['soccer-entry'].onclick,'function');
harness.mode='over';vm.runInContext('endlessUI()',harness);assert(!els.endless.disabled);assert.equal(els.endless.textContent,'MAIN MENU');
assert(game.includes('waitingForStart||!canStartMode(selectedMode)'));
console.log('PASS 10 starter coins, sequential three-stage unlocks through Soccer and legacy compatibility, every mode per-stage coin, duplicate prevention');

// Losing the crane script must never reveal every character or revive the old radio.
{
 const x={window:{}};vm.createContext(x);vm.runInContext(fs.readFileSync('dist/garage.js','utf8'),x);
 const g=x.window.ZZGarage;
 g.configureRoster(['ace','ruby','liam','mechanic','luna','scarlet'].map(id=>({id})));g.enableCrane();
 assert(!g.craneEnabled());assert(g.requiresCraneOwnership());
 const fresh=g.blank();
 assert.deepEqual(Array.from({length:6},(_,i)=>g.isOwned(i,fresh)),[true,false,false,false,false,false]);
 assert.equal(fresh.tickets,10);
 assert.equal(g.modify(fresh,'radio',null,0,100),undefined);
 g.reward(fresh,'campaign',1,0);g.reward(fresh,'campaign',1,0);assert.equal(fresh.tickets,12);
 const existing={craneOwned:['ace','luna'],mechanic:true};
 assert.deepEqual(Array.from({length:6},(_,i)=>g.isOwned(i,existing)),[true,false,false,true,true,false]);
 assert.deepEqual(existing,{craneOwned:['ace','luna'],mechanic:true});
}
