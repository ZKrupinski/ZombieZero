'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx={window:{},Math};vm.createContext(ctx);for(const f of ['crane','garage'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),ctx);
const C=ctx.window.ZZCrane,G=ctx.window.ZZGarage,roster=['ace','ruby','liam','mechanic','luna','bunny','zero','riot','yuki','peach','scarlet'].map(id=>({id}));G.configureRoster(roster);G.enableCrane();
assert.equal(C.catchLimit('ace'),30);assert.equal(C.catchLimit('mechanic'),20);assert.equal(C.catchLimit('zero'),10);assert.equal(C.catchLimit('scarlet'),Infinity);
assert.equal(C.catchLimit('z_green_zombie'),30);assert.equal(C.catchLimit('z_trash-bag'),20);assert.equal(C.catchLimit('z_water_jug'),10);
const d=G.blank();assert.equal(C.catchCount(d,'ace'),0,'starter grant is not a catch');d.best.campaign=50;d.craneOwned=roster.map(h=>h.id);d.craneCaughtCounts={ace:30,ruby:29,mechanic:20,luna:19,zero:10,riot:9,scarlet:500};
let policy=C.stockPolicy(d,roster);for(const id of ['ace','mechanic','zero'])assert(!policy.heroes.includes(id));assert(policy.heroes.includes('scarlet'));
for(let i=0;i<30;i++){const ids=C.stockIds(policy.heroes,policy.zombies,34,Math.random,policy.featured,policy.remaining);for(const id of ['ruby','luna','riot'])assert(ids.filter(v=>v===id).length<=1);for(const id of ['ace','mechanic','zero'])assert(!ids.includes(id));}
assert(!C.stockAllowed({bodies:[{id:'ruby'},{id:'ruby'}]},policy));assert(!C.stockAllowed({bodies:[{id:'ace'}]},policy));
assert.equal(C.stockIds(['ruby'],[],34,()=>0,null,{ruby:1}).length,1);
assert.equal(C.resetCommand(d,roster).remaining.ruby,1);
const alpha=new Uint8Array(C.MASK*C.MASK);for(let y=20;y<76;y++)for(let x=24;x<72;x++)alpha[y*C.MASK+x]=255;for(const h of roster)C.registerMask(h.id,alpha);
d.crane={version:C.BOARD_VERSION,round:1,bodies:[{id:'ruby',serial:'a',x:240,y:505,a:0,vx:0,vy:0,w:0}],kicks:3,attempts:0};d.craneCredits=1;
assert.equal(G.modify(d,'crane-grab',{x:240,depth:520},0,0),0);
if(d.crane.last.rewards.some(r=>r.id==='ruby')){assert.equal(C.catchCount(d,'ruby'),30);assert(!C.stockPolicy(d,roster).heroes.includes('ruby'));}
const src=fs.readFileSync('dist/crane.js','utf8');assert(src.includes('d.craneCaughtCounts[id]=Math.min')&&src.includes('command.remaining'));
console.log('PASS per-doll lifetime caps, finite stock allocation, starter exclusion and reset policy');
