'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const f=fs.readFileSync('dist/fortress-mode.js','utf8'),game=fs.readFileSync('dist/game.js','utf8');
const s=f.slice(f.indexOf('const depthQueue='),f.indexOf('function draw(g,building'));
const log=[],walls=new Map(),g={};
const box={walls,parts:{},bitmapTiles:()=>({}),tiles:()=>null,BARRICADE_FRAME:56,MINI_TILE:22,structureSize:w=>w.size,structureHeight:w=>w.kind==='bollard'?22:w.size,
 drawWallSprite:(g,w)=>log.push(w.name),drawDevice:(g,w,b,glow,gauge,layer)=>{assert.equal(layer,'all');log.push(w.name)},
 drawIceArms:(g,w,layer)=>log.push(w.name+':'+layer),drawDeviceGauge(){},drawStructureDebris:()=>log.push('debris')};
vm.createContext(box);vm.runInContext(s,box);
const structures=[{name:'saw',kind:'saw',y:100,size:44,run:{headY:12}},{name:'mole',kind:'bollard',y:180,size:33},{name:'ice',kind:'ice',y:250,size:44,run:{}},{name:'wall',kind:'wall',y:320,size:22},{name:'duck',kind:'lure',y:380,size:44,run:{headY:5}}];
for(const w of structures)walls.set(w.name,w);
const z=(name,y,h=20)=>({name,y,h});
const actors=[z('front',425),z('above',105),z('between',160),z('belowMole',200),z('tie',274),z('aboveDuck',390)];
const deaths=[{z:z('deathBehind',110)},{z:z('deathFront',340)}];
const before=actors.slice();box.drawDepth(g,actors,deaths,z=>z.y+z.h,z=>log.push(z.name),d=>log.push(d.z.name));
assert.deepEqual(log,['above','deathBehind','saw','between','mole','belowMole','ice:cable','ice','ice:claw','tie','wall','deathFront','aboveDuck','duck','front','debris']);
assert.deepEqual(actors,before,'simulation order unchanged');
log.length=0;actors[0].y=90;
box.drawDepth(g,actors,[],z=>z.y+z.h,z=>log.push(z.name),()=>{});
assert(log.indexOf('front')<log.indexOf('saw'),'walking back switches the layer');
assert(game.includes('fortress.drawDepth(g,foes,enemyDeaths,structureDepthFoot,drawDepthZombie,drawEnemyDeaths,structureGlow,deathDepthFoot)'));
assert(game.includes("drawBurningOverlays(z,'base')"));assert(game.includes("drawBurningOverlays(null,'bloom')"));
assert(f.includes('drawDepth,drawAttackForeground'));
console.log('PASS V494: rear/front actors, five structures, deaths, claw/cable order, ground-foot sorting, unchanged simulation order.');
