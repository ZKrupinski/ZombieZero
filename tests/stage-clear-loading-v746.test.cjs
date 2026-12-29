'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('dist/game.js','utf8');
const loaderFile=fs.readFileSync('dist/mode-loading-v724.js','utf8');
const slice=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)+a.length));
for(const bounds of [['function beginClear(){','function clearStageVisuals()'],['function beginEndlessShift(){','function beginClear(){']]){
 const old=slice(...bounds);
 assert(!old.includes('prepareStageArt(')&&!old.includes('ZZStageArt?.load'),'last hit/result must not start next asset work');
}
assert(game.includes("if(clearTime>=2.8&&clearTextTime>=1.25)"));
assert(game.includes("if(enemyDeaths.some(d=>!d.done))return;"));
assert(game.includes("mode==='stageLoading'||stageUnlockDialog?.open)return;"));
assert(loaderFile.includes("await session.art;")&&loaderFile.includes("requestAnimationFrame(()=>requestAnimationFrame(resolve))"));
async function test(endless){
 let shown,finish,busy=true;const calls=[];
 const showGate=new Promise(r=>{shown=r}),finishGate=new Promise(r=>{finish=r});
 const oldScene=endless?'endlessShift':'clearing',oldMode=endless?'endless':'campaign',oldWave=endless?51:3;
 const env={window:{ZZModeLoading:{
  open(m){calls.push(['open',m]);return true},
  whenShown(){calls.push(['paint-wait']);return showGate},
  phase(p){calls.push(['phase',p])},
  finish(){calls.push(['finish']);return finishGate},
 },ZZStageArt:{load(n){calls.push(['background',n])}},ZZScreenFX:{reveal(){calls.push(['reveal'])}}},
  runMode:oldMode,mode:oldScene,wave:oldWave,waitingForStart:false,keys:{a:true},
  releaseInput(){calls.push(['release'])},stageArtForWave:n=>n,
  prepareStageArt(n,m,warm){calls.push(['prepare',n,m,warm]);return{}},
  nextBossArtLoading:()=>false,preparedArtLoading:()=>busy,
  advanceStage(covered){calls.push(['advance',covered]);env.wave++},
  refillEndlessWave(){calls.push(['refill']);env.wave++},endlessShiftSpawned:false,
  campaignComicSession:null,Date,console,setTimeout:f=>setImmediate(f)};
 vm.createContext(env);vm.runInContext(slice('let nextStageLoad=null;','let stageWipePending=false;'),env);
 env.beginNextStageLoading(endless);env.beginNextStageLoading(endless);
 assert.equal(env.mode,'stageLoading');assert(env.waitingForStart);
 assert.deepEqual(calls,[['open',oldMode],['release'],['paint-wait']]);
 await new Promise(r=>setImmediate(r));
 assert(!calls.some(c=>c[0]==='prepare'),'still waiting for actual painted cover');
 shown(true);await new Promise(r=>setImmediate(r));
 assert(calls.some(c=>c[0]==='prepare'&&c[1]===oldWave+1&&c[2]===oldMode&&c[3]===true));
 assert(!calls.some(c=>c[0]==='finish'),'hold while selected stage assets pending');
 assert.equal(env.wave,oldWave);
 busy=false;await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));
 assert(calls.some(c=>c[0]==='finish'));assert.equal(env.wave,oldWave,'no stage change before loading cover completion');
 finish();await new Promise(r=>setImmediate(r));assert.equal(env.wave,oldWave+1);assert(!env.waitingForStart);assert.equal(env.mode,oldScene);
 assert.equal(calls.filter(c=>c[0]===(endless?'refill':'advance')).length,1);
 assert.equal(calls.filter(c=>c[0]==='prepare').length,1);
}
Promise.all([test(false),test(true)]).then(()=>console.log('PASS v746 actual paint gate, no premature assets, wait for readiness, exactly one Campaign/Endless stage commit')).catch(e=>{console.error(e);process.exitCode=1;});
