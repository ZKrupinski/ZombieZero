/* Shared ZombieZero collectible presentation. No gameplay state or position history. */
(function(root){
 'use strict';
 const LIFE=.37,MAX_BIRTHS=8,TAU=Math.PI*2,GLOW_TILE=80,glows=new Map();
 const clamp01=x=>Math.max(0,Math.min(1,x));
 const rays=[[.86,-.51],[.51,.86],[-.86,.51],[-.51,-.86]];
 function glowTile(color){
  let tile=glows.get(color);if(tile)return tile;
  tile=document.createElement('canvas');tile.width=tile.height=GLOW_TILE;
  const ctx=tile.getContext('2d'),r=GLOW_TILE/2;
  const fade=ctx.createRadialGradient(r,r,0,r,r,r);
  fade.addColorStop(0,color);fade.addColorStop(.31,color+'bc');
  fade.addColorStop(.64,color+'48');fade.addColorStop(1,color+'00');
  ctx.fillStyle=fade;ctx.fillRect(0,0,GLOW_TILE,GLOW_TILE);
  glows.set(color,tile);return tile;
 }
 function halo(ctx,x,y,size,color,time,seed=0){
  // A soft local pulse only; one cached bitmap, without additive icon haze.
  const pulse=.5+.5*Math.cos(time*TAU*1.7+seed),r=size*(.70+.065*pulse);
  ctx.save();
  ctx.globalAlpha*=.22+.34*pulse;
  ctx.drawImage(glowTile(color),x-r,y-r,r*2,r*2);
  ctx.restore();
 }
 function burst(ctx,x,y,size,color,u,full){
  const swell=1-(1-u)*(1-u),fade=(1-u)*(1-u),r=size*(.19+.66*swell);
  ctx.save();ctx.translate(x,y);
  const alpha=ctx.globalAlpha;
  const glow=size*(.44+.43*swell);
  ctx.globalAlpha=alpha*.72*fade;
  ctx.drawImage(glowTile(color),-glow,-glow,glow*2,glow*2);
  ctx.globalAlpha=alpha*.87*fade;ctx.lineWidth=Math.max(1.2,2.5-1.5*u);
  ctx.strokeStyle=color;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();
  if(full){
   const tip=3.8-2.0*u,dist=size*(.32+.79*swell);
   ctx.globalAlpha=alpha*.93*fade;ctx.fillStyle='#fff5d9';ctx.beginPath();
   for(const [dx,dy] of rays){
    const sx=dx*dist,sy=dy*dist;
    ctx.moveTo(sx,sy-tip*1.45);ctx.lineTo(sx+tip,sy);
    ctx.lineTo(sx,sy+tip*1.45);ctx.lineTo(sx-tip,sy);ctx.closePath();
   }
   ctx.fill();
  }
  ctx.restore();
 }
 function createBirths(){
  const entries=[];
  return {
   add(x,y,size,color,time){
    if(entries.length===MAX_BIRTHS)entries.shift();
    entries.push({x,y,size,color,time});
   },
   clear(){entries.length=0;},
   paint(ctx,time,full=true){
    let count=0;
    for(const e of entries){
     const age=time-e.time;
     if(age>=LIFE)continue;
     entries[count++]=e;
     burst(ctx,e.x,e.y,e.size,e.color,clamp01(age/LIFE),full);
    }
    entries.length=count;
   }
  };
 }
 root.ZZItemDropFX=Object.freeze({halo,createBirths});
})(globalThis);
