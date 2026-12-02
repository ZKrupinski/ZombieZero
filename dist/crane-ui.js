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
 let canvas,g,dropBtn,refillBtn,kickBtn,depthInput,tickets,collection,raf=0,lastTime=0,x=240,aim=240,move=0,drag=false,anim=null;
 const data=()=>P.garage(),board=()=>data().crane,ready=()=>C.valid(board(),HEROES);
 const clamp=n=>Math.max(40,Math.min(365,n));
 function init(){return ready()&&!C.empty(board())||P.garageAction('crane-init',null,0)}
 function hud(){
  const d=data();tickets.textContent=d.tickets||0;collection.textContent=HEROES.filter((h,i)=>G.isOwned(i,d)).length+'/'+HEROES.length;
  const empty=!ready()||C.empty(board());dropBtn.disabled=!!anim||empty||!(d.tickets>0);refillBtn.hidden=!empty||!!anim;refillBtn.disabled=!!anim;kickBtn.disabled=!!anim||empty||!(board()?.kicks>0);kickBtn.textContent='KICK '+(board()?.kicks??0);depthInput.disabled=!!anim;
 }
 function show(){
  if(!['menu','over'].includes(mode))return;
  init();
  body.innerHTML='<section class="claw-wallet"><span>뽑기코인 <b id="claw-tickets"></b></span><span>COLLECTION <b id="claw-owned"></b></span></section><div class="claw-cabinet"><canvas id="claw-canvas" width="400" height="480" aria-label="인형뽑기 기계, 좌우로 드래그하여 집게 이동" tabindex="0"></canvas></div><div class="claw-control"><button id="claw-left" aria-label="왼쪽 이동">◀</button><button id="claw-drop">DROP</button><button id="claw-right" aria-label="오른쪽 이동">▶</button></div><div class="claw-extra"><label for="claw-depth">DEPTH <input id="claw-depth" type="range" min="100" max="400" value="385" step="5" aria-label="집게 하강 깊이"></label><button id="claw-kick">KICK</button></div><button id="claw-refill" hidden>REFILL MACHINE</button><p class="claw-guide">좌우 드래그 · DEPTH로 최대 하강 조절 · DROP<br>돌출된 무기나 바퀴를 이용해 잡고, 미끄러지면 다시 조준하세요.</p><p class="claw-guide">KICK: 기계 흔들기 (판당 3회) · 첫 클리어로 뽑기코인 획득</p>';
  canvas=$('claw-canvas');g=canvas.getContext('2d');dropBtn=$('claw-drop');refillBtn=$('claw-refill');tickets=$('claw-tickets');collection=$('claw-owned');kickBtn=$('claw-kick');depthInput=$('claw-depth');
  x=aim=240;move=0;anim=null;lastTime=0;drag=false;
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
  dropBtn.onclick=drop;kickBtn.onclick=()=>execute('crane-kick',{kind:'kick',x:aim,dir:aim<240?1:-1});refillBtn.onclick=()=>{if(anim)return;note.textContent=init()?'NEW PILE':'저장 실패';hud()};
  dialog.showModal();dialog.scrollTop=0;hud();canvas.focus();cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
 }
 function execute(action,command){
  if(anim||!ready()||C.empty(board()))return;
  if(action==='crane-kick'?board().kicks<=0:!(data().tickets>0))return;
  const trace=C.simulate(board(),command,true);
  if(!P.garageAction(action,command,0)){note.textContent='저장 실패 — 뽑기코인은 사용되지 않았습니다.';return}
  anim={t:0,frames:trace.frames,result:board().last};move=0;drag=false;note.textContent=command.kind==='kick'?'SHAKE!':'GRABBING...';hud();
 }
 function drop(){execute('crane-grab',{kind:'grab',x:aim,depth:Number(depthInput.value)})}
 function rect(x,y,w,h,r,color){g.fillStyle=color;g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h);g.fill()}
 function poly(points,color){g.fillStyle=color;g.beginPath();g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);g.closePath();g.fill()}
 function doll(d,p,top=false){
  const {img,atlas,row}=art(d.id),s=86;g.save();g.translate(p.x,p.y);g.rotate(d.a||0);
  if(img.complete&&img.naturalWidth){if(atlas)g.drawImage(img,0,row*192,192,192,-s/2,-s/2,s,s);else g.drawImage(img,-s/2,-s/2,s,s)}
  else{rect(-31,-26,62,52,8,'#33465f');g.fillStyle='#b9cce0';g.font='bold 10px Arial';g.textAlign='center';g.fillText(d.id.toUpperCase(),0,4)}
  g.restore();
  if(top){g.fillStyle=colors[C.tier(d.id)];g.beginPath();g.arc(p.x,p.y+40,3.5,0,Math.PI*2);g.fill()}
 }
 function claw(c){
  const {x:cx,y:cy,gap}=c;
  g.strokeStyle='#abc9d4';g.lineWidth=3;g.beginPath();g.moveTo(cx,29);g.lineTo(cx,cy-16);g.stroke();
  rect(cx-15,cy-20,30,22,5,'#879caf');rect(cx-11,cy-18,22,6,3,'#d8eff5');
  g.lineWidth=13;g.strokeStyle='#8193a6';g.lineJoin='round';g.lineCap='round';
  for(const dir of [-1,1]){
   g.beginPath();g.moveTo(cx+dir*gap*.65,cy-5);g.lineTo(cx+dir*gap,cy+10);g.lineTo(cx+dir*Math.max(4,gap-9),cy+26);g.stroke();
  }
  g.lineWidth=5;g.strokeStyle='#d6e8f0';
  for(const dir of [-1,1]){
   g.beginPath();g.moveTo(cx+dir*gap*.65,cy-7);g.lineTo(cx+dir*gap,cy+8);g.lineTo(cx+dir*Math.max(4,gap-9),cy+24);g.stroke();
  }
 }
 function draw(){
  g.clearRect(0,0,400,480);
  const frame=anim?.frames[Math.min(anim.frames.length-1,Math.floor(anim.t*40))];
  const bodies=frame?.bodies||board()?.bodies||[],c=frame?.claw||{x:aim,y:56,gap:32};
  g.save();g.translate(frame?.shake||0,0);
  const bg=g.createLinearGradient(0,0,0,480);bg.addColorStop(0,'#122b42');bg.addColorStop(.7,'#356477');bg.addColorStop(1,'#0c1828');g.fillStyle=bg;g.fillRect(0,0,400,480);
  poly([[9,35],[26,53],[26,414],[9,436]],'#14283d');poly([[391,35],[375,53],[375,414],[391,436]],'#14283d');
  rect(12,13,376,17,5,'#526d83');rect(20,17,360,4,2,'#91e4f2');
  // A real open prize chute is separated from the bed by a short wall.
  rect(9,332,78,121,4,'#080f19');rect(82,332,7,82,2,'#a6becb');rect(89,414,302,13,3,'#647e91');
  g.fillStyle='#a7c6db';g.font='bold 10px Arial';g.textAlign='center';g.fillText('PRIZE',46,444);
  if(!anim){
   g.save();g.setLineDash([3,7]);g.strokeStyle='#c4f1ff65';g.beginPath();g.moveTo(c.x,87);g.lineTo(c.x,Number(depthInput.value)+25);g.stroke();g.restore();
  }
  // Physical world poses: no row, lane or target-snap rendering.
  for(const d of [...bodies].sort((a,b)=>b.y-a.y))doll(d,d,false);
  claw(c);
  poly([[15,37],[24,37],[107,411],[91,411]],'#b8ebff0b');g.strokeStyle='#a0bfcd';g.lineWidth=2;g.strokeRect(5,5,390,470);
  g.restore();
  if(anim&&anim.t*40>=anim.frames.length){
   const r=anim.result;anim=null;
   const rewards=r?.rewards||[];
   const names=rewards.map(v=>(HEROES.find(h=>h.id===v.id)?.name||v.id)+(v.newHero?' NEW':' +1')).join(' · ');
   note.textContent=r?.kind==='kick'?'REARRANGED — 다시 조준하세요.':rewards.length?'GET — '+names:'MISS — 집게가 미끄러지거나 인형에 걸렸습니다.';
   if(rewards.length){renderHeroes();window.ZZProgressionSound?.()}hud();
  }
 }
 function tick(now){if(!dialog.open||!g)return;const dt=lastTime?Math.min(.05,(now-lastTime)/1000):0;lastTime=now;if(anim)anim.t+=dt;else{x=clamp(x+move*205*dt);aim=clamp(x+Math.sin(now*.0045)*10)}draw();raf=requestAnimationFrame(tick)}
 open.onclick=show;$('radio-close').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{cancelAnimationFrame(raf);anim=null;move=0;drag=false;g=null;renderHeroes()});
 dialog.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();e.stopPropagation();if(!anim)move=e.code==='ArrowLeft'?-1:1}if(e.code==='Space'&&e.target===canvas){e.preventDefault();e.stopPropagation();drop()}});
 dialog.addEventListener('keyup',e=>{if(['ArrowLeft','ArrowRight'].includes(e.code)){move=0;e.stopPropagation()}});
 window.addEventListener('blur',()=>{move=0;drag=false});
})();