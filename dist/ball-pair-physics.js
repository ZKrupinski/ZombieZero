/* Shared arcade ball-to-ball collision. Deterministic, no renderer or RNG. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ZZBallPairs=api;
})(globalThis,function(){
 'use strict';
 const EPS=1e-7,REST=.96,SPAWN_GRACE=.18;
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 const eligible=b=>!b.held&&b.owner==null&&b.goalMouth==null&&!(b.pairGrace>0);
 // Fast path: a single ball never allocates a map or changes direction.
 function capture(balls,dt){
  for(const b of balls)if(b.pairGrace>0)b.pairGrace=Math.max(0,b.pairGrace-dt);
  if(balls.length<2)return null;
  const starts=new Map();
  for(const b of balls)if(eligible(b))starts.set(b,{x:b.x,y:b.y,trailFirst:b.trail?.[0]});
  return starts;
 }
 function straight(b,p,dt){
  return p&&Math.hypot(b.x-p.x-b.vx*dt,b.y-p.y-b.vy*dt)<1.5;
 }
 function sweep(a,b,pa,pb,dt,r){
  if(!straight(a,pa,dt)||!straight(b,pb,dt))return null;
  const dx=pb.x-pa.x,dy=pb.y-pa.y;
  const mx=(b.x-pb.x)-(a.x-pa.x),my=(b.y-pb.y)-(a.y-pa.y);
  const c=dx*dx+dy*dy-r*r,dot=dx*mx+dy*my,q=mx*mx+my*my;
  if(dot>=0||q<EPS)return null;
  if(c<=0)return {t:0,ax:pa.x,ay:pa.y,bx:pb.x,by:pb.y};
  const disc=dot*dot-q*c;if(disc<0)return null;
  const t=(-dot-Math.sqrt(disc))/q;
  if(t<0||t>1)return null;
  return {t,ax:pa.x+(a.x-pa.x)*t,ay:pa.y+(a.y-pa.y)*t,
   bx:pb.x+(b.x-pb.x)*t,by:pb.y+(b.y-pb.y)*t};
 }
 function restoreMotion(b,nx,ny,maxSpeed){
  const speed=Math.hypot(b.vx,b.vy);
  // Avoid a stopped campaign ball after an almost exact velocity exchange.
  if(speed<1&&b.cruiseFloor>0){b.vx=nx*b.cruiseFloor;b.vy=ny*b.cruiseFloor;return;}
  if(speed>maxSpeed){const k=maxSpeed/speed;b.vx*=k;b.vy*=k;}
 }
 function resolve(balls,starts,dt,radius,bounds,onContact){
  if(!starts||balls.length<2)return 0;
  let impacts=0;
  for(let i=0;i<balls.length;i++){
   const a=balls[i];if(!eligible(a)||!starts.has(a))continue;
   for(let j=i+1;j<balls.length;j++){
    const b=balls[j];if(!eligible(b)||!starts.has(b))continue;
    const ra=radius(a),rb=radius(b),r=ra+rb;
    const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;
    const startA=starts.get(a),startB=starts.get(b),h=sweep(a,b,startA,startB,dt,r);
    if(!h&&d2>=r*r)continue;
    const ax=h?h.ax:a.x,ay=h?h.ay:a.y,bx=h?h.bx:b.x,by=h?h.by:b.y;
    let nx=bx-ax,ny=by-ay,d=Math.hypot(nx,ny);
    if(d>EPS){nx/=d;ny/=d;}else{
     // Exact overlap is only a fallback: use approach direction or a stable axis.
     nx=a.vx-b.vx;ny=a.vy-b.vy;const m=Math.hypot(nx,ny);
     if(m>EPS){nx/=m;ny/=m;}else{nx=1;ny=0;}
    }
    const closing=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
    const pad=Math.max(0,r-d)*.5+.06;
    const maxSpeed=Math.max(Math.hypot(a.vx,a.vy),Math.hypot(b.vx,b.vy),1)*1.05;
    if(closing<-.01){
     const impulse=-(1+REST)*closing*.5;
     a.vx-=impulse*nx;a.vy-=impulse*ny;b.vx+=impulse*nx;b.vy+=impulse*ny;
     restoreMotion(a,-nx,-ny,maxSpeed);restoreMotion(b,nx,ny,maxSpeed);
    }
    const rem=h&&closing<-.01?dt*(1-h.t):0;
    // Stay field-side after correction. Scoring and platform/wall contacts
    // still run through the existing gameplay path on the next substep.
    a.x=clamp(ax-nx*pad+a.vx*rem,bounds.left+ra,bounds.right-ra);
    b.x=clamp(bx+nx*pad+b.vx*rem,bounds.left+rb,bounds.right-rb);
    a.y=clamp(ay-ny*pad+a.vy*rem,bounds.top+ra,bounds.bottom==null?Infinity:bounds.bottom-ra);
    b.y=clamp(by+ny*pad+b.vy*rem,bounds.top+rb,bounds.bottom==null?Infinity:bounds.bottom-rb);
    // In a chain impact, subsequent pairs use overlap only rather than a stale trajectory.
    starts.set(a,null);starts.set(b,null);
    if(closing<-.01){impacts++;onContact?.(a,b,{x:ax+nx*ra,y:ay+ny*ra,ax,ay,bx,by,nx,ny,swept:!!h,startA,startB});}
   }
  }
  return impacts;
 }
 return Object.freeze({capture,resolve,SPAWN_GRACE});
});
