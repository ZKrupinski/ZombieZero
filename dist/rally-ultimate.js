/* ZOMBIE ZERO — Rally ultimate: a tiny, run-only combat state machine. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.ZZRallyUltimate=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const modes=new Set(['campaign','mini','fortress','endless']);
 const groups={
  smash:{ko:'파쇄 스매시',en:'CRUSH SMASH',ja:'クラッシュ',bonus:2.0,push:1.1},
  drive:{ko:'질풍 스매시',en:'GALE SMASH',ja:'ゲイル',bonus:1.24,push:1.48},
  spark:{ko:'연쇄 스매시',en:'CHAIN SMASH',ja:'チェイン',bonus:1.04,push:1.08,splash:.70},
  rescue:{ko:'구호 스매시',en:'RESCUE SMASH',ja:'レスキュー',bonus:1.12,push:1.12,rescue:true},
  flame:{ko:'화염 스매시',en:'FLARE SMASH',ja:'フレア',bonus:1.15,push:1.08,ignite:true}
 };
 const map={
  ace:'rescue',ruby:'drive',liam:'smash',mechanic:'spark',scarlet:'spark',luna:'spark',bunny:'drive',zero:'smash',riot:'spark',yuki:'drive',peach:'flame',
  siren:'flame',medi:'rescue',scout:'drive',bloom:'rescue',pix:'spark',patch:'spark',reef:'rescue',miso:'smash',mochi:'smash',kite:'drive',tango:'drive',nib:'spark',panda:'rescue',jest:'spark',punch:'smash',dune:'rescue',orbit:'drive',tink:'spark',shade:'drive',glint:'rescue',coral:'smash',fable:'flame',yeti:'smash',volt:'drive'
 };
 const eligible=(runMode,scene)=>modes.has(runMode)&&scene==='playing';
 let charge=0,lastRacket=-Infinity,lastKill=-Infinity,armed=null;
 let viewCache='';
 const getProfile=id=>groups[map[id]||'smash'];
 function reset(){charge=0;clearStage();}
 function clearStage(){lastRacket=-Infinity;lastKill=-Infinity;armed=null;viewCache='';}
 function miss(){charge=Math.max(0,charge-18);clearStage();}
 function snapshot(){return {version:1,charge};}
 function restore(data){
  charge=data?.version===1&&Number.isFinite(data.charge)?Math.max(0,Math.min(100,Math.floor(data.charge))):0;
  clearStage();return snapshot();
 }
 function onReturn(runMode,scene,id,ball,now,accent){
  if(!eligible(runMode,scene)||!ball||!Number.isFinite(now))return null;
  // Returning the same ball again invalidates an unused shot. Other balls
  // cannot spend or duplicate it, even when their contacts share one frame.
  if(armed?.ball===ball)armed=null;
  if(now-lastRacket<.28)return null;
  lastRacket=now;
  if(charge>=100&&!live(now)){
   const profile=getProfile(id);
   charge=0;armed={ball,expires:now+5,profile,color:/^#[\da-f]{6}$/i.test(accent||'')?accent:'#f5df8d'};
   return armed;
  }
  charge=Math.min(100,charge+12);return null;
 }
 function onDirectKill(runMode,scene,now,ultimate=false){
  if(!eligible(runMode,scene)||ultimate||!Number.isFinite(now)||now-lastKill<.28)return false;
  lastKill=now;charge=Math.min(100,charge+3);return true;
 }
 function live(now){return armed&&now<armed.expires?armed:null;}
 function clearBall(ball){if(armed?.ball===ball)armed=null;}
 function consume(runMode,scene,ball,now){
  if(!eligible(runMode,scene)||live(now)?.ball!==ball)return null;
  const shot=armed;armed=null;return shot;
 }
 // The approved hero ball sprite and all existing elemental skins/trails
 // remain untouched. Four crisp diamond sparks, at most one marked ball.
 function drawShot(g,ball,r,now,fxOn){
  const shot=live(now);if(!shot||shot.ball!==ball||!fxOn)return;
  g.save();g.globalAlpha=.88;g.fillStyle=shot.color;
  const t=now*7,d=r*1.7+4;
  for(let i=0;i<4;i++){
   const a=t+i*Math.PI/2,x=ball.x+Math.cos(a)*d,y=ball.y+Math.sin(a)*d;
   // Four small bright diamonds with a color rim read against every
   // elemental trail and never introduce a label or a bloom pass.
   const px=Math.round(x),py=Math.round(y);
   g.fillStyle=shot.color;g.fillRect(px-1,py-2,3,5);g.fillRect(px-2,py-1,5,3);
   g.fillStyle='#fffbe2';g.fillRect(px-1,py-1,3,3);
  }
  g.restore();
 }
 function render(doc,runMode,scene,id,lang,accent){
  const e=doc?.getElementById?.('rally-ultimate-meter');
  if(!e)return;
  const shown=modes.has(runMode)&&scene==='playing';
  const ready=charge===100;
  const locale=['ko','en','ja'].includes(lang)?lang:'ko';
  const title={ko:'랠리 필살기',en:'Rally ultimate',ja:'ラリー必殺技'}[locale];
  const activeLabel={ko:'다음 리턴에서 발동',en:'Next racket return activates',ja:'次の返球で発動'}[locale];
  const theme= /^#[\da-f]{6}$/i.test(accent||'')?accent:'#f5df8d';
  const sig=[shown,charge,id,locale,theme].join('|');
  if(viewCache===sig)return;
  viewCache=sig;e.hidden=!shown;
  if(!shown)return;
  const fill=doc.getElementById('rally-ultimate-fill');
  e.dataset.ready=ready?'1':'0';
  e.setAttribute('aria-label',title+' · '+getProfile(id)[locale]+' · '+(ready?activeLabel:charge+'%'));
  e.setAttribute('aria-valuenow',String(charge));
  if(fill){fill.style.width=charge+'%';fill.style.background=ready?'#ffe27a':theme;}
 }
 return {groups,map,getProfile,eligible,onReturn,onDirectKill,consume,clearBall,clearStage,reset,miss,snapshot,restore,drawShot,render};
});
