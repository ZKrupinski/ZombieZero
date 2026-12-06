'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const s=fs.readFileSync('dist/game.js','utf8'),html=fs.readFileSync('dist/index.html','utf8'),sw=fs.readFileSync('dist/sw.js','utf8');
assert(s.indexOf("id:'peach'")>s.indexOf("id:'yuki'"));
const f=new Function(s.slice(s.indexOf('function peachSlowMultiplier('),s.indexOf('const LUNA_BALL_SKILLS='))+';return {peachSlowMultiplier,peachSpreadMultiplier}')();
assert.equal(f.peachSlowMultiplier({peachSlowUntil:12},10),.7);
assert.equal(f.peachSlowMultiplier({peachSlowUntil:12},12),1);
assert.equal(f.peachSlowMultiplier({peachSlowUntil:12},10,.1),1);
assert.equal(f.peachSpreadMultiplier(10,true),1.2);
assert.equal(f.peachSpreadMultiplier(10,false),1);
assert.equal(f.peachSpreadMultiplier(9,true),1);
for(const kind of ['idle','attack','hurt','defeat','portrait','ball']){
 const id='peach-'+(kind==='ball'?'ball-art':kind),tag=html.match(new RegExp('<img[^>]+id="'+id+'"[^>]+src="([^"]+)"'));
 assert(tag,'Missing Peach '+id);assert(sw.includes('./'+tag[1]));
 const b=fs.readFileSync('dist/'+tag[1]),atlas=!['portrait','ball'].includes(kind);
 assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.toString('ascii',12,16),'VP8L');const p=b.readUInt32LE(21);
 assert.equal((p&0x3fff)+1,atlas?768:256);assert.equal(((p>>>14)&0x3fff)+1,atlas?384:256);assert((p>>>28)&1);
}
console.log('PASS Peach stable slot, slow floor, fire spread, alpha assets');
