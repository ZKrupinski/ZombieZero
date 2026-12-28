'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const roster='ace ruby liam mechanic scarlet luna bunny zero riot yuki peach'.split(' ').map(id=>({id}));
let saved=null;
function boot(){
 const ctx=vm.createContext({window:{},document:{getElementById:()=>null},localStorage:{getItem:()=>saved,setItem:(_,value)=>saved=value}});
 for(const name of ['crane','garage','season','progression'])vm.runInContext(fs.readFileSync('dist/'+name+'.js','utf8'),ctx);
 ctx.window.ZZGarage.configureRoster(roster);ctx.window.ZZGarage.enableCrane();return ctx.window;
}
let {ZZProgression:P,ZZCrane:C,ZZGarage:G}=boot();
const d=P.garage();d.craneOwned.push('ruby','liam');
const policy=()=>C.stockPolicy(P.garage(),roster);
function run(mode,n){P.startRun(mode);for(let s=1;s<=n;s++){
 assert(P.grant('wave',s,10,0));assert(!P.grant('wave',s,10,0));
 if(s%3===0)assert(P.grant('boss',s,25,0));
}P.finishRun(n*100,0,'ace');}
for(let i=0;i<5;i++)run('campaign',5);
assert.equal(d.campaignClears,25);assert.equal(policy().grade,0);
run('mini',30);run('fortress',30);run('endless',30);
assert.equal(d.campaignClears,25);assert.equal(policy().grade,0);
run('campaign',4);assert.equal(d.campaignClears,29);assert.equal(policy().grade,0);
run('campaign',1);assert.equal(d.campaignClears,30);assert.equal(policy().featured,'mechanic');
({ZZProgression:P,ZZCrane:C,ZZGarage:G}=boot());
assert.equal(P.garage().campaignClears,30);
const test=P.garage();test.craneOwned.push('mechanic','luna','bunny');
assert.equal(policy().grade,1);assert.equal(policy().featured,null);assert.equal(policy().preview,'zero');
for(let i=0;i<6;i++)run('campaign',5);
assert.equal(test.campaignClears,60);assert.equal(policy().grade,2);assert.equal(policy().featured,'zero');
test.craneOwned.push('zero','riot','yuki','peach');
assert.equal(policy().grade,2);assert.equal(policy().featured,null);assert.equal(policy().preview,'scarlet');
for(let i=0;i<8;i++)run('campaign',5);
assert.equal(test.campaignClears,100);assert.equal(policy().featured,'scarlet');
assert.equal(C.rarityCap({best:{campaign:4},campaignClears:999}),0);
assert.equal(C.rarityCap({best:{campaign:10}}),3);
assert.equal(C.rarityCap({best:{campaign:5},campaignClears:'100'}),0);
const legacy=G.blank();legacy.best.campaign=5;legacy.craneOwned.push('ruby','liam');
G.reward(legacy,'campaign',1,0);assert.equal(legacy.campaignClears,6);
assert.equal(C.stockPolicy(legacy,roster).grade,0);
legacy.best.campaign=10;assert.equal(C.stockPolicy(legacy,roster).featured,'mechanic');
assert.equal(C.stockPolicy({best:{campaign:5},campaignClears:100,craneOwned:['ace']},roster).grade,0);
console.log('PASS career pacing: cumulative qualified clears, duplicate/noncampaign exclusion, tier boundaries, legacy stages and saved state');
