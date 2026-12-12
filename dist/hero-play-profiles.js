/* Permanent handling identity. Garage bonuses supplement, not replace, it. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ZZHeroPlay=api;
})(globalThis,function(){
 'use strict';
 // Base move, coverage and damage come from the original roster. Profiles
 // below add distinct serve/return pace, steering response and rally angle.
 const data={
  ace:      [480,82,1.00,1.00,1.00,1.00,.42,.96],
  ruby:     [720,46,1.00,.99,.89,.98,.57,1.08],
  liam:     [375,49,2.20,1.13,1.18,1.00,.29,.88],
  mechanic: [480,56,1.15,1.01,1.00,1.04,.49,1.24],
  scarlet:  [780,54,2.00,1.08,1.09,.94,.35,1.07],
  luna:     [550,58,1.25,.97,.96,1.10,.47,1.01],
  bunny:    [690,50,1.10,1.02,.94,.96,.52,1.13],
  zero:     [520,47,1.85,1.11,1.14,.96,.36,.87],
  riot:     [570,54,1.45,1.06,1.07,.99,.40,1.17],
  yuki:     [740,48,1.05,.94,.90,.91,.62,.89],
  peach:    [460,66,1.30,.95,.93,1.15,.32,1.04]
 };
 const profiles=Object.freeze(Object.fromEntries(Object.entries(data).map(([id,[speed,reach,power,shot,force,guard,response,curve]])=>
  [id,Object.freeze({speed,reach,power,shot,force,guard,response,curve})])));
 const get=id=>Object.hasOwn(profiles,id)?profiles[id]:profiles.ace;
 const soft=(value,limit)=>{const n=Math.max(0,Number(value)||0);return n>0?limit/(1+limit/n):0;};
 function move(speed,bonusPct){return speed*(1+soft(bonusPct*.01,.22));}
 function reach(base,id,bonus){const natural=base*get(id).guard;return natural+soft(bonus,natural*.24);}
 function serveSpeed(id,base){return base*get(id).shot;}
 function returnSpeed(id,speed){
  const p=get(id),ruby=id==='ruby',cap=(ruby?650:600)*p.shot;
  return Math.min(cap,Math.max((id==='ace'?0:385*p.shot),speed+(ruby?35:7)+(p.shot-1)*83));
 }
 const chassis={
  ace:[[-35,598,35,612],[-37,612,36,628]],ruby:[[-33,598,34,612],[-34,612,34,628]],
  liam:[[-38,598,38,612],[-38,612,39,628]],mechanic:[[-34,599,35,613],[-34,613,34,629]],
  scarlet:[[-31,600,30,614],[-34,614,30,630]],luna:[[-31,593,31,607],[-35,607,28,623]],
  bunny:[[-26,592,29,606],[-29,606,28,622]],zero:[[-31,592,36,606],[-34,606,35,622]],
  riot:[[-35,593,30,607],[-35,607,28,623]],yuki:[[-30,592,39,606],[-40,606,36,622]],
  peach:[[-28,592,34,606],[-31,606,32,622]]
 };
 const chassisFor=id=>Object.hasOwn(chassis,id)?chassis[id]:chassis.ace;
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
 return {get,soft,move,reach,serveSpeed,returnSpeed,chassisFor,sweepBox};
});
