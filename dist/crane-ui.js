'use strict';
(()=>{
 const C=window.ZZCrane,G=window.ZZGarage,P=window.ZZProgression;
 if(!C||!G?.craneEnabled?.()||!P)return;
 const dialog=$('radio-dialog'),body=$('radio-body'),note=$('radio-note'),open=$('radio-open');
 const colors=['#8ad6a2','#6ec5ff','#e9a8ff','#ffcf60'],labels=['COMMON','RARE','EPIC','LEGEND'];
 const cache=new Map();
 function art(id){
  const row=HEROES.findIndex(h=>h.id===id),h=HEROES[row],src=h?.art?.portrait||({mechanic:'assets/ip/wrench-mid-v261.webp?v=263',scarlet:'assets/ip/scarlet-portrait-v277.webp',luna:'assets/ip/luna-portrait.webp'})[id]||'assets/ip/hero-idle-v55.png';
  if(!cache.has(src)){const img=new Image();img.src=src;cache.set(src,img)}
  return {img:cache.get(src),atlas:src==='assets/ip/hero-idle-v55.png',row};
 }
 let canvas,g,dropBtn,refillBtn,tickets,collection,raf=0,lastTime=0,x=200,aim=200,move=0,drag=false,anim=null;
 const data=()=>P.garage(),board=()=>data().crane,ready=()=>C.valid(board(),HEROES);
 const clamp=n=>Math.max(28,Math.min(372,n));
 function init(){return ready()&&!C.empty(board())||P.garageAction('crane-init',null,0)}
 function hud(){
  const d=data();tickets.textContent=d.tickets||0;collection.textContent=HEROES.filter((h,i)=>G.isOwned(i,d)).length+'/'+HEROES.length;
  const empty=!ready()||C.empty(board());dropBtn.disabled=!!anim||empty||!(d.tickets>0);refillBtn.hidden=!empty||!!anim;refillBtn.disabled=!!anim;
 }
 function show(){
  if(!['menu','over'].includes(mode))return;
  init();
  body.innerHTML='<section class="claw-wallet"><span>TICKETS <b id="claw-tickets"></b></span><span>COLLECTION <b id="claw-owned"></b></span></section><div class="claw-cabinet"><canvas id="claw-canvas" width="400" height="480" aria-label="인형뽑기 기계, 좌우로 드래그하여 집게 이동" tabindex="0"></canvas></div><div class="claw-control"><button id="claw-left" aria-label="왼쪽 이동">◀</button><button id="claw-drop">DROP</button><button id="claw-right" aria-label="오른쪽 이동">▶</button></div><button id="claw-refill" hidden>REFILL MACHINE</button><p class="claw-guide">좌우 드래그로 조준 · DROP으로 잡기<br>위 인형을 먼저 제거해야 아래 희귀 인형에 접근할 수 있습니다.</p><p class="claw-guide">스테이지 첫 클리어로 뽑기권 획득 · 중복 인형은 숙련 +1, 너트 +1</p>';
  canvas=$('claw-canvas');g=canvas.getContext('2d');dropBtn=$('claw-drop');refillBtn=$('claw-refill');tickets=$('claw-tickets');collection=$('claw-owned');
  x=aim=200;move=0;anim=null;lastTime=0;drag=false;
  note.textContent=ready()?'AIM FOR THE TOP DOLL':'뽑기판을 저장하지 못했습니다.';
  for(const h of HEROES)art(h.id);
  function point(e){const r=canvas.getBoundingClientRect();x=clamp((e.clientX-r.left)*400/r.width)}
  canvas.addEventListener('pointerdown',e=>{if(anim)return;drag=true;canvas.setPointerCapture?.(e.pointerId);point(e);e.preventDefault()});
  canvas.addEventListener('pointermove',e=>{if(drag&&!anim)point(e)});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{drag=false});
  for(const [id,dir] of [['claw-left',-1],['claw-right',1]]){
   const b=$(id);b.addEventListener('pointerdown',e=>{if(anim)return;move=dir;x=clamp(x+dir*8);b.setPointerCapture?.(e.pointerId)});
   for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>{move=0});
   b.onclick=e=>{if(e.detail===0&&!anim)x=clamp(x+dir*12)};
  }
  dropBtn.onclick=drop;refillBtn.onclick=()=>{if(anim)return;note.textContent=init()?'NEW PILE':'저장 실패';hud()};
  dialog.showModal();dialog.scrollTop=0;hud();canvas.focus();cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
 }
 function drop(){
  if(anim||!ready()||C.empty(board())||!(data().tickets>0))return;
  const before=JSON.parse(JSON.stringify(board())),at=aim;
  if(!P.garageAction('crane-grab',at,0)){note.textContent='저장 실패 — 뽑기권은 사용되지 않았습니다.';return}
  anim={t:0,at,before,result:board().last};move=0;drag=false;note.textContent='GRABBING...';hud();
 }
 function rect(x,y,w,h,r,color){g.fillStyle=color;g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);g.fill()}
 function poly(points,color){g.fillStyle=color;g.beginPath();g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);g.closePath();g.fill()}
 function doll(d,p,top=false){
  const {img,atlas,row}=art(d.id),s=91;g.save();g.translate(p.x,p.y);g.rotate(d.angle||0);
  if(img.complete&&img.naturalWidth){if(atlas)g.drawImage(img,0,row*192,192,192,-s/2,-s/2,s,s);else g.drawImage(img,-s/2,-s/2,s,s)}
  else{rect(-31,-26,62,52,8,'#33465f');g.fillStyle='#b9cce0';g.font='bold 10px Arial';g.textAlign='center';g.fillText(d.id.toUpperCase(),0,4)}
  g.restore();
  if(top){g.fillStyle=colors[C.tier(d.id)];g.beginPath();g.arc(p.x,p.y+40,3.5,0,Math.PI*2);g.fill()}
 }
 function claw(cx,cy,closed){
  g.strokeStyle='#abc9d4';g.lineWidth=3;g.beginPath();g.moveTo(cx,29);g.lineTo(cx,cy-16);g.stroke();
  rect(cx-15,cy-20,30,22,5,'#879caf');rect(cx-11,cy-18,22,6,3,'#d8eff5');g.lineWidth=5;g.strokeStyle='#d6e8f0';g.lineJoin='round';g.lineCap='round';
  for(const dir of [-1,1]){g.beginPath();g.moveTo(cx+dir*7,cy-1);g.lineTo(cx+dir*(closed?10:25),cy+14);g.lineTo(cx+dir*(closed?8:18),cy+31);g.stroke()}
  g.strokeStyle='#7790a5';g.lineWidth=4;g.beginPath();g.moveTo(cx,cy+1);g.lineTo(cx,cy+23);g.stroke();
 }
 const mix=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t)),ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 function draw(){
  g.clearRect(0,0,400,480);const bg=g.createLinearGradient(0,0,0,480);bg.addColorStop(0,'#17283e');bg.addColorStop(.7,'#274459');bg.addColorStop(1,'#111b2c');g.fillStyle=bg;g.fillRect(0,0,400,480);
  poly([[11,35],[39,55],[39,407],[11,434]],'#132335');poly([[389,35],[361,55],[361,407],[389,434]],'#132335');
  rect(12,13,376,17,5,'#526d83');rect(20,17,360,4,2,'#91e4f2');g.strokeStyle='#476578';g.lineWidth=1;
  for(let i=0;i<5;i++){const px=52+i*74;g.beginPath();g.moveTo(px,49);g.lineTo(px,407);g.stroke()}
  const b=anim&&anim.t<1.05?anim.before:board();
  if(b?.lanes){const max=Math.max(0,...b.lanes.map(l=>l.length));for(let level=0;level<max;level++)for(let lane=0;lane<5;lane++){const d=b.lanes[lane][level];if(d)doll(d,C.position(d,lane,level),level===b.lanes[lane].length-1)}}
  rect(12,426,376,42,6,'#0c1523');rect(20,431,106,31,5,'#02070c');g.fillStyle='#a7c6db';g.font='bold 10px Arial';g.textAlign='center';g.fillText('PRIZE OUT',73,450);
  for(let i=0;i<4;i++){g.fillStyle=colors[i];g.fillRect(139+i*60,438,8,8);g.font='bold 8px Arial';g.textAlign='left';g.fillText(labels[i],150+i*60,445)}
  let cx=aim,cy=52,closed=false;
  if(anim){
   const {t,at,result}=anim,target=result.target,contact=target?target.y-28:407;cx=at;
   if(t<.8)cy=mix(52,contact,ease(t/.8));
   else if(t<1.05){cy=contact;closed=true}
   else if(t<1.85){cy=mix(contact,52,ease((t-1.05)/.8));closed=true}
   else if(t<2.35){cx=mix(at,73,ease((t-1.85)/.5));closed=true}
   else{cx=73;closed=false}
   if(result.caught&&t>=1.05){const d={...target,angle:0};if(t<2.35)doll(d,{x:cx,y:cy+28});else if(t<2.75)doll(d,{x:73,y:mix(80,450,ease((t-2.35)/.4))})}
  }else{g.save();g.setLineDash([3,7]);g.strokeStyle='#c4f1ff85';g.beginPath();g.moveTo(cx,83);g.lineTo(cx,409);g.stroke();g.restore()}
  claw(cx,cy,closed);poly([[15,37],[24,37],[107,411],[91,411]],'#b8ebff0b');g.strokeStyle='#a0bfcd';g.lineWidth=2;g.strokeRect(5,5,390,470);
  if(anim&&anim.t>=2.8){const r=anim.result;anim=null;const name=HEROES.find(h=>h.id===r.caught)?.name||r.caught;note.textContent=!r.caught?'MISS — 인형 중앙에 맞춰 보세요.':r.newHero?'NEW SURVIVOR — '+name+' 합류!':'GET — '+name+' · 숙련 +1 / 너트 +1';if(r.caught){renderHeroes();window.ZZProgressionSound?.()}hud()}
 }
 function tick(now){if(!dialog.open||!g)return;const dt=lastTime?Math.min(.05,(now-lastTime)/1000):0;lastTime=now;if(anim)anim.t+=dt;else{x=clamp(x+move*205*dt);aim=clamp(x+Math.sin(now*.0045)*10)}draw();raf=requestAnimationFrame(tick)}
 open.onclick=show;$('radio-close').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{cancelAnimationFrame(raf);anim=null;move=0;drag=false;g=null;renderHeroes()});
 dialog.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();e.stopPropagation();if(!anim)move=e.code==='ArrowLeft'?-1:1}if(e.code==='Space'&&e.target===canvas){e.preventDefault();e.stopPropagation();drop()}});
 dialog.addEventListener('keyup',e=>{if(['ArrowLeft','ArrowRight'].includes(e.code)){move=0;e.stopPropagation()}});
 window.addEventListener('blur',()=>{move=0;drag=false});
})();