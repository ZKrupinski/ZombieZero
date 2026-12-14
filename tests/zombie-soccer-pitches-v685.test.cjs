'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const names=['junkyard','rooftop','frost','desert','sewer','temple','neon','moon','harbor','park'];
assert.deepEqual(fs.readdirSync('dist/soccer-pitches').sort(),names.map(n=>n+'.webp').sort());
for(const n of names){
 const b=fs.readFileSync('dist/soccer-pitches/'+n+'.webp');
 assert.equal(b.toString('ascii',0,4),'RIFF');
 assert.equal(b.toString('ascii',8,16),'WEBPVP8 ');
 assert.equal(b.readUInt16LE(26)&0x3fff,960);
 assert.equal(b.readUInt16LE(28)&0x3fff,1520);
 assert.ok(b.length<245000,'small match-only transfer: '+n);
}
const html=fs.readFileSync('dist/zombie-soccer.html','utf8');
assert.match(html,/<img id="pitch-art" width="960" height="1520"/);
assert.doesNotMatch(html,/(?:soccer-pitches\/|soccer-park-goals\.webp)/);
console.log('All ten protected match-only 960×1520 bitmaps are present; no HTML pitch preload.');
