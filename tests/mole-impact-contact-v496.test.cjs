'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync('dist/game.js','utf8');
const section=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+a.length));
const code=section('function pushMoleZombie(','function pushFortressBoss(')+section('function fortressContact(','function damage(');
const pulse=section('pulse:(kind,x,y,count)=>','\n });').replace('pulse:','');
const run=new Function(`
 let clock=1,enemyAnimationClock=0,foes=[],ballContactFX=[],hitFlashes=[],KNOCK_TWEEN_LIFE=.18,allow=true;
 const fortress={structureSize:()=>33,structureHeight:()=>22},knockVisualPosition=z=>z,canKnockback=()=>allow;
 const clearShortStep=()=>{},enemyReaction=()=>{},feedback=()=>{},sfx=()=>{};
 const queueContact=(arr,x,y,...args)=>arr.push({x,y,args});
 ${code}
 const pop=${pulse};
 return {pop,hit(z,w,dir,ok=true){allow=ok;foes=[z];return pushMoleZombie(z,w,dir)},stamps:ballContactFX};
`)();
run.pop('bollard',100,100,0);assert.equal(run.stamps.length,0,'empty emergence has no stamp');
const w={x:100,y:100},z={x:105,y:89,w:18,h:20,hp:3};
assert.equal(run.hit(z,w,-1,false),false);assert.equal(run.stamps.length,0,'blocked launch no stamp');
assert.equal(run.hit(z,w,-1),true);run.pop('bollard',116.5,116.5,1);
assert.equal(run.stamps.length,1,'one stamp per successful victim, no hatch stamp');
assert.equal(run.stamps[0].x,116.5);assert.equal(run.stamps[0].y,109,'victim contact before displacement');
const z2={x:120,y:125,w:18,h:20,hp:3};assert(run.hit(z2,w,1));assert.equal(run.stamps.length,2);
assert.equal(run.stamps[1].x,120);assert.equal(run.stamps[1].y,125);
console.log('PASS V496: silent empty pop, blocked launch, one true victim contact per hit.');
