/* Automatic temporary-skill combinations. No permanent data, assets or timers. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ZZSkillSynergy=api;
})(globalThis,function(){
 'use strict';
 const BLAST=1,FLAME=2,STATIC=4;
 const combatModes=new Set(['campaign','mini','fortress','endless']);
 const recipes=Object.freeze([
  Object.freeze({bit:BLAST,id:'blast',color:'#ffad55',radius:62,targets:2,cooldown:.70,damage:.8,ko:'폭발볼',en:'BLAST BALL',ja:'爆炎ボール'}),
  Object.freeze({bit:FLAME,id:'flame',color:'#ff835f',radius:118,targets:1,cooldown:.90,ko:'화염 관통파',en:'FIRE PIERCE',ja:'貫通炎波'}),
  Object.freeze({bit:STATIC,id:'static',color:'#92edff',radius:76,targets:2,cooldown:.95,damage:.45,hold:.55,ko:'연쇄 감전',en:'STATIC CHAIN',ja:'連鎖放電'})
 ]);
 function mask(active,mode){
  if(!combatModes.has(mode)||!active)return 0;
  const fire=active.fire>0;
  return (fire&&active.power>0?BLAST:0)|(fire&&active.pierce>0?FLAME:0)|
   (active.slow>0&&(active.dual>0||active.triple>0)?STATIC:0);
 }
 function announced(before,after){return recipes.filter(r=>(after&r.bit)&&!(before&r.bit))}
 function name(recipe,lang){return recipe[lang]||recipe.en}
 // Stable nearest-first selection with a fixed-size array. No sort of the
 // 144-unit Swarm, no target allocations outside the at-most-two selections.
 function nearest(foes,primary,x,y,recipe,scale,now){
  const selected=[],distances=[],limit=recipe.radius*scale,r2=limit*limit;
  for(const z of foes){
   if(!z||z===primary||z.hp<=0||z.boss)continue;
   if(recipe.bit===FLAME&&z.burn>0)continue;
   if(recipe.bit===STATIC&&(z.trashStopUntil||0)>now)continue;
   const dx=z.x+z.w*.5-x,dy=z.y+z.h*.5-y,d=dx*dx+dy*dy;
   if(!Number.isFinite(d)||d>r2)continue;
   let index=0;while(index<distances.length&&distances[index]<=d)index++;
   if(index>=recipe.targets)continue;
   selected.splice(index,0,z);distances.splice(index,0,d);
   if(selected.length>recipe.targets){selected.pop();distances.pop()}
  }
  return selected;
 }
 function create(){
  const ready=[-Infinity,-Infinity,-Infinity];
  const reset=()=>ready.fill(-Infinity);
  // Reserve a global cooldown before searching, even on an empty radius.
  // Six simultaneous balls never get six separate copies of a combination.
  // Each successful extra strike uses the caller's secondary-damage/ignite
  // path, never the direct ball-hit path (no recursive proc).
  function hit(bits,now,foes,primary,x,y,scale,piercing,canContinue,apply,show){
   if(!bits||!Number.isFinite(now)||!canContinue())return 0;
   let applied=0;
   for(let i=0;i<recipes.length;i++){
    const r=recipes[i];
    if(!(bits&r.bit)||now<ready[i]||(r.bit===FLAME&&!piercing)||!canContinue())continue;
    ready[i]=now+r.cooldown;
    let count=0;
    for(const z of nearest(foes,primary,x,y,r,scale,now)){
     if(!canContinue())break;
     // A prior secondary hit may have removed this target via a normal death.
     if(z.hp>0&&foes.includes(z)&&apply(r,z)){count++;applied++}
    }
    if(count)show?.(r,count);
   }
   return applied;
  }
  return Object.freeze({reset,hit});
 }
 return Object.freeze({BLAST,FLAME,STATIC,recipes,mask,announced,name,create});
});
