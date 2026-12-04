'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const store=new Map(),ctx={window:{},document:{getElementById:()=>null},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
vm.createContext(ctx);
for(const f of ['crane','garage','progression'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),ctx);
const G=ctx.window.ZZGarage,P=ctx.window.ZZProgression;
G.configureRoster([{id:'ace'},{id:'ruby'},{id:'liam'}]);G.enableCrane();
const data=P.garage();assert.equal(data.tickets,10);assert.equal(data.craneCredits,0);assert.equal(JSON.stringify(data.craneOwned),'["ace"]');
for(const mode of ['mini','fortress','endless'])assert(!P.modeUnlocked(mode));
P.startRun('campaign');
for(let i=1;i<=30;i++){
 assert(P.grant('wave',i,10,0));assert(!P.grant('wave',i,10,0));
 assert.equal(P.modeUnlocked('mini'),i>=10);assert.equal(P.modeUnlocked('fortress'),i>=20);assert.equal(P.modeUnlocked('endless'),i>=30);
}
assert.equal(data.tickets,40);
for(const mode of ['campaign','mini','fortress','endless']){
 P.startRun(mode);const before=data.tickets;
 assert(P.grant('wave',1,10,0));assert(!P.grant('wave',1,10,0));assert(P.grant('boss',1,25,0));assert.equal(data.tickets,before+1);
}
assert.equal(data.tickets,44);
assert.equal(JSON.parse(store.get('zz-growth-v1')).garage.tickets,44);
assert.equal(data.best.campaign,30);
const game=fs.readFileSync('dist/game.js','utf8'),start=game.indexOf('function canStartMode('),end=game.indexOf('const STAND_BANNER_SECONDS',start);
const els={};const node=id=>els[id]??={setAttribute(k,v){this[k]=v}};
const launched=[];let unlocked=false;const harness={window:{ZZProgression:{modeUnlocked:()=>unlocked}},mode:'menu',$:node,start(id){assert(unlocked);launched.push(id)},backToSelection(){}};
vm.createContext(harness);vm.runInContext(game.slice(start,end)+';endlessUI()',harness);
for(const id of ['mini-horde','fortress-horde','endless']){assert(els[id].disabled);assert.equal(els[id].onclick,null);}
unlocked=true;vm.runInContext('endlessUI()',harness);for(const id of ['mini-horde','fortress-horde','endless']){assert(!els[id].disabled);els[id].onclick();}assert.deepEqual(launched,['mini','fortress','endless']);
harness.mode='over';vm.runInContext('endlessUI()',harness);assert(!els.endless.disabled);assert.equal(els.endless.textContent,'MAIN MENU');
assert(game.includes('waitingForStart||!canStartMode(selectedMode)'));
console.log('PASS 10 starter coins, campaign-only 10/20/30 unlocks, every mode per-stage coin, duplicate prevention');
