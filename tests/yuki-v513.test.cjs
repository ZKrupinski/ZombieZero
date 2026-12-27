'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const s=fs.readFileSync('dist/game.js','utf8'),html=fs.readFileSync('dist/index.html','utf8'),sw=fs.readFileSync('dist/sw.js','utf8');
assert(s.indexOf("id:'yuki'")>s.indexOf("id:'riot'"));
const step=new Function(s.slice(s.indexOf('function yukiPanicStep('),s.indexOf('function yukiDriveMultiplier('))+';return yukiPanicStep')();
assert.deepEqual(step(10,0,0,true),{readyAt:14,boostUntil:10.8,multiplier:1.35});
assert.equal(step(10.5,14,10.8,false).multiplier,1.35);
assert.equal(step(11,14,10.8,true).multiplier,1);
assert.equal(step(14,14,10.8,true).multiplier,1.35);
for(const kind of ['idle','attack','hurt','defeat','portrait','ball']){
 const id='yuki-'+(kind==='ball'?'ball-art':kind);
 const tag=html.match(new RegExp('<img[^>]+id="'+id+'"[^>]+src="([^"]+)"'));
 assert(tag,'Missing Yuki '+id);assert(sw.includes('./'+tag[1]));
 const b=fs.readFileSync('dist/'+tag[1]),atlas=!['portrait','ball'].includes(kind);
 assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.toString('ascii',12,16),'VP8L');
 const p=b.readUInt32LE(21);assert.equal((p&0x3fff)+1,atlas?768:256);assert.equal(((p>>>14)&0x3fff)+1,atlas?384:256);assert((p>>>28)&1);
}
console.log('PASS Yuki stable slot, panic cooldown and six alpha assets');
