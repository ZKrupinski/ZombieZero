'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('dist/game.js','utf8'),fort=fs.readFileSync('dist/fortress-mode.js','utf8');
const hp=game.match(/function zombieHP\(form,kind=0,stage=wave\)\{[\s\S]*?\n\}/)[0];
const speed=game.match(/function enemySpeed\(z\)\{[\s\S]*?\n\}/)[0];
const ctx={Math,clock:0,wave:1,marchBase:()=>8,enemyDisplacementScale:()=>1,enemySlowRate:()=>1};
vm.createContext(ctx);vm.runInContext(hp+'\n'+speed,ctx);
const get=(f,k,s)=>vm.runInContext(`zombieHP(${f},${k},${s})`,ctx);
const pace=f=>vm.runInContext(`enemySpeed({form:${f},kind:0,boss:false,seed:1})`,ctx);
for(const stage of [3,6,20,40,50])for(let form=1;form<=7;form++){
 assert(get(form,0,stage)>=get(0,0,stage)+5);
 assert(pace(form)>pace(0));assert(pace(form)<pace(0)*1.25);
}
for(const stage of [1,2])for(const form of [1,4])assert.equal(get(form,0,stage),get(0,0,stage),'opening comic remains accessible');
assert(get(2,0,20)>get(4,0,20));assert(get(5,0,20)>get(7,0,20));assert(pace(4)>pace(5));
// Never confuse the seven classic sprites with actual bag/bottle atlas selectors.
assert(game.includes('const objectSprite=!isGreen&&!eliteSprite&&!largeBossSprite'));
assert(game.includes("!!(z.boss||Number.isInteger(z.eliteKind)||z.newEnemyId||z.form>0)"));
assert(fort.includes("const elite=Number.isInteger(z.eliteKind)||(!z.boss&&Number.isInteger(z.form)&&z.form>0);"));
assert(game.includes("Math.min(5,Math.floor(Math.max(0,endlessWaveNumber()-1)/2))"));
console.log('PASS seven object elites: later HP, march pace and distinct role durability; initial comic safe, Endless mastery and Defense bite classification.');
