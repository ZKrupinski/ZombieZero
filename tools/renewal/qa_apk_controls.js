/* Appended ONLY to generated www/game.js of the separate Renewal QA APK.
 * No production web/game source change. Disposable user data, A/B comparison.
 */
;(function(){
'use strict';
const legacy=new URLSearchParams(location.search).get('renewalLegacy')==='1';
let running=false,token=0;
const panel=document.createElement('div');
panel.style.cssText='position:fixed;left:5px;top:5px;z-index:2147483647;display:flex;flex-wrap:wrap;gap:4px;max-width:96vw;background:#112f26dc;color:#fff;padding:5px;border-radius:6px;font:11px system-ui,sans-serif;touch-action:manipulation;';
const button=(label)=>{const b=document.createElement('button');b.textContent=label;b.style.cssText='border:1px solid #a6cc94;border-radius:4px;background:#203c30;color:#fff;padding:5px;font:11px system-ui,sans-serif';panel.appendChild(b);return b;};
const toggle=button(legacy?'A 기존 → B 리뉴얼':'B 리뉴얼 → A 기존'),stress=button('SWARM 144/6 · 20초'),readout=document.createElement('span');
readout.style.cssText='white-space:pre-wrap;line-height:1.4;flex-basis:100%;max-width:94vw';readout.textContent='검증용 별도 앱 · SWARM 시작 후 테스트 버튼';
panel.appendChild(readout);document.body.appendChild(panel);
toggle.onclick=e=>{e.stopPropagation();if(running)return;const u=new URL(location.href);if(legacy)u.searchParams.delete('renewalLegacy');else u.searchParams.set('renewalLegacy','1');location.replace(u.href);};
function valid(){return runMode==='mini'&&mode==='playing';}
function repeat(){
 if(!valid())return false;
 for(let i=0;i<foes.length;i++){const z=foes[i];z.x=foeStartX()+(i%18)*foePitch();z.y=70+Math.floor(i/18)*foeRowPitch();z.hp=z.max=100000;z.burn=0;}
 balls=Array.from({length:6},(_,i)=>newBall(80+i*58,Math.min(PY-40,DEFENSE_Y-40),(-1)**i*(104+i*14),-430,false));
 active.power=active.fire=active.pierce=active.dual=active.triple=120;
 return true;
}
function percentile(a,q){const b=a.slice().sort((x,y)=>x-y);return b.length?b[Math.min(b.length-1,Math.floor(b.length*q))]:0;}
stress.onclick=e=>{
 e.stopPropagation();if(running||!valid())return;
 const base=foes.find(z=>!z.boss&&z.form===0&&!Number.isInteger(z.eliteKind));if(!base){readout.textContent='기본 좀비가 있는 SWARM에서 시작해 주세요.';return;}
 foes=Array.from({length:144},(_,i)=>({...base,seed:i*.12345+.02,x:foeStartX()+(i%18)*foePitch(),y:70+Math.floor(i/18)*foeRowPitch(),row:Math.floor(i/18),col:i%18,hp:100000,max:100000,flash:0,burn:0,burnTick:0,spreadTick:0,expression:i%7===0?'half-lid':null,hairColor:i%9===0?'red':null}));
 const count=window.ZZRenewalBridge?.beginStage(wave,runMode,foes)??0;
 if(!legacy&&count!==144){readout.textContent='리뉴얼 텍스처 준비 안 됨 · 모드 재진입 후 재시도';return;}
 resetBalls();activate('dual');activate('triple');activate('power');activate('fire');activate('pierce');repeat();
 running=true;toggle.disabled=true;stress.disabled=true;const current=++token,start=performance.now();let last=start,lastReset=start;const raf=[],update=[],draw=[];
 readout.textContent='측정 시작: 준비 3초 + 측정 20초';
 function frame(t){
  if(current!==token)return;
  if(!valid()||document.hidden){running=false;toggle.disabled=false;stress.disabled=false;readout.textContent='측정 중단 · SWARM에서 다시 실행';return;}
  const elapsed=t-start;
  if(elapsed>=23000){
   running=false;toggle.disabled=false;stress.disabled=false;
   const label=legacy?'A 기존':'B 리뉴얼';
   readout.textContent=label+' · 144좀비 / 6공 · '+raf.length+'프레임\n중앙 '+percentile(raf,.5).toFixed(1)+'ms · p95 '+percentile(raf,.95).toFixed(1)+'ms\n>33ms '+raf.filter(x=>x>33.3).length+'/'+raf.length+' · update p95 '+percentile(update,.95).toFixed(1)+'ms · draw p95 '+percentile(draw,.95).toFixed(1)+'ms';
   return;
  }
  if(t-lastReset>=3000){repeat();lastReset=t;}
  if(elapsed>=3000){raf.push(t-last);update.push(Number(window.ZZPerf?.updateMs)||0);draw.push(Number(window.ZZPerf?.drawMs)||0);}
  last=t;requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
};
setInterval(()=>{if(!running)stress.disabled=!valid();},500);
})();
