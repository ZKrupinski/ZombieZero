'use strict';
// v749 supersedes v424: remove the historical effect completely, not merely
// make it invisible. Keep the tint, slowdown, and ordinary attack feedback.
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync('dist/game.js','utf8');
for(const key of ['slowEchoHistory','SLOW_ECHO_CAPACITY','recordSlowEchoHistory','drawSlowZombieEchoes','drawSlowProjectileEchoes','slowTintEchoPass','slowTintDeferredEcho'])
 assert(!src.includes(key),'no history or extra draw or deferred raster: '+key);
const fn=src.slice(src.indexOf('function slowTintOn(){'),src.indexOf('function zombie(z){'));
const h=new Function(`
 let mode='playing',resumeMode='playing',slow=false;
 const has=k=>k==='slow'&&slow;
 ${fn}
 return {active:slowTintOn,set:(m,s,r='playing')=>{mode=m;slow=s;resumeMode=r;}};
`)();
assert(!h.active());h.set('playing',true);assert(h.active());
h.set('paused',true);assert(h.active());h.set('paused',true,'menu');assert(!h.active());
h.set('clearing',true);assert(!h.active());h.set('menu',true);assert(!h.active());
h.set('playing',false);assert(!h.active());
assert(src.includes('const SLOW_ENEMY_SPEED_RATE=.10,SLOW_HOSTILE_SHOT_RATE=.10;'));
assert(src.includes("slow:{name:'슬로우',duration:14"));
assert(src.includes('drawEnemyDepth();')&&src.includes('if(e.kind===1)drawDepthZombie(e.value)')&&src.includes('function drawDepthZombie(z){\n drawStruckZombie(z);'),'one live body draw via pooled depth painter; no historical body draw');
assert(src.includes('fortress.drawDepth(g,foes,enemyDeaths,structureDepthFoot,drawDepthZombie,drawEnemyDeaths,structureGlow,deathDepthFoot)'));
assert(src.includes('drawDodgeGhosts()'),'ordinary dodge/impact feedback preserved');
assert(src.includes('zombie({...z,x:z.knockFromX'),'ordinary knockback feedback preserved');
assert.equal((src.match(/if\(typeof resetSlowTintCache==='function'\)resetSlowTintCache\(\);/g)||[]).length,2);
console.log('PASS v749: no historical zombie/projectile draws or pose history, blue tint, slow rate and normal combat feedback preserved.');
