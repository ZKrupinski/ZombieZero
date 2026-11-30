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
 put(row,60,75,[27,9,4,253]);put(row,[15,64,106,64][row],[89,91,87,90][row],[227,103,98,253]);put(row,40,110,[251,204,161,253]);
}
tint(data);
for(let row=0;row<4;row++){
 const [r,g,b,a]=get(row,60,65);assert(r>200&&r>b&&b>g&&r-g>70&&a===253);
 assert.deepEqual(get(row,60,126),[150,85,58,253]);
 assert.deepEqual(get(row,60,75),[27,9,4,253]);
 const nose=get(row,[15,64,106,64][row],[89,91,87,90][row]);assert(nose[0]>=245&&nose[1]<50&&nose[2]<50&&nose[3]===253);
 assert.deepEqual(get(row,40,110),[251,204,161,253]);
}
assert(src.includes('moleFurFrames[level]=makeMoleFurFrame(im)'));
assert(src.includes('damageFrames[4];damageKind=kind;damageMoleHit=false'));
console.log('PASS V499: pink fur and red nose, all four pose masks, preserved alpha/eyes/paws/base, cached at load.');
