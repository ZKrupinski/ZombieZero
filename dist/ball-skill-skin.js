/* Shared Campaign/Soccer bitmap-masked skill emission. No exterior outlines. */
(()=>{'use strict';
 const skillBallTintCache=new WeakMap();
const STOPS=[
 null,
 ['#fff15b','#ff8610','#c90009'],
 ['#c0ffff','#00b8ff','#1824be'],
 ['#dbcaff','#7130cb','#ff087d'],
 ['#964200','#ffb409','#ffff94'],
 ['#fffba0','#ffb000','#ac0b00'],
 ['#fff9a6','#17dbbe','#152da6'],
 ['#fff791','#ff5423','#5616af']
];
 function rampFor(s){
  if(!s)return null;
  const has=k=>s[k]||s.skill===k;
  const stops=STOPS[(has('fire')?1:0)|(has('pierce')?2:0)|(has('power')?4:0)];
  return stops?{stops}:null;
 }
function frame(img,sx,sy,sw,sh,ramp){
 const [rim,,tint]=ramp.stops;
 const key=[sx,sy,sw,sh,...ramp.stops].join(',');
 let frames=skillBallTintCache.get(img);if(!frames){frames=new Map();skillBallTintCache.set(img,frames)}
 let canvas=frames.get(key);
 if(!canvas){
  canvas=document.createElement('canvas');canvas.width=Math.ceil(sw);canvas.height=Math.ceil(sh);
  const ctx=canvas.getContext('2d');if(!ctx||typeof ctx.drawImage!=='function'||typeof ctx.createRadialGradient!=='function')return false;
  const w=canvas.width,h=canvas.height;
  // v449: cached emission only, clipped to the bitmap silhouette.
  // Use the bright mid-ramp as well as the saturated head color; a dark
  // blue/red head is a light source here, never a replacement for base RGB.
  const mid=ramp.stops[1];
  // v450: radial gradients extend their final stop outside the radius.
  // A nonzero final alpha plus fillRect exposed rotating square atlas padding.
  // Bake a feathered circular support AND the original sprite alpha once.
  const cx=w*.5,cy=h*.5,rr=Math.min(w,h)*.48;
  const grad=ctx.createRadialGradient(cx,cy,0,cx,cy,rr);
  if(!grad||typeof grad.addColorStop!=='function')return false;
  grad.addColorStop(0,mid+'78');grad.addColorStop(.48,tint+'68');grad.addColorStop(.78,mid+'48');grad.addColorStop(.88,rim+'25');grad.addColorStop(1,rim+'00');
  ctx.fillStyle=grad;ctx.beginPath();ctx.arc(cx,cy,rr,0,Math.PI*2);ctx.fill();
  ctx.globalCompositeOperation='destination-in';ctx.drawImage(img,sx,sy,sw,sh,0,0,w,h);
  ctx.globalCompositeOperation='source-over';
  frames.set(key,canvas);
 }
 return canvas;
}

 globalThis.ZZBallSkin=Object.freeze({frame,rampFor});
})();
