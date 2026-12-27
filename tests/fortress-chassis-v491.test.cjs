'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('dist/fortress-mode.js','utf8');
const png=fs.readFileSync('dist/assets/ip/v2/barricades/fortress-duck-chassis-v491.png');
assert.equal(png.readUInt32BE(16),640);assert.equal(png.readUInt32BE(20),128);assert.equal(png[25],6);
const ctx={document:{getElementById:()=>null,createElement:()=>({getContext:()=>null})},window:{}};
vm.createContext(ctx);vm.runInContext(src.replace('window.ZZFortress={','window.test491={damagePart,damageFrames,set(im,chassis){damageImage=im;duckChassis491=chassis}};window.ZZFortress={'),ctx);
const t=ctx.window.test491, calls=[], g={save(){},restore(){},translate(){},scale(){},drawImage(...a){calls.push(a)}}, chassis={};
for(let i=0;i<5;i++){
 const im={};t.damageFrames[i]=im;t.set(im,chassis);
 assert(t.damagePart(g,5,2,3,60,60,1,2));
 assert.deepEqual(calls.at(-1),[chassis,i*128,0,128,128,-24,13,48,48]);
 for(const length of [4,12,46]){
  calls.length=0;t.damagePart(g,10,16,24-length-5,32,length+12,0,2);
  const coil=calls[0],cap=calls[1];
  assert.equal(coil[6]+coil[8],34,'coil terminates at socket regardless of extension');
  assert.equal(cap[6],19-length,'cap follows original animation');
 }
}
assert(!src.includes('g.scale(1.5,1.5)'));assert(src.includes("w?.kind==='bollard'?1.5:"));
assert(src.includes('g.scale(-1,1)'));assert(!src.includes('duckMount({spring:5})'));
console.log('PASS V491: full five chassis cels, 80% chassis scale, fixed coil socket, 150% mole art only.');
