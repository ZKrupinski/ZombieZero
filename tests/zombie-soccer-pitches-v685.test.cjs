'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const manifest=JSON.parse(fs.readFileSync('docs/soccer-pitches-v712-manifest.json','utf8'));
assert.deepEqual(Object.keys(manifest.assets).sort(),['junkyard','rooftop','frost','desert','sewer','temple','neon','moon','harbor','park'].sort());
const names=['junkyard','rooftop','frost','desert','sewer','temple','neon','moon','harbor','park'];
assert.deepEqual(fs.readdirSync('dist/soccer-pitches').sort(),names.map(n=>n+'.webp').sort());
for(const n of names){
 const b=fs.readFileSync('dist/soccer-pitches/'+n+'.webp');
 assert.equal(b.toString('ascii',0,4),'RIFF');
 assert.equal(b.toString('ascii',8,16),'WEBPVP8 ');
 assert.equal(b.readUInt16LE(26)&0x3fff,960);
 assert.equal(b.readUInt16LE(28)&0x3fff,1520);
 assert.ok(b.length<800000,'bounded HD-detail match-only transfer: '+n);
 assert.equal(b.length,manifest.assets[n].bytes);
 assert.equal(crypto.createHash('sha256').update(b).digest('hex'),manifest.assets[n].game_sha256,'exact recovered artwork derivative: '+n);
}
const html=fs.readFileSync('dist/zombie-soccer.html','utf8');
assert.match(html,/<img id="pitch-art" width="960" height="1520"/);
assert.doesNotMatch(html,/(?:soccer-pitches\/|soccer-park-goals\.webp)/);
console.log('All ten v712 recovered artwork derivatives match their SHA-256 manifest, dimensions and match-only loading budget; no HTML pitch preload.');
