'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const P=require('../dist/hero-play-profiles.js');
const game=fs.readFileSync('dist/game.js','utf8'),garage=fs.readFileSync('dist/garage.js','utf8');
const load=vm.createContext({window:{ZZHeroPlay:P}});vm.runInContext(garage,load);const G=load.window.ZZGarage;
const heroes=Array.from(game.matchAll(/\{id:'([^']+)',name:'[^']+'[^\n]*?speed:([\d.]+),paddle:([\d.]+),damage:([\d.]+),lives:(\d+),resist:(\d+),duration:([\d.]+)/g),m=>
 ({id:m[1],speed:+m[2],paddle:+m[3],damage:+m[4],lives:+m[5],resist:+m[6],duration:+m[7]}));
const [ace,ruby,liam,mechanic,scarlet,luna,bunny,zero,riot,yuki,peach]=heroes;
assert.equal(heroes.length,11);G.configureRoster(heroes);
const crane=fs.readFileSync('dist/crane.js','utf8'),m=crane.match(/tiers=(\{[^}]+\})/);
const tiers=vm.runInNewContext('('+m[1]+')');
assert.deepEqual([ace,ruby,liam,mechanic,luna,bunny,zero,riot,yuki,peach,scarlet].map(h=>tiers[h.id]),[0,0,0,1,1,1,2,2,2,2,3]);
assert([ace,ruby,liam].every(h=>h.lives===3&&h.damage<=1.40&&h.paddle<=70&&h.speed<=600));
assert(ace.paddle>ruby.paddle&&ace.paddle>liam.paddle);
assert(ruby.speed>ace.speed&&ruby.speed>liam.speed);
assert(liam.damage>ace.damage&&liam.damage>ruby.damage);
assert(P.get(mechanic.id).curve>Math.max(...heroes.filter(h=>h!==mechanic).map(h=>P.get(h.id).curve)));
assert(luna.duration>Math.max(...heroes.filter(h=>h!==luna).map(h=>h.duration)));
assert(bunny.speed>ruby.speed&&bunny.speed<yuki.speed);
assert(zero.damage>scarlet.damage&&zero.paddle<ace.paddle);
assert(yuki.speed>ruby.speed*1.30&&yuki.damage<ruby.damage);
assert(peach.paddle>ace.paddle*1.20&&peach.lives===5&&peach.speed<ace.speed);
assert(P.get(scarlet.id).shot>Math.max(...heroes.filter(h=>h!==scarlet).map(h=>P.get(h.id).shot)));
assert(scarlet.speed<bunny.speed&&scarlet.damage<zero.damage&&scarlet.paddle<peach.paddle);
assert(riot.lives>ace.lives&&riot.damage>liam.damage);
const d=G.blank();let checks=0;
for(let level=0;level<=5;level++){
 for(const part of G.parts)d.levels[part.id]=level;
 for(const weapon of ['grip','wide'])for(const ball of ['cushion','heavy'])for(const car of ['steer','filter']){
  for(let i=0;i<heroes.length;i++){
   const h=heroes[i],p=P.get(h.id);d.loads[i]={0:weapon,1:ball,2:car};G.load(i,d);
   assert.equal(p.speed,h.speed);assert.equal(p.reach,h.paddle);assert.equal(p.power,h.damage);
   const b=G.combatStats(),raw=G.heroStats(h,d,null,i),stats=Object.fromEntries(raw.map(s=>[s.id,s.base+s.bonus]));
   assert(Math.abs(stats.speed-P.move(h.speed,b.speed))<=.51);
   assert.equal(stats.guard,P.reach(h.paddle,h.id,b.guard));
   assert.equal(stats.resist,Math.min(75,h.resist+b.resist));
   assert(Math.abs(stats.shot-P.serveSpeed(h.id,100,b.shot))<1e-9);
   assert.equal(stats.hp,h.lives+Number(car==='filter'));assert(Math.abs(stats.attack-h.damage*(1+b.attack/100))<1e-9);
   assert.equal(b.guard>0,weapon==='wide');assert.equal(b.shot>0,ball==='cushion');assert.equal(b.speed>0,car==='steer');
   const contact={};const rally={};G.strike(rally,i,.05);G.contact(rally,i,contact);
   if(weapon==='grip'||ball==='heavy')assert(contact.power>1);
   checks++;
  }
  const withGear=(h,k)=>{const i=heroes.indexOf(h),s=G.heroStats(h,d,null,i).find(r=>r.id===k);return s.base+s.bonus;};
  assert(withGear(ruby,'speed')<withGear(yuki,'speed'));
  assert(withGear(ace,'guard')<withGear(peach,'guard'));
  assert(withGear(liam,'attack')<withGear(zero,'attack'));
  assert(withGear(liam,'shot')<withGear(scarlet,'shot'));
 }
}
assert.equal(checks,528);
console.log('PASS v680: starter roles, rare specializations and 528 actual garage loadout/level combinations');
