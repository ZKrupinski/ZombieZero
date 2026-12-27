'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const s=fs.readFileSync('dist/game.js','utf8'),html=fs.readFileSync('dist/index.html','utf8');
const fn=new Function(s.slice(s.indexOf('function zeroExecutionMultiplier('),s.indexOf('const gearBonus='))+';return zeroExecutionMultiplier')();
assert.equal(fn(7,{hp:25,max:100}),1.5);assert.equal(fn(7,{hp:25.01,max:100}),1);
assert.equal(fn(7,{hp:1,max:100,boss:true}),1.25);assert.equal(fn(7,{hp:0,max:100}),1);
assert.equal(fn(6,{hp:1,max:100}),1);assert.equal(fn(7,{hp:0,max:0}),1);
assert(Math.abs(1.85*2*2*fn(7,{hp:25,max:100})-11.1)<1e-9);
const rosterStart=s.indexOf('const HEROES=['),rosterEnd=s.indexOf('const LUNA_BALL_SKILLS=');
const c=vm.createContext({window:{ZZGarage:{configureRoster:()=>{}}}});vm.runInContext(s.slice(rosterStart,rosterEnd),c);
const hero=vm.runInContext("HEROES.find(h=>h.id==='zero')",c);
const P=require('../dist/hero-play-profiles.js'),p=P.get('zero');
assert.equal(hero.damage,p.power);assert.equal(hero.speed,p.speed);assert.equal(hero.paddle,p.reach);assert.equal(hero.lives,3);
assert(hero.damage>P.get('liam').power&&hero.damage>P.get('scarlet').power,'Zero retains the highest base attack of those rivals');
assert.equal(['dual','triple','power','fire','slow','pierce','shield'].reduce((sum,k)=>sum+hero.loot[k],0),100);
for(const kind of ['idle','attack','hurt','defeat','portrait','ball']){
 const id='zero-'+(kind==='ball'?'ball-art':kind),tag=html.match(new RegExp('<img[^>]+id="'+id+'"[^>]+src="([^"]+)"'));
 assert(tag,'Missing Zero art '+id);
 const b=fs.readFileSync('dist/'+tag[1].split('?')[0]),atlas=!['portrait','ball'].includes(kind);
 assert.equal(b.toString('ascii',8,12),'WEBP');assert.equal(b.toString('ascii',12,16),'VP8L');
 const p=b.readUInt32LE(21);assert.equal((p&0x3fff)+1,atlas?768:256);assert.equal(((p>>>14)&0x3fff)+1,atlas?384:256);assert((p>>>28)&1);
}
assert(s.includes('zeroExecutionMultiplier(selectedHero,z)'));assert(s.includes("selectedHero===7?'zero'"));
console.log('PASS Zero roster, pre-hit HP threshold, boss cap, skill stacking, six RGBA resources');
