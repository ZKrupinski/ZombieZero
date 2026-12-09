'use strict';
(()=>{
 const diagnostic=window.ZZ_PERF_DIAGNOSTIC===true;
 if(!diagnostic&&new URLSearchParams(location.search).get('zzperf')!=='1')return;
 const native=window.ZZ_PERF_SOURCE==='android'||window.Capacitor?.isNativePlatform?.()===true;
 const source=native?'Android 진단 APK':'웹 브라우저';
 const warmupMs=3000,durationMs=20000;
 const configs={A:'기존 경로',B:'WebGL 후보'};
 const recent=[];
 let hooks=null,host=null,ui=null,run=null,lastReport='',nextId=0;
 const short=(v)=>typeof v==='string'?v.trim().slice(0,140):'';
 const node=(name,cls,value)=>{const n=document.createElement(name);if(cls)n.className=cls;if(value)n.textContent=value;return n;};
 function routeOf(info){
  const route=short(info?.actualRoute||info?.routeActual||info?.route);
  return route==='A'||route==='B'?route:route||'미보고';
 }
 function routeInfo(info,previous){
  const route=info?.actualRoute||info?.routeActual||info?.route?routeOf(info):previous?.route||'미보고';
  const renderer=short(info?.actualRenderer||info?.renderer)||previous?.renderer||'미보고';
  const changed=previous&&(previous.route!==route||previous.renderer!==renderer);
  const fallback=info&&'fallback' in info?(short(info.fallback)||(info.fallback===true?'폴백':'')):(!changed&&previous?.fallback)||'';
  const scenario=short(info?.scenario)||previous?.scenario||'';
  const canvasPx=short(info?.canvasPx)||previous?.canvasPx||'';
  // RAF samples use the same info object until something actually changes.
  if(previous&&!changed&&fallback===previous.fallback&&scenario===previous.scenario&&canvasPx===previous.canvasPx)return previous;
  return {route,renderer,fallback,scenario,canvasPx};
 }
 const routeDisplay=(x)=>x.route+' · '+x.renderer+(x.fallback?' · 폴백: '+x.fallback:'');
 const safeError=(error)=>short(error?.message||error)||'알 수 없는 오류';
 function quantile(values,p){
  if(!values.length)return null;
  const sorted=values.slice().sort((a,b)=>a-b),n=sorted.length;
  if(p===.5){const mid=n>>1;return n%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;}
  return sorted[Math.ceil(p*n)-1];
 }
 const ms=(n)=>n===null?'—':n.toFixed(2)+' ms';
 function metrics(group){
  const frame=group.frame,n=frame.length;
  const slow=frame.reduce((s,x)=>s+(x>33?1:0),0);
  return {
   n,median:quantile(frame,.5),p95:quantile(frame,.95),
   over33:slow,over33Pct:n?100*slow/n:null,
   updateP95:quantile(group.update,.95),drawP95:quantile(group.draw,.95),
  };
 }
 function metricLine(m){
  const pct=m.over33Pct===null?'—':m.over33Pct.toFixed(1)+'%';
  return '중앙 '+ms(m.median)+' · p95 '+ms(m.p95)+' · >33ms '+m.over33+'/'+m.n+' ('+pct+') · 업데이트 p95 '+ms(m.updateP95)+' · 그리기 p95 '+ms(m.drawP95);
 }
 function makeReport(report){
  const out=[
   'ZombieZero 성능 벤치마크 #'+report.id+' ['+source+']',
   '요청 '+report.requested+' ('+configs[report.requested]+') · 준비 '+warmupMs/1000+'초 · 목표 측정 '+durationMs/1000+'초',
   '화면 '+report.width+'×'+report.height+' CSS px · DPR '+report.dpr,
   '상태: '+report.status+(report.measuredMs===null?'':' · 실제 측정 '+(report.measuredMs/1000).toFixed(2)+'초'),
  ];
  if(report.scenario)out.push('시나리오: '+report.scenario);
  if(report.routes.length>1)out.push('실행 경로가 바뀌었습니다. 구간별로 따로 집계했습니다.');
  for(const g of report.routes)out.push('구간 실제 '+routeDisplay(g.info)+(g.info.canvasPx?' · 캔버스 '+g.info.canvasPx:'')+'\n'+metricLine(g.metrics));
  if(!report.routes.length&&report.started)out.push('실행 경로: '+routeDisplay(report.started)+' · 표본 없음');
  return out.join('\n');
 }
 function reportView(){
  ui.list.replaceChildren();
  for(const item of recent.slice().reverse()){
   const row=node('details','zz-perf-report');
   row.append(node('summary','',item.title),node('pre','',item.text));
   if(item===recent[recent.length-1])row.open=true;
   ui.list.append(row);
  }
  ui.copy.disabled=!lastReport;
 }
 const setStatus=(value)=>{if(ui)ui.status.textContent=value;};
 function setBusy(busy){
  if(!ui)return;
  host.classList.toggle('zz-perf-active',busy);
  ui.a.disabled=ui.b.disabled=busy;
  ui.cancel.disabled=!busy;
 }
 function announce(label){
  clearInterval(label.ticker);
  if(!label.ready||label.finished)return;
  const tick=()=>{
   if(run!==label||label.finished)return;
   const now=performance.now(),remaining=Math.max(0,Math.ceil((label.end-now)/1000));
   const message=now<label.begin?'준비 '+Math.ceil((label.begin-now)/1000)+'초':'측정 중 '+remaining+'초';
   setStatus(source+' · '+label.requested+' · '+routeDisplay(label.info)+' · '+message);
  };
  tick();label.ticker=setInterval(tick,350);
 }
 function renderResult(label,status){
  let measuredMs=null;
  if(label.ready&&label.lastSampleAt!==null){
   measuredMs=Math.max(0,Math.min(label.end,label.lastSampleAt)-label.begin);
  }
  const report={
   id:label.id,requested:label.requested,status,measuredMs,
   width:label.width,height:label.height,dpr:label.dpr,
   scenario:label.info?.scenario,started:label.started,
   routes:label.groups.map(g=>({info:g.info,metrics:metrics(g)})),
  };
  lastReport=makeReport(report);
  recent.push({title:'#'+label.id+' · '+label.requested+' 요청 · '+(report.routes.map(g=>routeDisplay(g.info)).join(' → ')||routeDisplay(label.info))+' · '+status,text:lastReport});
  if(recent.length>8)recent.shift();
  reportView();
 }
 async function settle(label,status){
  if(run!==label||label.finishing||!label.ready)return;
  label.finishing=true;
  clearTimeout(label.timer);clearInterval(label.ticker);
  try{await hooks.stop();}catch(error){status+=' · 복원 오류: '+safeError(error);}
  run=null;setBusy(false);renderResult(label,status);
  setStatus(source+' · 요청 '+label.requested+' · '+status);
 }
 function finish(label,status){
  if(run!==label||label.finished)return;
  label.finished=true;label.status=status;
  if(label.ready)void settle(label,status);
  else setStatus('시나리오 준비가 끝나면 중지합니다…');
 }
 async function begin(requested){
  if(run||!hooks||!configs[requested])return;
  if(document.hidden){setStatus('활성 화면에서 실행하세요.');return;}
  const label=run={
   id:++nextId,requested,width:window.innerWidth,height:window.innerHeight,dpr:window.devicePixelRatio||1,
   ready:false,finished:false,finishing:false,
   info:routeInfo(),started:null,begin:Infinity,end:Infinity,lastFrame:null,lastSampleAt:null,
   group:null,groups:[],
  };
  setBusy(true);ui.manual.hidden=true;setStatus(source+' · '+requested+' 시나리오 준비 중…');
  try{
   const info=await hooks.start({route:requested,durationMs,warmupMs});
   if(info===false)throw new Error('게임이 벤치마크 시나리오를 시작하지 못했습니다.');
   label.info=routeInfo(info);label.started=label.info;
  }catch(error){
   label.ready=true;
   await settle(label,'시작 실패: '+safeError(error));
   return;
  }
  label.ready=true;
  if(label.finished){await settle(label,label.status);return;}
  label.begin=performance.now()+warmupMs;
  label.end=label.begin+durationMs;
  announce(label);
  // RAF normally closes the sampling window. This watchdog prevents a stalled
  // renderer from leaving controls disabled if RAF stops while the page is visible.
  label.timer=setTimeout(()=>{
   if(run===label&&!label.finished){
    const late=label.lastSampleAt===null||label.end-label.lastSampleAt>250;
    finish(label,late?'프레임 중단 · 불완전 측정':'완료');
   }
  },warmupMs+durationMs+600);
 }
 function recordFrame(t,sample){
  const label=run;
  if(!label?.ready||label.finished||!Number.isFinite(t))return;
  const info=routeInfo(sample,label.info);
  label.info=info;
  if(t<label.begin)return;
  if(label.lastFrame!==null&&t<=label.lastFrame)return;
  if(t>label.end){
   const status=label.lastSampleAt===null?'표본 없음':label.end-label.lastSampleAt>250?'프레임 중단 · 불완전 측정':'완료';
   finish(label,status);return;
  }
  const prior=label.lastFrame;
  label.lastSampleAt=label.lastFrame=t;
  const prev=label.group;
  if(!prev||prev.info!==info){
   label.group={info,frame:[],update:[],draw:[]};
   label.groups.push(label.group);
  }
  const group=label.group;
  if(prior===null||prev!==group)return;
  group.frame.push(t-prior);
  if(Number.isFinite(sample?.updateMs)&&sample.updateMs>=0)group.update.push(sample.updateMs);
  if(Number.isFinite(sample?.drawMs)&&sample.drawMs>=0)group.draw.push(sample.drawMs);
 }
 function mount(){
  if(host||!document.body)return;
  host=node('aside','zz-perf-bench');host.id='zz-perf-benchmark';
  host.setAttribute('aria-label','좀비제로 성능 벤치마크');
  host.innerHTML='<details class="zz-perf-shell"><summary>성능 벤치마크 <span data-source></span></summary>'+
   '<div class="zz-perf-body"><div class="zz-perf-buttons">'+
   '<button type="button" data-a>A · 기존 경로</button><button type="button" data-b>B · WebGL 후보</button>'+
   '<button type="button" data-cancel disabled>중지</button><button type="button" data-copy disabled>결과 모두 복사</button></div>'+
   '<p class="zz-perf-note">각 경로 3초 준비 + 20초 측정. 같은 기기에서 A/B를 번갈아 실행하세요.</p>'+
   '<p class="zz-perf-status" data-status role="status" aria-live="polite"></p><div data-list></div>'+
   '<textarea data-manual hidden readonly aria-label="복사할 벤치마크 결과"></textarea></div></details>';
  document.body.append(host);
  const q=(id)=>host.querySelector('[data-'+id+']');
  const shell=host.querySelector('details');shell.open=true;
  ui={shell,a:q('a'),b:q('b'),cancel:q('cancel'),copy:q('copy'),status:q('status'),list:q('list'),manual:q('manual')};
  q('source').textContent=source;
  setStatus('준비됨 · A 또는 B를 선택하세요.');
  ui.a.addEventListener('click',()=>void begin('A'));
  ui.b.addEventListener('click',()=>void begin('B'));
  ui.cancel.addEventListener('click',()=>{if(run)finish(run,'중지 · 불완전 측정');});
  ui.copy.addEventListener('click',async()=>{
   if(!lastReport)return;
   const text=recent.map(item=>item.text).join('\n\n');
   try{await navigator.clipboard.writeText(text);setStatus('측정 결과를 복사했습니다.');}
   catch{
    ui.manual.hidden=false;ui.manual.value=text;ui.manual.focus();ui.manual.select();
    setStatus('아래 결과를 직접 복사하세요.');
   }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&run)finish(run,'화면 비활성 · 불완전 측정');});
  window.addEventListener('resize',()=>{
   if(run&&(Math.abs(window.innerWidth-run.width)>2||Math.abs(window.innerHeight-run.height)>2))finish(run,'화면 크기 변경 · 불완전 측정');
  });
 }
 function bind(callbacks){
  if(hooks||typeof callbacks?.start!=='function'||typeof callbacks?.stop!=='function')return false;
  hooks=callbacks;
  if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount,{once:true});
  return true;
 }
 window.ZZPerfBenchmark=Object.freeze({bind,recordFrame,isRunning:()=>Boolean(run?.ready&&!run.finished)});
})();
