// Appended only to the generated diagnostic build's copy of the original game.
var zzBenchBattle=(()=>{
 const tickSeconds=1/60, fixturePeriod=180, groupSize=144;
 let live=false,route='A',wanted='A',batch=null,frameUsedBatch=false,baseEffects=false,lastRAF=0,acc=0,tick=0,seed=0;
 let batchFailed=false;
 function seeded(fn){
  const random=Math.random;
  Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  try{return fn()}finally{Math.random=random}
 }
 function prepareScene(){
  clearStageVisuals();resetSlowTintCache();clearWormParade();resetSwarmMarchRipple();
  mode='playing';wave=7;runMode='mini';selectedHero=0;
  clock=enemyAnimationClock=.25;crowdTimer=3.5;cheerTime=stageDelay=killTimer=comboPop=comboDisplayTime=0;
  car=target=225;score=0;lives=3;combo=killCombo=0;lastLostBall=null;
  poison=groggyTime=0;bubbles=[];keys={};releaseInput();standRetreat.length=0;
  lastSupportAt=clock;supportDropsThisWave=1;wormNextAt=clock+999;
  seed=0x7a245636;
  seeded(()=>{
    resetCitizens();
    foes=Array.from({length:groupSize},(_,k)=>{
     const col=k%18,row=Math.floor(k/18),kind=k%3;
     return {x:foeStartX()+col*foePitch(),y:94+row*foeRowPitch(),col,row,w:foeW(),h:foeH(),
      miniScale:MINI_HORDE_SCALE,miniBaseW:33,miniBaseH:44,hp:200,max:200,kind,form:0,
      flash:0,seed:Math.random()*20,burn:0,burnTick:0,spreadTick:0};
    });
    balls=Array.from({length:6},(_,i)=>newBall(59+66*i,330+(i%3)*46,(i%2?1:-1)*(65+26*i),-395-i*9,false));
  });
  active={fire:100,pierce:100,power:100,dual:100,triple:100};hud();
 }
 function restoreAfterStep(){
  // Keep six live balls without adding a shield or removing the normal collisions.
  while(balls.length<6){const i=balls.length;balls.push(newBall(56+67*i,490,90-i*32,-440,false))}
 }
 function showStage(){
  const root=document.documentElement;
  $('boot-screen').hidden=true;$('boot-scene').hidden=true;$('heroes').hidden=true;$('overlay').hidden=true;
  const pause=$('pause');if(pause)pause.hidden=true;
  root.classList.remove('zz-scene-title','zz-scene-loading','zz-scene-selection');
  root.classList.add('zz-boot-complete','zz-perf-lab');
  window.dispatchEvent(new Event('resize'));
 }
 function render(){
  frameUsedBatch=false;baseEffects=false;draw();
 }
 function frame(t){
  if(!live)return true;
  const dt=lastRAF?Math.max(0,(t-lastRAF)/1000):tickSeconds;
  lastRAF=t;acc+=Math.min(.1,dt);
  const begin=performance.now();
  frameUpdating=true;
  try{
   for(let i=0;acc+1e-9>=tickSeconds&&i<6;i++,acc-=tickSeconds){
    if(++tick%fixturePeriod===0)prepareScene();
    seeded(()=>update(tickSeconds));if(hudDirty){hudDirty=false;hud()}
    if(mode!=='playing'||foes.length!==groupSize)prepareScene();else restoreAfterStep();
   }
  }finally{frameUpdating=false}
  const updated=performance.now();render();
  const rendered=performance.now(),activeGPU=route==='B'&&frameUsedBatch;
  const fallback=wanted==='B'&&!activeGPU?'GPU 스프라이트 경로 미사용':null;
  window.ZZPerfBenchmark?.recordFrame(t,{updateMs:updated-begin,drawMs:rendered-updated,
   route:activeGPU?'B':'A',renderer:activeGPU?(baseEffects?'WebGL 스프라이트 + 셰이더 발광':'WebGL 스프라이트 + 기존 발광'):'Canvas 2D + 기존 발광',
   fallback});
  return true;
 }
 async function start({route:choice}){
  if(live)stop();
  if(!window.ZZGreenWalk||!window.ZZHeroBallsV58)throw new Error('전투 리소스를 불러오지 못했어요.');
  const ready=()=>window.ZZGreenWalk.ready===true&&window.ZZHeroBallsV58.ready?.[0];
  const until=performance.now()+12000;
  while(!ready()&&performance.now()<until)await new Promise(r=>setTimeout(r,100));
  if(!ready())throw new Error('전투 스프라이트 준비 실패. 새로고침 후 다시 시도해 주세요.');
  wanted=choice==='B'?'B':'A';batchFailed=false;
  if(wanted==='B'&&!batch&&window.ZZPerfSpriteBatch)try{batch=new window.ZZPerfSpriteBatch()}catch{}
  route=wanted==='B'&&batch?.available?'B':'A';
  sound=false;musicEnabled=false;hapticsEnabled=false;fxEnabled=true;perfTier=0;
  wave=7;setStageBackground(true);
  const artUntil=performance.now()+6000;
  while(!window.ZZStageArt?.ready?.[stageArtForWave(7)]&&performance.now()<artUntil)
   await new Promise(r=>setTimeout(r,60));
  if(!window.ZZStageArt?.ready?.[stageArtForWave(7)])throw new Error('진단 스테이지 배경을 불러오지 못했어요.');
  showStage();prepareScene();
  lastRAF=0;acc=0;tick=0;live=true;
  return {route,renderer:route==='B'?'WebGL 스프라이트 실험':'Canvas 2D + 기존 발광',
   fallback:wanted!==route?'이 환경에서 WebGL 스프라이트를 사용할 수 없어요.':null,
   canvasPx:c.width+'×'+c.height,'고정 시뮬레이션':'60 Hz',scenario:'스웜 144마리 · 화염·관통·파워 공 6개 · 3초 반복'};
 }
 function stop(){live=false;lastRAF=0;route="A";mode='menu';keys={};}
 function paintEnemies(){
  // Both arms use the shipping live/death painter order and base flame layer.
  if(route!=='B'||!batch?.available||batchFailed){drawEnemyDepth();return}
  const ctx=g,commands=[],bound=new Map();
  let open=false;
  function flush(){
   if(!open)return;
   let painted=false;try{painted=batch.flush(ctx)}catch{}
   if(painted)frameUsedBatch=true;
   else{
    batchFailed=true;
    for(const [args,m,a] of commands){
     ctx.save();ctx.setTransform(m);ctx.globalAlpha=a;ctx.drawImage(...args);ctx.restore();
    }
   }
   commands.length=0;open=false;
  }
  function sprite(...args){
   if(batchFailed||args.length!==9||ctx.filter!=='none'||ctx.globalCompositeOperation!=='source-over'||ctx.shadowBlur!==0||ctx.shadowOffsetX!==0||ctx.shadowOffsetY!==0){
    flush();return ctx.drawImage(...args);
   }
   const m=ctx.getTransform(),a=ctx.globalAlpha;
   try{
    if(!open){batch.begin(ctx.canvas);open=true;}
    if(batch.queue(...args,{alpha:a,transform:m,smoothing:ctx.imageSmoothingEnabled})){commands.push([args,m,a]);return}
   }catch{batchFailed=true}
   if(!commands.length){try{batch.flush(ctx)}catch{}open=false;}else flush();
   return ctx.drawImage(...args);
  }
  const paints=new Set(['fill','stroke','fillRect','strokeRect','clearRect','putImageData','fillText','strokeText','clip']);
  const proxy=new Proxy(ctx,{get(target,key){
   if(key==='drawImage')return sprite;
   const v=Reflect.get(target,key,target);if(typeof v!=='function')return v;
   if(!bound.has(key))bound.set(key,paints.has(key)?(...a)=>{flush();return v.apply(target,a)}:v.bind(target));
   return bound.get(key);
  },set(target,key,value){return Reflect.set(target,key,value,target)}});
  try{g=proxy;drawEnemyDepth()}
  finally{g=ctx;flush();}
 }
 function bloom(){
  // A: the shipping stacked glow. B: reuse the existing two-pass WebGL
  // glow shader on the same effect mask. A GPU sprite failure reverts both.
  const useGPU=route==='B'&&frameUsedBatch&&!batchFailed&&!!fxRenderer.gl;
  fxRenderer.composite(g,useGPU?false:stackedBallGlow());
  baseEffects=useGPU&&!!fxRenderer.gl;
 }
 return {frame,start,stop,paintEnemies,bloom};
})();
document.addEventListener('DOMContentLoaded',()=>{$('boot-screen').hidden=true;$('boot-scene').hidden=true;},{once:true});
window.ZZPerfBenchmark?.bind({start:zzBenchBattle.start,stop:zzBenchBattle.stop});
