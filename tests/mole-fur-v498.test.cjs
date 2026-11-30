'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync('dist/fortress-mode.js','utf8');
const code=src.slice(src.indexOf('const moleFurFrames='),src.indexOf('function damageLevel('));
const tint=new Function(code+';return tintMoleFur')();
const data=new Uint8ClampedArray(128*512*4);
const put=(row,x,y,rgba)=>data.set(rgba,((row*128+y)*128+x)*4);
const get=(row,x,y)=>Array.from(data.slice(((row*128+y)*128+x)*4,((row*128+y)*128+x)*4+4));
for(let row=0;row<4;row++){
 put(row,60,65,[150,85,58,253]);put(row,60,126,[150,85,58,253]);
 put(row,60,75,[27,9,4,253]);put(row,60,82,[245,168,159,253]);put(row,40,110,[251,204,161,253]);
}
tint(data);
for(let row=0;row<4;row++){
 const [r,g,b,a]=get(row,60,65);assert(r>165&&Math.abs(r-b)<=4&&a===253);
 assert.deepEqual(get(row,60,126),[150,85,58,253]);
 assert.deepEqual(get(row,60,75),[27,9,4,253]);
 assert.deepEqual(get(row,60,82),[245,168,159,253]);
 assert.deepEqual(get(row,40,110),[251,204,161,253]);
}
assert(src.includes('moleFurFrames[level]=makeMoleFurFrame(im)'));
assert(src.includes('damageFrames[4];damageKind=kind;damageMoleHit=false'));
console.log('PASS V498: gray fur only, all four pose masks, preserved alpha/eyes/nose/paws/base, cached at load.');
