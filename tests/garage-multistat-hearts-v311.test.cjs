'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const game=fs.readFileSync('dist/game.js','utf8');
const garageSrc=fs.readFileSync('dist/garage.js','utf8');
const ui=fs.readFileSync('dist/garage-ui.js','utf8');
const ctx=vm.createContext({window:{}});
vm.runInContext(garageSrc,ctx);
const g=ctx.window.ZZGarage;
const hero={speed:480,paddle:82,damage:1,lives:3};
const stats=(id,level)=>{
 const part=g.parts.find(x=>x.id===id);
 const data=g.blank();
 data.levels[id]=level;
 data.loads[0][part.slot]=id;
 g.load(0,data);
 return {data,boost:g.combatStats(),rows:g.heroStats(hero,data,null,0),text:g.partBenefits(part,level)};
};
const groups={grip:['attack'],wide:['guard'],cushion:['shot'],heavy:['attack'],steer:['speed'],filter:['resist','lives']};
for(const [id,attributes] of Object.entries(groups)){
 const x=stats(id,0),higher=stats(id,5);
 for(const key of attributes)assert(x.boost[key]>0,id+' increases '+key+' at level 0');
 for(const key of ['attack','guard','shot','speed','resist','lives'])if(!attributes.includes(key))assert.equal(x.boost[key],0,id+' must not buff unrelated '+key);
 assert(x.text.stat.includes('+')&&x.text.unique.length>5,id+' communicates real benefits');
 assert(attributes.some(key=>higher.boost[key]>x.boost[key]),id+' grows with upgrades');
}
for(const id of Object.keys(groups))assert.equal(stats(id,5).boost.lives,Number(id==='filter'));
assert.equal(stats('filter',0).rows[2].bonus,1);
assert(stats('filter',0).text.stat.includes('체력 +1♥'));
const data=g.blank();
data.levels={wide:3,heavy:4,filter:3};
data.loads[1]={0:'wide',1:'heavy',2:'filter'};
g.load(1,data);
assert.equal(g.combatStats().lives,1,'only armor grants one heart');
const ruby=g.heroStats({speed:720,paddle:46,damage:1,lives:3},data,null,1);
assert.equal(ruby[2].base+ruby[2].bonus,4,'character starts at base lives plus bonus');
assert.equal(g.heroStats(hero,data,null,0)[2].bonus,0,'other heroes do not inherit heart gear');
assert.equal(g.heroStatMarkup(hero,data,null,1).includes('체력(최대 하트)'),true);
assert(game.includes('const maxHeroLives=()=>hero().lives+Math.max(0,garageCombat().lives||0)'),
 'life bonus must be read from equipped modules');
assert.equal((game.match(/lives=maxHeroLives\(\)/g)||[]).length,2,
 'both game start and retry must use equipped max hearts');
assert.equal((game.match(/lives=Math.min\(maxHeroLives\(\),lives\+1\)/g)||[]).length,2,
 'campaign and endless 5-wave healing must respect equipped max hearts');
assert(game.includes('ZZHeroPlay?.move(hero().speed,garageCombat().speed||0)'),
 'combined equipment speed must affect real movement');
assert(game.includes('const moduleAttack=1+garageCombat().attack/100'),
 'combined attack must affect real damage');
assert(game.includes('(hero().resist||0)+garageCombat().resist'),
 'combined resistance must affect real poison');
assert(game.includes('combatStats?.()?.guard'),
 'combined guard must affect catch reach');
assert(ui.includes('garage-part-stat-tags')&&ui.includes('최대 하트'),
 'garage visual interface must explain multiple stats and heart meaning');
console.log('PASS v311: 6 focused equipment types; armor heart, per-hero loadouts, actual battle use');
