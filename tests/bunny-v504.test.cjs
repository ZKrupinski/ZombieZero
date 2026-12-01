'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync('dist/game.js','utf8'),html=fs.readFileSync('dist/index.html','utf8');
const start=s.indexOf('function bunnyReturnSpeed('),end=s.indexOf('function newBall(',start);
const ctx=vm.createContext({Math,Number});vm.runInContext(s.slice(start,end),ctx);
const a={},b={},eq=(x,y)=>assert(Math.abs(x-y)<1e-9);
for(let i=1;i<=7;i++)eq(ctx.bunnyReturnSpeed(a,400),Math.min(600,400+7*(i-1))*(1+Math.min(i,5)*.04));
assert.equal(a.bunnyReturns,5);eq(ctx.bunnyReturnSpeed(b,400),416);
assert.equal(b.bunnyReturns,1);assert.equal(a.bunnyReturns,5);
eq(ctx.unboostedSplitSpeed(a,500),a.bunnyBaseSpeed);eq(ctx.unboostedSplitSpeed({},500),500);
const fresh={};eq(ctx.bunnyReturnSpeed(fresh,600),624);
for(let i=0;i<8;i++)ctx.bunnyReturnSpeed(fresh,600);eq(fresh.cruiseFloor,720);
assert(s.includes("id:'bunny',name:'버니'"));assert(s.includes("if(selectedHero===6&&typeof bunnyReturnSpeed==='function')"));
for(const kind of ['idle','attack','hurt','defeat','portrait','ball']){
 const id='bunny-'+(kind==='ball'?'ball-art':kind),tag=html.match(new RegExp('<img[^>]+id="'+id+'"[^>]+src="([^"]+)"'));
 assert(tag,'Missing Bunny image '+id);
 const name=tag[1].split('/').pop().split('?')[0],buf=fs.readFileSync('dist/assets/ip/'+name);
 assert.equal(buf.toString('ascii',8,12),'WEBP');assert.equal(buf.toString('ascii',12,16),'VP8L');
 const p=buf.readUInt32LE(21),atlas=!['portrait','ball'].includes(kind);
 assert.equal((p&0x3fff)+1,atlas?768:256);assert.equal(((p>>>14)&0x3fff)+1,atlas?384:256);assert((p>>>28)&1);
 assert(html.includes(name));
}
console.log('PASS Bunny: independent +4% returns capped at +20%, fresh splits, loss reset, six genuine RGBA resources');
