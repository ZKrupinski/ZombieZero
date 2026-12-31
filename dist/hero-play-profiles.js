/* Permanent handling identity. Garage bonuses supplement, not replace, it. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./hero-expansion-v759.js'):root.ZZHeroExpansion);if(typeof module==='object'&&module.exports)module.exports=api;else root.ZZHeroPlay=api;
})(globalThis,function(expansion){
 'use strict';
 // Base move, coverage and damage come from the original roster. Profiles
 // below add distinct serve/return pace, steering response and rally angle.
 const data={
  ace:      [510,68,1,1,1,1,0.43,0.98],
  ruby:     [600,56,1.08,1.0,0.95,1,0.52,1.06],
  liam:     [468,58,1.38,1.04,1.04,1,0.36,0.94],
  mechanic: [525,63,1.16,1.04,1,1,0.48,1.3],
  scarlet:  [545,56,1.58,1.18,1.23,1,0.42,1.03],
  luna:     [515,59,1.08,0.96,0.96,1,0.46,1.01],
  bunny:    [650,53,1.14,1.1,0.98,1,0.53,1.12],
  zero:     [460,49,1.94,1.06,1.14,1,0.34,0.9],
  riot:     [550,62,1.44,1.04,1.08,1,0.41,1.12],
  yuki:     [790,44,0.92,0.94,0.9,1,0.62,0.89],
  peach:    [440,84,1.18,0.93,0.93,1,0.32,1.04]
 };
 const profiles=Object.freeze(Object.fromEntries(Object.entries(data).map(([id,[speed,reach,power,shot,force,guard,response,curve]])=>
  [id,Object.freeze({speed,reach,power,shot,force,guard,response,curve})])));
 const get=id=>Object.hasOwn(profiles,id)?profiles[id]:expansion?.get(id)?.profile??profiles.ace;
 // V756: measure cheek-to-cheek (excluding hair, ears and headgear) from
 // each original idle sprite at 192px. Normalization is uniform about the
 // wheel baseline; the character's chassis design and stat profile stay unique.
 // V757 visual calibration: slightly reduce Scarlet and Zero, enlarge Riot.
 const FACE_IDS=Object.freeze(['ace','ruby','liam','mechanic','scarlet','luna','bunny','zero','riot','yuki','peach']);
 const FACE_WIDTHS=Object.freeze([42,33,36,47,52,45,35,43,44,45,43]);
 const BASE_DRAWS=Object.freeze([108,108,108,99.2,89.6,89.6,112,112,100.8,112,112]);
 const FACE_TARGET=23.625; // ACE retains its approved 108px reference scale.
 const faceWidth=id=>expansion?.get(id)?.geometry.face??FACE_WIDTHS[Math.max(0,FACE_IDS.indexOf(id))];
 const faceScaleIndex=i=>i>=FACE_IDS.length&&expansion?.rows[i-FACE_IDS.length]?expansion.faceScale(expansion.rows[i-FACE_IDS.length].id):FACE_TARGET*192/(FACE_WIDTHS[i]||FACE_WIDTHS[0])/(BASE_DRAWS[i]||BASE_DRAWS[0]);

 const soft=(value,limit)=>{const n=Math.max(0,Number(value)||0);return n>0?limit/(1+limit/n):0;};
 function move(speed,bonusPct){return speed*(1+Math.min(38,Math.max(0,Number(bonusPct)||0))/100);}
 function reach(base,id,bonus){return base+Math.min(47,Math.max(0,Number(bonus)||0));}
 function serveSpeed(id,base,bonus=0){return base*get(id).shot*(1+Math.max(0,bonus)/100);}
 function returnSpeed(id,speed,bonus=0){
  const p=get(id),ruby=id==='ruby',pace=p.shot*(1+Math.max(0,bonus)/100),cap=(ruby?620:600)*pace;
  return Math.min(cap,Math.max(385*pace,speed+(ruby?14:7)*pace));
 }
 const chassis={
  ace:[[-35,598,35,612],[-37,612,36,628]],ruby:[[-33,598,34,612],[-34,612,34,628]],
  liam:[[-38,598,38,612],[-38,612,39,628]],mechanic:[[-34,599,35,613],[-34,613,34,629]],
  scarlet:[[-31,600,30,614],[-34,614,30,630]],luna:[[-31,593,31,607],[-35,607,28,623]],
  bunny:[[-26,592,29,606],[-29,606,28,622]],zero:[[-31,592,36,606],[-34,606,35,622]],
  riot:[[-35,593,30,607],[-35,607,28,623]],yuki:[[-30,592,39,606],[-40,606,36,622]],
  peach:[[-28,592,34,606],[-31,606,32,622]]
 };
 const chassisFor=id=>Object.hasOwn(chassis,id)?chassis[id]:expansion?.get(id)?.geometry.chassis??chassis.ace;
 const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
 function sweepBox(x,y,ux,uy,l,t,r,b,radius){
 // Exact moving circle vs rectangle: two rectangular slabs and four
 // rounded corners. Coordinates are in the moving character's frame.
 const qx=clamp(x,l,r),qy=clamp(y,t,b);
 if((x-qx)**2+(y-qy)**2<=radius**2)return 0;
 const vx=ux-x,vy=uy-y;
 let best=Infinity;
 const limit=(left,top,right,bottom)=>{
  let u=0,v=1;
  if(Math.abs(vx)<1e-9){if(x<left||x>right)return;}
  else{const a=(left-x)/vx,z=(right-x)/vx;u=Math.max(u,Math.min(a,z));v=Math.min(v,Math.max(a,z));}
  if(Math.abs(vy)<1e-9){if(y<top||y>bottom)return;}
  else{const a=(top-y)/vy,z=(bottom-y)/vy;u=Math.max(u,Math.min(a,z));v=Math.min(v,Math.max(a,z));}
  if(u<=v)best=Math.min(best,u);
 };
 limit(l-radius,t,r+radius,b);
 limit(l,t-radius,r,b+radius);
 const speed2=vx*vx+vy*vy;
 if(speed2>1e-9)for(const cx of [l,r])for(const cy of [t,b]){
  const dx=x-cx,dy=y-cy,d=dx*vx+dy*vy,disc=d*d-speed2*(dx*dx+dy*dy-radius*radius);
  if(disc<0)continue;
  const u=(-d-Math.sqrt(disc))/speed2;
  if(u>=0&&u<=1)best=Math.min(best,u);
 }
 return best;
}
 return {get,soft,move,reach,serveSpeed,returnSpeed,chassisFor,sweepBox,FACE_IDS,FACE_WIDTHS,BASE_DRAWS,FACE_TARGET,faceWidth,faceScaleIndex};
});
