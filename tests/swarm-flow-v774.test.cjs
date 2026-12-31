'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('dist/game.js','utf8');
const noop=()=>{},els={};
const canvas=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop,set:(o,k,v)=>(o[k]=v,true)});
function el(id){return els[id]??={textContent:'',innerHTML:'',style:{},hidden:false,addEventListener:noop,setAttribute:noop,getContext:()=>canvas,getBoundingClientRect:()=>({width:450,height:710,left:0,top:0}),setPointerCapture:noop}}
let seed=774;const math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const sandbox={navigator:{},document:{getElementById:el,addEventListener:noop},window:{addEventListener:noop},localStorage:{getItem:()=>0,setItem:noop},Path2D:class{},requestAnimationFrame:noop,setTimeout:()=>0,clearTimeout:noop,Math:math,console};
vm.createContext(sandbox);vm.runInContext(source,sandbox);
const report=vm.runInContext(`(()=>{
 const out=[];
 start('mini');mode='playing';
 for(const [stage,rows] of [[1,6],[2,6],[3,7],[6,8],[12,9],[20,10],[50,10]]){
  wave=stage;rack();
  const reg=foes.filter(z=>!z.boss);
  if(new Set(reg.map(z=>z.row)).size!==rows)throw Error('wrong row count '+stage);
  if(reg.length+(isBossWave()?Array.from({length:rows},(_,r)=>Array.from({length:18},(_,c)=>miniBossOverlapsSlot(r,c,bossIndex()%BOSS_FORMS.length))).flat().filter(Boolean).length:0)!==rows*18)throw Error('wrong formation slots '+stage);
 }
 for(const stage of [1,20]){
  wave=stage;clock=0;rack();balls=[newBall(225,400,0,0,false)];mode='playing';
  const actors=foes.filter(z=>!z.boss&&!Number.isInteger(z.eliteKind));
  let moving=0,samples=0,groupChanges=0,maxGroups=0,parades=0,bounds=0,overlap=0,
      oldPositions=actors.map(z=>[z.x,z.y]),oldGroup=new Map();
  const motifSet=new Set();
  let lastParade=null;
  for(let frame=0;frame<900;frame++){
   clock+=1/60;march(1/60);
   if(wormParade&&wormParade!==lastParade){parades++;motifSet.add(wormParade.motif);lastParade=wormParade}
   if(frame%30===29){
    samples++;let active=0;
    const groups=new Set();
    actors.forEach((z,i)=>{
     if(Math.hypot(z.x-oldPositions[i][0],z.y-oldPositions[i][1])>2)active++;
     oldPositions[i]=[z.x,z.y];
     if(Number.isInteger(z.swarmFlowGroup)){
      groups.add(z.swarmFlowGroup);
      if(oldGroup.has(z)&&oldGroup.get(z)!==z.swarmFlowGroup)groupChanges++;
      oldGroup.set(z,z.swarmFlowGroup);
     }
    });
    moving+=active/actors.length;maxGroups=Math.max(maxGroups,groups.size);
    for(let i=0;i<foes.length;i++){
     const z=foes[i];
     if(z.x<zombieMinX()-.001||z.x>zombieMaxX(z)+.001||z.y<ENEMY_TOP_Y-.001||z.y+z.h>DEFENSE_Y+.001)bounds++;
     for(let j=i+1;j<foes.length;j++)if(zombieBoxesOverlap(z,z,foes[j],foes[j],-.02))overlap++;
    }
   }
  }
  out.push({stage,regulars:actors.length,moving:moving/samples,groupChanges,maxGroups,parades,motifs:[...motifSet],bounds,overlap});
 }
 // The continuous flow must obey mode/held/slow gates; no changes to non-SWARM.
 const saved=foes.map(z=>[z.x,z.y]);
 for(const m of ['campaign','fortress','endless']){runMode=m;updateSwarmFlow(.04)}
 if(foes.some((z,i)=>z.x!==saved[i][0]||z.y!==saved[i][1]))throw Error('non-Swarm flow');
 runMode='mini';balls[0].held=true;const before=swarmFlowTime;updateSwarmFlow(.04);
 if(swarmFlowTime!==before)throw Error('held serve advanced swarm clock');
 return out;
})()`,sandbox);
console.log(JSON.stringify(report,null,2));
for(const r of report){
 assert(r.moving>=.55,'continuous motion coverage '+JSON.stringify(r));
 assert(r.groupChanges>=r.regulars,'regrouping '+JSON.stringify(r));
 assert(r.maxGroups>=6,'multiple simultaneous cohorts');
 assert(r.parades>=2,'existing large group patterns continue');
 assert.equal(r.bounds,0,'all enemies stay inside playfield');
 assert.equal(r.overlap,0,'no body overlap during physical movement');
}
console.log('PASS v774: full opening, increasing rows, active group reshuffle, bounded actual movement and unchanged mode gates');
