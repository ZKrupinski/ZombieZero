'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const profiles=require('../dist/hero-play-profiles.js');
const ctx=vm.createContext({window:{ZZHeroPlay:profiles}});
vm.runInContext(fs.readFileSync('dist/garage.js','utf8'),ctx);
const g=ctx.window.ZZGarage;
const game=fs.readFileSync('dist/game.js','utf8');
const heroes=Array.from(game.matchAll(/\{id:'([^']+)',name:'[^']+'[^\n]*?speed:([\d.]+),paddle:([\d.]+),damage:([\d.]+),lives:(\d+),resist:(\d+),duration:([\d.]+)/g),m=>({id:m[1],speed:+m[2],paddle:+m[3],damage:+m[4],lives:+m[5],resist:+m[6],duration:+m[7]}));
assert.equal(heroes.length,11);g.configureRoster(heroes);
const d=g.blank();let checks=0;
for(const level of [0,5]){
 for(const part of g.parts)d.levels[part.id]=level;
 for(let i=0;i<heroes.length;i++)for(const weapon of ['grip','wide'])for(const ball of ['cushion','heavy'])for(const car of ['steer','filter']){
  const h=heroes[i];d.loads[i]={0:weapon,1:ball,2:car};g.load(i,d);const b=g.combatStats(),r=g.heroStats(h,d,null,i);
  assert.equal(profiles.get(h.id).speed,h.speed);assert.equal(profiles.get(h.id).reach,h.paddle);assert.equal(profiles.get(h.id).power,h.damage);
  assert.equal(r.length,6);assert(Math.abs(r[0].base+r[0].bonus-profiles.move(h.speed,b.speed))<=.51);
  assert.equal(r[3].base+r[3].bonus,profiles.reach(h.paddle,h.id,b.guard));
  assert.equal(r[4].base+r[4].bonus,Math.min(75,h.resist+b.resist));
  assert(Math.abs(r[5].base+r[5].bonus-profiles.serveSpeed(h.id,100,b.shot))<.001);
  assert.equal(r[2].bonus,Number(car==='filter'));assert(Math.abs(r[1].bonus-h.damage*b.attack/100)<.00001);checks++;
 }
}
assert.equal(checks,176);
console.log('PASS v679: all 176 hero/loadout/level combinations match real stat formulas');
