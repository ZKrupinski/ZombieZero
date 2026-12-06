'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('dist/fortress-mode.js','utf8');
for(let i=0;i<5;i++){
 const b=fs.readFileSync('dist/assets/ip/v2/barricades/fortress-v490-d'+i+'.png');
 assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');
 assert.equal(b.readUInt32BE(16),128);assert.equal(b.readUInt32BE(20),2944);assert.equal(b[25],6);
}
const ctx={document:{getElementById:()=>null,createElement:()=>({getContext:()=>null})},window:{}};
vm.createContext(ctx);
vm.runInContext(src.replace('window.ZZFortress={','window.test490={damageLevel,damagePart,damageFrames,damageReady,set(im,kind,hit){damageImage=im;damageKind=kind;damageMoleHit=hit}};window.ZZFortress={'),ctx);
const t=ctx.window.test490;
for(const [kind,hp] of [['bollard',44],['lure',48],['saw',56],['ice',56]]){
 for(const [ratio,level] of [[1,0],[.8,1],[.6,2],[.4,3],[.2,4],[.01,4]])assert.equal(t.damageLevel({kind,hp:hp*ratio}),level);
}
const calls=[],g={drawImage(...a){calls.push(a)}},im={};
t.set(im,'lure',false);
for(let expression=0;expression<2;expression++)for(let direction=0;direction<5;direction++){
 assert(t.damagePart(g,4,0,0,43,43,expression,direction));
 assert.equal(calls.at(-1)[2],(expression*5+direction)*128);
}
t.set(im,'bollard',true);t.damagePart(g,1,0,0,40,40,0,2);assert.equal(calls.at(-1)[2],15*128);
t.set(im,'saw',false);t.damagePart(g,11,0,0,50,7,0,2);assert.equal(calls.at(-1)[2],19*128+56);
t.set(im,'ice',false);t.damagePart(g,11,0,0,100,5,0,2);assert.equal(calls.at(-1)[2],22*128+53);
assert(src.includes('if(damageReady())return;'));
console.log('PASS V490: five RGBA damage atlases, HP bands, 10 duck directions/expressions, mole flinch, separate saw rod and ice cable.');
