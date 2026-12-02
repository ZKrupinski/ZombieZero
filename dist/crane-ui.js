'use strict';
(()=>{
 const C=window.ZZCrane,G=window.ZZGarage,P=window.ZZProgression;
 if(!C||!G?.craneEnabled?.()||!P)return;
 const dialog=$('radio-dialog'),body=$('radio-body'),note=$('radio-note'),open=$('radio-open');
 const colors=['#8ad6a2','#6ec5ff','#e9a8ff','#ffcf60'],labels=['COMMON','RARE','EPIC','LEGEND'];
 const cache=new Map(),boundsCache=new Map();
 function art(id){
  const row=HEROES.findIndex(h=>h.id===id),h=HEROES[row],src=h?.art?.portrait||({mechanic:'assets/ip/wrench-mid-v261.webp?v=263',scarlet:'assets/ip/scarlet-portrait-v277.webp',luna:'assets/ip/luna-portrait.webp'})[id]||'assets/ip/hero-idle-v55.png';
  if(!cache.has(src)){const img=new Image();img.src=src;cache.set(src,img)}
  return {img:cache.get(src),atlas:src==='assets/ip/hero-idle-v55.png',row};
 }
 let canvas,g,dropBtn,refillBtn,kickBtn,depthInput,tickets,collection,raf=0,lastTime=0,x=240,aim=240,move=0,drag=false,anim=null,loading=false,idleAt=0,settleAt=0,swing={x:240,v:0,tilt:0,w:0};
 const data=()=>P.garage(),board=()=>data().crane,ready=()=>C.valid(board(),HEROES);
 const clamp=n=>Math.max(40,Math.min(365,n));
 function init(){return ready()&&!C.empty(board())||P.garageAction('crane-init',null,0)}
 function hud(){
  const d=data();tickets.textContent=d.tickets||0;collection.textContent=String(board()?.bodies?.length??0);
  const empty=!ready()||C.empty(board());dropBtn.disabled=!!anim||empty||!(d.tickets>0);refillBtn.hidden=!empty||!!anim;refillBtn.disabled=!!anim;kickBtn.disabled=!!anim||empty||!(board()?.kicks>0);kickBtn.textContent='KICK '+(board()?.kicks??0)+' '+((board()?.kicks??0)%2?'◀':'▶');depthInput.disabled=!!anim;
 }
 async function show(){
  if(!['menu','over'].includes(mode)||loading||dialog.open)return;
  loading=true;open.disabled=true;
  try{
   await Promise.all(HEROES.map(async hero=>{
    const {img,atlas,row}=art(hero.id);
    if(!img.complete||!img.naturalWidth)await img.decode();
    if(!img.naturalWidth)throw Error('Character art unavailable: '+hero.id);
    const b=spriteBounds(hero.id,img,atlas,row),c=document.createElement('canvas');c.width=c.height=C.MASK;
    const q=c.getContext('2d',{willReadFrequently:true}),scale=C.ART/Math.max(b.w,b.h),dw=b.w*scale,dh=b.h*scale;
    q.imageSmoothingEnabled=true;q.imageSmoothingQuality='high';
    q.drawImage(img,b.x,b.y,b.w,b.h,(C.MASK-dw)/2,(C.MASK-dh)/2,dw,dh);
    const rgba=q.getImageData(0,0,C.MASK,C.MASK).data,alpha=new Uint8Array(C.MASK*C.MASK);
    for(let i=0;i<alpha.length;i++)alpha[i]=rgba[i*4+3];
    C.registerMask(hero.id,alpha);
   }));
   if(!C.masksReady(HEROES))throw Error('Silhouette preparation incomplete');
  }catch(e){console.error(e);note.textContent='인형 실루엣 로딩 실패. 다시 열어주세요.';if(!dialog.open)dialog.showModal();$('radio-close').onclick=()=>dialog.close();return;}
  finally{loading=false;open.disabled=false;}
  if(!['menu','over'].includes(mode))return;
  init();
  body.innerHTML='<section class="claw-wallet"><span>뽑기코인 <b id="claw-tickets"></b></span><span>BOARD LEFT <b id="claw-owned"></b></span></section><div class="claw-cabinet"><canvas id="claw-canvas" width="400" height="480" aria-label="인형뽑기 기계, 좌우로 드래그하여 집게 이동" tabindex="0"></canvas></div><div class="claw-control"><button id="claw-left" aria-label="왼쪽 이동">◀</button><button id="claw-drop">DROP</button><button id="claw-right" aria-label="오른쪽 이동">▶</button></div><div class="claw-extra"><label for="claw-depth"><span>DEPTH</span><input id="claw-depth" type="range" min="100" max="400" value="385" step="5" aria-label="집게 하강 깊이"></label><button id="claw-kick">KICK</button></div><button id="claw-refill" hidden>REFILL MACHINE</button><p class="claw-guide">좌우 드래그 · DEPTH로 깊이 설정 · DROP<br>양쪽 집게발이 따로 닫힙니다. 주변 인형에 막히지 않게 조준하세요.</p><p class="claw-guide">KICK: 기계 흔들기 (판당 3회) · 첫 클리어로 뽑기코인 획득</p>';
  canvas=$('claw-canvas');g=canvas.getContext('2d');dropBtn=$('claw-drop');refillBtn=$('claw-refill');tickets=$('claw-tickets');collection=$('claw-owned');kickBtn=$('claw-kick');depthInput=$('claw-depth');
  x=aim=240;swing={x:240,v:0,tilt:0,w:0};move=0;anim=null;lastTime=0;drag=false;idleAt=performance.now()+14000;settleAt=performance.now()+100;
  note.textContent=ready()?'AIM FOR THE TOP DOLL':'뽑기판을 저장하지 못했습니다.';
  for(const h of HEROES)art(h.id);
  function point(e){idleAt=performance.now()+14000;const r=canvas.getBoundingClientRect();x=clamp((e.clientX-r.left)*400/r.width)}
  canvas.addEventListener('pointerdown',e=>{if(anim)return;drag=true;canvas.setPointerCapture?.(e.pointerId);point(e);e.preventDefault()});
  canvas.addEventListener('pointermove',e=>{if(drag&&!anim)point(e)});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{drag=false});
  for(const [id,dir] of [['claw-left',-1],['claw-right',1]]){
   const b=$(id);b.addEventListener('pointerdown',e=>{if(anim)return;idleAt=performance.now()+14000;move=dir;x=clamp(x+dir*8);b.setPointerCapture?.(e.pointerId)});
   for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>{move=0});
   b.onclick=e=>{if(e.detail===0&&!anim)x=clamp(x+dir*12)};
  }
  dropBtn.onclick=drop;kickBtn.onclick=()=>execute('crane-kick',{kind:'kick',x:aim,dir:(board()?.kicks??0)%2?-1:1});refillBtn.onclick=()=>{if(anim)return;note.textContent=init()?'NEW PILE':'저장 실패';hud()};
  dialog.showModal();dialog.scrollTop=0;hud();canvas.focus();cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
 }
 function execute(action,command){
  if(anim||!ready()||C.empty(board()))return;
  if(action!=='crane-settle'&&action!=='crane-wiggle'&&(action==='crane-kick'?board().kicks<=0:!(data().tickets>0)))return;
  const trace=C.simulate(board(),command,true);
  if(!P.garageAction(action,command,0)){note.textContent='저장 실패 — 뽑기코인은 사용되지 않았습니다.';return}
  anim={t:0,frames:trace.frames,result:board().last};move=0;drag=false;note.textContent=command.kind==='settle'?'SETTLING...':command.kind==='wiggle'?'ALIVE!':command.kind==='kick'?'SHAKE!':'GRABBING...';hud();
 }
 function drop(){if(anim||!ready()||C.empty(board()))return;const p=C.suspendedPose(swing);execute('crane-grab',{kind:'grab',x:p.x,rail:x,pivotX:swing.x,swingV:swing.v,swingW:swing.w,tilt:swing.tilt,depth:Number(depthInput.value)})}
 function rect(x,y,w,h,r,color){g.fillStyle=color;g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);g.fill()}
 function poly(points,color){g.fillStyle=color;g.beginPath();g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);g.closePath();g.fill()}
 function spriteBounds(id,img,atlas,row){
  if(boundsCache.has(id))return boundsCache.get(id);
  const sx=0,sy=atlas?row*192:0,sw=atlas?192:img.naturalWidth,sh=atlas?192:img.naturalHeight;
  let result={x:sx,y:sy,w:sw,h:sh};
  try{
   const c=document.createElement('canvas');c.width=sw;c.height=sh;
   const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(img,sx,sy,sw,sh,0,0,sw,sh);
   const p=q.getImageData(0,0,sw,sh).data;let l=sw,r=-1,t=sh,b=-1;
   for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){if(p[(y*sw+x)*4+3]>=100){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}}
   if(r>=l&&b>=t){l=Math.max(0,l-1);t=Math.max(0,t-1);r=Math.min(sw-1,r+1);b=Math.min(sh-1,b+1);result={x:sx+l,y:sy+t,w:r-l+1,h:b-t+1}}
  }catch{}
  boundsCache.set(id,result);return result;
 }
 function doll(d,p,top=false){
  const {img,atlas,row}=art(d.id),s=C.ART;g.save();g.translate(p.x,p.y);g.rotate(d.a||0);
  if(img.complete&&img.naturalWidth){
   const b=spriteBounds(d.id,img,atlas,row),scale=s/Math.max(b.w,b.h),dw=b.w*scale,dh=b.h*scale;
   // Keep original painted silhouette; normalized visible bounds remove unequal transparent padding.
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
   g.shadowColor='rgba(4,12,19,.42)';g.shadowBlur=3;g.shadowOffsetY=2;
   g.drawImage(img,b.x,b.y,b.w,b.h,-dw/2,-dh/2,dw,dh);
  }else{rect(-31,-26,62,52,8,'#33465f');g.fillStyle='#b9cce0';g.font='bold 10px Arial';g.textAlign='center';g.fillText(d.id.toUpperCase(),0,4)}
  g.restore();
 }
 function claw(c){
  const {x:cx,y:cy}=c;
  const rail=c.rail??cx,angle=c.tilt||0,slack=c.slack||0;
  const end=C.attachment(c),ex=end.x,ey=end.y,dx=ex-rail,bend=Math.max(-9,Math.min(9,dx*.20))+Math.sign(angle||dx)*Math.min(15,slack*.65);
  g.strokeStyle='#a8c0cc';g.lineWidth=2.5;g.beginPath();g.moveTo(rail,29);
  g.bezierCurveTo(rail-bend*.35,29+(ey-29)*.32,ex+bend,29+(ey-29)*.75,ex,ey);g.stroke();
  rect(rail-9,25,18,8,3,'#668396');
  // Each jaw is one rigid curved piece, with no mid-finger hinges.
  for(const sign of [-1,1]){
   const f=C.finger(c,sign),left=[],right=[];
   for(let i=0;i<f.length;i++){
    const a=f[Math.max(0,i-1)],b=f[Math.min(f.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
    left.push([f[i].x+nx*f[i].r,f[i].y+ny*f[i].r]);right.push([f[i].x-nx*f[i].r,f[i].y-ny*f[i].r]);
   }
   const p=f.at(-1),q=f.at(-2),len=Math.hypot(p.x-q.x,p.y-q.y)||1;
   const tip=[p.x+(p.x-q.x)/len*p.r,p.y+(p.y-q.y)/len*p.r];
   const metal=g.createLinearGradient(cx-36,cy,cx+36,cy+42);metal.addColorStop(0,'#70889c');metal.addColorStop(.4,'#e5f1f7');metal.addColorStop(.65,'#b1c9d8');metal.addColorStop(1,'#5d778c');
   poly([...left,tip,...right.reverse()],metal);
   g.strokeStyle='#e8f4f8';g.lineWidth=1.3;g.beginPath();g.moveTo(f[0].x,f[0].y);for(const v of f.slice(1))g.lineTo(v.x,v.y);g.stroke();
  }
  g.save();g.translate(cx,cy);g.rotate(angle);rect(-15,-17,30,20,5,'#506678');rect(-11,-15,22,6,2,'#d5e5ec');g.restore();
 }
 function draw(){
  g.clearRect(0,0,400,480);
  const frame=anim?.frames[Math.min(anim.frames.length-1,Math.floor(anim.t*40))];
  const bodies=frame?.bodies||board()?.bodies||[],c=frame?.claw||{...C.suspendedPose(swing),rail:x,gap:C.CLOSED_GAP};
  g.save();g.translate(frame?.shake||0,0);
  const bg=g.createLinearGradient(0,0,0,480);bg.addColorStop(0,'#122b42');bg.addColorStop(.7,'#356477');bg.addColorStop(1,'#0c1828');g.fillStyle=bg;g.fillRect(0,0,400,480);
  poly([[9,35],[26,53],[26,414],[9,436]],'#14283d');poly([[391,35],[375,53],[375,414],[391,436]],'#14283d');
  rect(12,13,376,17,5,'#526d83');rect(20,17,360,4,2,'#91e4f2');
  // A real open prize chute is separated from the bed by a short wall.
  rect(9,332,78,121,4,'#080f19');rect(82,332,7,82,2,'#a6becb');rect(89,414,302,13,3,'#647e91');
  g.fillStyle='#a7c6db';g.font='bold 10px Arial';g.textAlign='center';g.fillText('PRIZE',46,444);
  const target=!anim?C.aimTarget(board(),c.x,Number(depthInput.value)):null;
  if(!anim){g.save();g.setLineDash([3,7]);g.strokeStyle=target?'#ffe48eaa':'#c4f1ff65';g.beginPath();g.moveTo(c.x,c.y+44);g.lineTo(c.x,target?target.y:Number(depthInput.value)+25);g.stroke();g.restore();}
  // Physical world poses: no row, lane or target-snap rendering.
  for(const d of [...bodies].sort((a,b)=>b.y-a.y))doll(d,d,false);
  for(const d of bodies.filter(v=>v.acting)){g.save();g.strokeStyle='#ffe08a';g.lineWidth=2;for(const sign of [-1,1]){g.beginPath();g.moveTo(d.x+sign*43,d.y-13);g.lineTo(d.x+sign*49,d.y-19);g.moveTo(d.x+sign*44,d.y+1);g.lineTo(d.x+sign*51,d.y-3);g.stroke()}g.restore()}
  if(target){g.save();g.strokeStyle='#ffe48e';g.lineWidth=2;g.beginPath();g.arc(c.x,target.y,6,0,Math.PI*2);g.stroke();g.restore();}
  claw(c);
  poly([[15,37],[24,37],[107,411],[91,411]],'#b8ebff0b');g.strokeStyle='#a0bfcd';g.lineWidth=2;g.strokeRect(5,5,390,470);
  g.restore();
  if(anim&&anim.t*40>=anim.frames.length){
   const r=anim.result;if(r?.kind==='grab'){x=aim=43;swing={x:43,v:0,tilt:0,w:0};}anim=null;
   const rewards=r?.rewards||[];
   const names=rewards.map(v=>(HEROES.find(h=>h.id===v.id)?.name||v.id)+(v.newHero?' NEW':' +1')).join(' · ');
   idleAt=performance.now()+14000+(board()?.stirs||0)%4*2000;settleAt=performance.now()+150;
   note.textContent=r?.kind==='settle'?'AIM FOR THE TOP DOLL':r?.kind==='wiggle'?'IT MOVED! — 인형이 움직였습니다.':r?.kind==='kick'?'REARRANGED — 다시 조준하세요.':rewards.length?(r.gripMode==='hook'?'HOOK GET — ':'GET — ')+names:r?.struggled?'ESCAPED! — 인형이 버둥거려 빠져나갔습니다.':r?.dropped?'SLIPPED! — 떨어진 위치에 다시 쌓였습니다.':'MISS — 집게가 미끄러지거나 인형에 걸렸습니다.';
   if(rewards.length){renderHeroes();window.ZZProgressionSound?.()}hud();
  }
 }
 function tick(now){if(!dialog.open||!g)return;const dt=lastTime?Math.min(.05,(now-lastTime)/1000):0;lastTime=now;if(anim)anim.t+=dt;else{x=clamp(x+move*205*dt);C.pendulum(swing,x,dt);aim=C.suspendedPose(swing).x;if(move||drag||Math.abs(swing.v)>8||Math.abs(swing.w)>.15)idleAt=now+14000;if(!move&&!drag&&Math.abs(swing.v)<8&&Math.abs(swing.w)<.15&&now>=settleAt&&ready()&&!C.empty(board())){settleAt=now+1800;if(C.unsupported(board().bodies).length)execute('crane-settle',{kind:'settle',x:aim})}if(!anim&&!move&&!drag&&now>=idleAt&&ready()&&!C.empty(board())){idleAt=now+20000;execute('crane-wiggle',{kind:'wiggle',x:aim})}}draw();raf=requestAnimationFrame(tick)}
 open.onclick=show;$('radio-close').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{cancelAnimationFrame(raf);anim=null;move=0;drag=false;g=null;renderHeroes()});
 dialog.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();e.stopPropagation();if(!anim)move=e.code==='ArrowLeft'?-1:1}if(e.code==='Space'&&e.target===canvas){e.preventDefault();e.stopPropagation();drop()}});
 dialog.addEventListener('keyup',e=>{if(['ArrowLeft','ArrowRight'].includes(e.code)){move=0;e.stopPropagation()}});
 window.addEventListener('blur',()=>{move=0;drag=false});
})();