'use strict';
window.ZZCrane=(()=>{
 const W=400,H=480,DT=1/120,FLOOR=414,LEFT=89,RIGHT=391;
 const starters=['ace','ruby','liam'],tiers={ace:0,ruby:0,liam:0,mechanic:1,luna:1,bunny:1,zero:2,riot:2,yuki:2,peach:2,scarlet:3};
 const tier=id=>tiers[id]??2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),copy=x=>JSON.parse(JSON.stringify(x));
 // Body-space compound colliders: vehicle corners, head, and the protruding equipment.
 // All lobes share one rigid-body position, mass and angle.
 const profiles={
 ace:[[0,-15,19],[-17,15,17],[17,15,17],[-24,-6,10]],
 ruby:[[0,-17,19],[-18,15,17],[18,15,17],[-24,-8,10]],
 liam:[[0,-15,20],[-17,15,16],[17,15,16],[-25,-7,10]],
 mechanic:[[2,-15,19],[-18,16,18],[18,16,18],[-27,-9,11]],
 scarlet:[[0,-17,21],[-20,15,17],[20,15,17],[-25,-3,12]],
 luna:[[0,-17,20],[-19,15,15],[19,15,15],[-26,-16,10]],
 bunny:[[0,-14,19],[-10,-32,8],[11,-31,8],[-18,16,16],[18,16,16],[-25,-6,9]],
 zero:[[2,-15,20],[-17,16,18],[18,16,18],[-29,-10,9]],
 riot:[[1,-16,20],[-18,16,17],[18,16,17],[-25,-8,13]],
 yuki:[[0,-17,20],[-18,15,16],[18,15,16],[-28,-15,9]],
 peach:[[2,-15,19],[-18,16,18],[18,16,18],[-28,-7,12]]
 };
 const shapes=id=>profiles[id]||[[0,-16,20],[-18,15,17],[18,15,17],[-25,-7,10]];
 function migrate(d,roster){
  if(!Array.isArray(d.craneOwned))d.craneOwned=roster.filter((h,i)=>starters.includes(h.id)||(h.id==='mechanic'&&d.mechanic)||Number(d.xp?.[i])>0||Object.keys(d.loads?.[i]||{}).length>0).map(h=>h.id);
  d.craneOwned=[...new Set([...roster.filter(h=>starters.includes(h.id)).map(h=>h.id),...d.craneOwned])];
  if(d.mechanic&&!d.craneOwned.includes('mechanic'))d.craneOwned.push('mechanic');
  return d;
 }
 const owned=(d,id)=>starters.includes(id)||!!d?.craneOwned?.includes(id)||(id==='mechanic'&&!!d?.mechanic);
 function body(id,serial,x,y,a=0){return {id,serial,x,y,a,vx:0,vy:0,w:0}}
 function points(b){const c=Math.cos(b.a),s=Math.sin(b.a);return shapes(b.id).map(([x,y,r])=>({x:b.x+c*x-s*y,y:b.y+s*x+c*y,r,rx:c*x-s*y,ry:s*x+c*y}))}
 const inv=b=>1/(1+tier(b.id)*.10),ii=b=>inv(b)/700;
 function shift(b,nx,ny,rx,ry,k){
  const m=inv(b),i=ii(b),cross=rx*ny-ry*nx;b.x+=nx*k*m;b.y+=ny*k*m;b.a+=cross*k*i;
 }
 function collide(a,b,pa,pb,contacts){
  const dx=pb.x-pa.x,dy=pb.y-pa.y,d2=dx*dx+dy*dy,r=pa.r+pb.r;if(d2>=r*r)return;
  const d=Math.sqrt(d2)||.0001,nx=d2<1e-8?1:dx/d,ny=d2<1e-8?0:dy/d;
  const ca=pa.rx*ny-pa.ry*nx,cb=pb.rx*ny-pb.ry*nx;
  const den=inv(a)+inv(b)+ca*ca*ii(a)+cb*cb*ii(b),j=Math.max(0,r-d-.35)*.68/den;
  shift(a,-nx,-ny,pa.rx,pa.ry,j);shift(b,nx,ny,pb.rx,pb.ry,j);
  if(contacts)contacts.push({a,b,nx,ny,pa,pb});
 }
 function fixed(b,p,nx,ny,depth){
  if(depth<=0)return;
  const c=p.rx*ny-p.ry*nx,j=Math.max(0,depth-.2)*.85/(inv(b)+c*c*ii(b));
  shift(b,nx,ny,p.rx,p.ry,j);
 }
 function jaws(c){
  if(!c||!c.active)return [];
  const out=[];
  for(const sign of [-1,1]){
   // three steel segments per side, inward-turned tips under irregular contours
   for(const [dx,dy,r] of [[c.gap*.65,-5,7],[c.gap,10,7],[Math.max(4,c.gap-9),26,7]])out.push({x:c.x+sign*dx,y:c.y+dy,r,sign});
  }return out;
 }
 function step(bodies,c=null,chute=false,shake=0,grip=null){
  const prev=bodies.map(b=>[b.x,b.y,b.a]),touch=new Map(),jp=jaws(c);
  for(const b of bodies){b.vx=(b.vx+shake*DT)*.993;b.vy=(b.vy+680*DT)*.998;b.w*=.989;b.x+=b.vx*DT;b.y+=b.vy*DT;b.a+=b.w*DT}
  for(let iter=0;iter<5;iter++){
   for(let i=0;i<bodies.length;i++){
    const a=bodies[i];
    for(let j=i+1;j<bodies.length;j++){
     const b=bodies[j];if(Math.abs(a.x-b.x)>95||Math.abs(a.y-b.y)>100)continue;
     for(const pa of points(a))for(const pb of points(b))collide(a,b,pa,pb);
    }
    for(const p of points(a)){
     // Chute is a real lower-left opening; wall keeps the pile out of it.
     const left=p.y+p.r>332?LEFT:12;
     if(!(chute&&a.x<79))fixed(a,p,1,0,left-(p.x-p.r));
     else fixed(a,p,1,0,8-(p.x-p.r));
     fixed(a,p,-1,0,p.x+p.r-RIGHT);
     if(!(chute&&a.x<77))fixed(a,p,0,-1,p.y+p.r-FLOOR);
     fixed(a,p,0,1,25-(p.y-p.r));
     for(const q of jp){
      const dx=p.x-q.x,dy=p.y-q.y,d=Math.hypot(dx,dy)||.0001,pen=p.r+q.r-d;
      if(pen>0){const nx=dx/d,ny=dy/d;fixed(a,p,nx,ny,pen);
       // Actual two-sided metal contact. Count only inward-facing contact.
       if(q.sign*nx<-.20){const v=touch.get(a.serial)||{l:0,r:0};if(q.sign<0)v.l++;else v.r++;touch.set(a.serial,v)}
      }
     }
    }
   }
   // A limited friction grip arises only after simultaneous opposed jaw contacts.
   // No teleport/weld: correction is capped; an obstructed or unbalanced doll slips.
   if(grip&&c){
    const b=bodies.find(b=>b.serial===grip.serial);
    if(b){
     const tx=c.x+grip.dx,ty=c.y+grip.dy,ex=tx-b.x,ey=ty-b.y;
     const budget=1.5/(1+tier(b.id)*.12);
     b.x+=clamp(ex*.38,-budget,budget);b.y+=clamp(ey*.38,-budget,budget);
     b.a+=clamp((grip.angle-b.a)*.16,-.018,.018);
    }
   }
  }
  for(let i=0;i<bodies.length;i++){
   const b=bodies[i],p=prev[i];
   b.vx=clamp((b.x-p[0])/DT*.93,-520,520);b.vy=clamp((b.y-p[1])/DT*.965,-650,650);b.w=clamp((b.a-p[2])/DT*.89,-11,11);
   if(Math.abs(b.vx)<.08)b.vx=0;if(Math.abs(b.w)<.005)b.w=0;
  }
  return touch;
 }
 function settle(bodies,n=180){for(let i=0;i<n;i++)step(bodies);return bodies}
 function shuffle(a,rng){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 function makeBoard(roster,rng=Math.random,round=1,old=null){
  // Migrate every unclaimed physical prize from old board, rather than refill it.
  let ids=old?.lanes?old.lanes.flat().map(d=>d.id):null;
  if(!ids?.length){ids=roster.map(h=>h.id);const common=ids.filter(id=>tier(id)===0);while(ids.length<20)ids.push(common[Math.floor(rng()*common.length)]||ids[0])}
  ids=shuffle(ids,rng).sort((a,b)=>tier(b)-tier(a));
  const bodies=[];
  for(const [i,id] of ids.entries()){
   // Drop rare bodies first. Subsequent loose bodies settle on their actual surfaces.
   bodies.push(body(id,round+'-'+i,130+rng()*218,65,(rng()-.5)*1.4));
   settle(bodies,90);
  }
  settle(bodies,240);
  return {version:2,round,bodies,kicks:3,attempts:old?.attempts||0,last:null};
 }
 const empty=b=>!b||!b.bodies?.length;
 function valid(b,roster){const ids=new Set(roster.map(h=>h.id));return b?.version===2&&Array.isArray(b.bodies)&&b.bodies.length<=100&&b.bodies.every(d=>ids.has(d.id)&&[d.x,d.y,d.a,d.vx,d.vy,d.w].every(Number.isFinite))&&Number.isInteger(b.kicks)}
 const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*ease(t);
 function simulate(board,command,trace=false){
  const b=copy(board),frames=[],caught=[],startX=clamp(Number(command.x)||240,40,365),depth=clamp(Number(command.depth)||385,100,400);
  const push=(i,c,k=0)=>{if(trace&&i%3===0)frames.push({bodies:b.bodies.map(v=>({id:v.id,serial:v.serial,x:v.x,y:v.y,a:v.a})),claw:{...c},shake:k})};
  if(command.kind==='kick'){
   const sign=command.dir===-1?-1:1;b.kicks--;
   for(let i=0;i<240;i++){
    const a=i<12?sign*2200*Math.sin(i/12*Math.PI):i<25?-sign*700*Math.sin((i-12)/13*Math.PI):0;
    step(b.bodies,null,false,a);push(i,{x:startX,y:57,gap:31},i<30?Math.sin(i*.95)*(1-i/30)*9:0);
   }
   return {board:b,frames,caught};
  }
  let c={active:true,x:startX,y:56,gap:32},phase='down',phaseT=0,contactY=depth,grip=null,gripFrames=0,missed=0,liftX=startX;
  const advance=p=>{phase=p;phaseT=0};
  for(let i=0;i<1100;i++){
   phaseT+=DT;
   if(phase==='down'){
    c.y=Math.min(depth,c.y+180*DT);
    // A motor stops when a jaw physically encounters a packed body. Lower by
    // a few more pixels to get around a protrusion; depth is user adjustable.
    const blocked=b.bodies.some(v=>points(v).some(p=>jaws(c).some(q=>Math.hypot(p.x-q.x,p.y-q.y)<p.r+q.r-2)));
    if(c.y>=depth||blocked&&c.y>95){contactY=Math.min(depth,c.y+19);advance('seat')}
   }else if(phase==='seat'){
    c.y=Math.min(contactY,c.y+65*DT);if(c.y>=contactY)advance('close');
   }else if(phase==='close'){
    c.gap=grip?grip.gap:mix(32,9,phaseT/.55);
    if(phaseT>=.55){advance('lift');liftX=c.x}
   }else if(phase==='lift'){
    c.y=mix(contactY,56,phaseT/1.10);
    if(phaseT>=1.10)advance('carry');
   }else if(phase==='carry'){
    c.x=mix(liftX,43,phaseT/.85);c.y=56;
    if(phaseT>=.85){c.releaseGap=c.gap;advance('release')}
   }else if(phase==='release'){
    c.gap=mix(c.releaseGap||9,32,phaseT/.28);grip=null;
    if(phaseT>=.28)advance('fall');
   }
   const contacts=step(b.bodies,c,phase==='release'||phase==='fall',0,grip);
   if(phase==='close'&&!grip){
    const eligible=b.bodies.filter(v=>{const t=contacts.get(v.serial);return t?.l&&t?.r&&v.y>c.y-14&&v.y<c.y+63});
    eligible.sort((a,b)=>Math.abs(a.x-c.x)-Math.abs(b.x-c.x));
    const v=eligible[0];
    if(v){gripFrames++;if(gripFrames>=2)grip={serial:v.serial,dx:v.x-c.x,dy:v.y-c.y,angle:v.a,gap:c.gap};}
    else gripFrames=0;
   }
   if(grip){const v=b.bodies.find(v=>v.serial===grip.serial);
    if(!v||Math.hypot(c.x+grip.dx-v.x,c.y+grip.dy-v.y)>25||Math.abs(v.a-grip.angle)>1.15){grip=null;missed++}
   }
   if(phase==='fall'||phase==='release'){
    const out=b.bodies.filter(v=>v.x<77&&v.y>449);for(const v of out)caught.push(v.id);
    if(out.length)b.bodies=b.bodies.filter(v=>!out.includes(v));
   }
   push(i,c);
   if(phase==='fall'&&phaseT>2.3)break;
  }
  for(let k=0;k<100;k++){step(b.bodies);push(k,c)}if(trace)frames.push({bodies:b.bodies.map(v=>({id:v.id,serial:v.serial,x:v.x,y:v.y,a:v.a})),claw:{...c},shake:0});
  return {board:b,frames,caught};
 }
 function modify(d,action,arg,roster,rng=Math.random){
  migrate(d,roster);
  if(action==='crane-init'){
   if(valid(d.crane,roster)&&!empty(d.crane))return undefined;
   const old=d.crane;d.crane=makeBoard(roster,rng,(old?.round||0)+1,old?.version===1?old:null);return 0;
  }
  if(!valid(d.crane,roster)||empty(d.crane))return undefined;
  const kick=action==='crane-kick';if(!kick&&action!=='crane-grab')return undefined;
  if(kick?d.crane.kicks<=0:!(d.tickets>0))return undefined;
  const cmd={...arg,kind:kick?'kick':'grab'};
  if(!kick&&(!Number.isFinite(cmd.x)||!Number.isFinite(cmd.depth)))return undefined;
  const r=simulate(d.crane,cmd,false);d.crane=r.board;
  if(!kick){d.tickets--;d.crane.attempts=(d.crane.attempts||0)+1}
  const rewards=[];
  for(const id of r.caught){const i=roster.findIndex(h=>h.id===id),was=owned(d,id);if(!was){d.craneOwned.push(id);if(id==='mechanic')d.mechanic=true}else{d.xp[i]=(d.xp[i]||0)+1;d.badges=(d.badges||0)+1}rewards.push({id,newHero:!was})}
  d.crane.last={kind:cmd.kind,rewards};return 0;
 }
 return {W,H,tier,owned,migrate,makeBoard,valid,empty,points,step,simulate,modify,shapes};
})();