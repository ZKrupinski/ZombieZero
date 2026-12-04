'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const key='zz-growth-v1';
function open(garage){
 const saved=new Map(garage?[[key,JSON.stringify({version:1,garage})]]:[]);
 function load(){
  const ctx={window:{},document:{getElementById:()=>null},localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}};
  vm.createContext(ctx);
  for(const f of ['crane','garage','progression'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),ctx);
  ctx.window.ZZGarage.enableCrane();return ctx.window.ZZProgression;
 }
 return {load,saved};
}
const fresh=open(),f=fresh.load();assert.equal(f.garage().tickets,10);assert.equal(f.garage().craneCredits,0);assert(f.garageAction('crane-insert',null,0));assert.equal(fresh.load().garage().tickets,9);fresh.saved.delete(key);assert.equal(fresh.load().garage().tickets,10);
const legacy=open({tickets:3,best:{campaign:8}}),p=legacy.load();assert.equal(p.garage().tickets,13);assert.equal(p.garage().tickets,13);assert.equal(p.garage().best.campaign,8);assert(p.garageAction('crane-insert',null,0));assert.equal(JSON.parse(legacy.saved.get(key)).garage.craneStarterGrant,10);assert.equal(legacy.load().garage().tickets,12);assert.equal(legacy.load().garage().craneCredits,1);
const first=attempts=>({version:7,round:1,attempts});
for(const [tickets,craneCredits,craneReserved,crane,expected] of [[3,0,false,undefined,13],[3,1,true,first(3),13],[3,0,false,first(7),3],[3,2,true,first(14),3],[3,0,false,{version:7,round:2,attempts:0},3],[3,0,false,{version:7,round:1},3],[20,0,false,undefined,20]]){
 const wallet=open({tickets,craneCredits,craneReserved,crane}).load().garage();assert.equal(wallet.tickets,expected);assert.equal(wallet.craneCredits,craneCredits);assert.equal(wallet.craneReserved,craneReserved);assert.equal(wallet.crane?.attempts,crane?.attempts);
}
console.log('PASS fresh/reset starter coins, one-time legacy correction and preserved balances');
