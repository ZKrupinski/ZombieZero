'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function load(saved){
 const storage=new Map(saved?[['zz-growth-v1',JSON.stringify(saved)]]:[]);
 const env={window:{},document:{getElementById:()=>null},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}};
 vm.createContext(env);for(const f of ['crane','garage','progression'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),env);
 env.window.ZZGarage.configureRoster([{id:'ace'},{id:'ruby'}]);env.window.ZZGarage.enableCrane();
 return {P:env.window.ZZProgression,snapshot:()=>JSON.parse(storage.get('zz-growth-v1'))};
}
let {P,snapshot}=load();
for(const [from,to] of [['campaign','mini'],['mini','fortress'],['fortress','endless'],['endless','soccer']]){
 P.startRun(from);
 for(let i=1;i<=2;i++){assert(P.grant('wave',i,10,0));assert(!P.pendingModeUnlock(from,i));assert(!P.modeNew(to));}
 const before=P.garage().tickets;
 assert(P.grant('boss',3,25,0));assert(!P.pendingModeUnlock(from,3));assert(!P.modeNew(to));
 assert(P.grant('wave',3,10,0));assert.equal(P.garage().tickets,before+1);
 assert(P.modeUnlocked(to));assert(P.modeNew(to));assert.equal(P.pendingModeUnlock(from,3),to);
 assert(!P.grant('wave',3,10,0));assert.equal(P.garage().tickets,before+1);
 let copy=load(snapshot());assert.equal(copy.P.pendingModeUnlock(from,3),to);assert(copy.P.modeNew(to));
 assert(copy.P.acknowledgeModeUnlock(to));assert(!copy.P.pendingModeUnlock(from,3));assert(copy.P.modeNew(to),'OK cannot dismiss title NEW');
 copy=load(copy.snapshot());assert(copy.P.modeNew(to));assert(!copy.P.pendingModeUnlock(from,3));
 assert(copy.P.visitMode(to));copy=load(copy.snapshot());assert(!copy.P.modeNew(to));assert(copy.P.modeUnlocked(to));
 assert(!copy.P.pendingModeUnlock(from,3));assert(!copy.P.visitMode(to));
 P.acknowledgeModeUnlock(to);P.visitMode(to);assert(P.grant('wave',4,10,0));assert(!P.pendingModeUnlock(from,4));
}
let old=load({version:1,garage:{best:{campaign:3,mini:0}},legacyUnlockedModes:[]});
assert(old.P.modeNew('mini'));assert(!old.P.pendingModeUnlock('campaign',3));
old=load({version:1,garage:{best:{campaign:3,mini:1}},legacyUnlockedModes:[]});
assert(!old.P.modeNew('mini'));assert(old.P.modeUnlocked('mini'));
console.log('PASS all sequential unlocks atomically retain pending notices and NEW, ACK preserves NEW, visit hides, reload intact, boss/repeated clears do not duplicate, legacy migration safe');
