'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('dist/game.js','utf8');
const scaleCode=source.slice(source.indexOf('function heroHordeArtScale('),source.indexOf('// v94: keep the original projection'));
const heroCode=source.slice(source.indexOf('function player(){'),source.indexOf('// Cosmetic poses only'));
const calls=[];
const ctx={runMode:'campaign',selectedHero:0,VIEW_DELTA:0,clock:1,heroAttackTime:0,mode:'playing',car:190,
 heroCarShadowFoot:()=>627,drawHardGroundShadow:(...a)=>calls.push(['shadow',...a]),drawTrashContact:()=>calls.push(['contact']),
 drawHeroBitmap:(...a)=>calls.push(['bitmap',...a]),window:{ZZHeroAnimationsV55:{ready:true,idle:'idle',attack:'atk'}},
 g:{save:()=>calls.push(['save']),restore:()=>calls.push(['restore']),translate:(...a)=>calls.push(['translate',...a]),scale:(...a)=>calls.push(['scale',...a])}};
vm.createContext(ctx);vm.runInContext(scaleCode+heroCode,ctx);
for(const mode of ['campaign','endless','mini','fortress']){
 ctx.runMode=mode;calls.length=0;
 vm.runInContext('drawCarGroundShadow();player()',ctx);
 const expected=mode==='mini'||mode==='fortress';
 assert.equal(calls.filter(r=>r[0]==='scale').length,expected?2:0,mode);
 if(expected){
  assert(calls.filter(r=>r[0]==='scale').every(r=>r[1]===.6&&r[2]===.6));
  assert.equal(calls.filter(r=>r[0]==='translate'&&r[1]===190&&r[2]===627).length,2);
 }
 assert.equal(calls.filter(r=>r[0]==='bitmap').length,1);
 assert.deepEqual(calls.find(r=>r[0]==='bitmap').slice(-2),[108,108]);
 assert.equal(calls.filter(r=>r[0]==='save').length,calls.filter(r=>r[0]==='restore').length);
}
assert(source.includes('const MINI_HORDE_SCALE=.5,MINI_HORDE_COLUMNS=18;'));
assert(source.includes('const miniBallScale=()=>isMiniHorde()?.60:1;'));
assert.equal((source.match(/withHeroHordeArtScale\(/g)||[]).length,3);
console.log('PASS only Mini/Barricade hero and shadow render at .60; wheel pivot, base atlas, ball and enemies stay unchanged');
