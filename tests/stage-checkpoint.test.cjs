'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const noop=()=>{},files=['crane','garage','season','progression','fortress-mode','endless-growth','game'];
const saved=new Map();let writes=0,blocked=false;
const canvas=new Proxy({},{get:(o,k)=>o[k]??noop,set:(o,k,v)=>(o[k]=v,true)});
class AudioMock{
 constructor(){this.currentTime=0;this.sampleRate=44100;this.destination={}}
 resume(){}
 createBuffer(n,len){return{getChannelData:()=>new Float32Array(len)}}
 createBufferSource(){return{connect:noop,start:noop,stop:noop}}
 createDelay(){return{delayTime:{value:0},connect:noop}}
 createDynamicsCompressor(){return{threshold:{value:0},ratio:{value:0},connect:noop}}
 createGain(){return{gain:{value:1,setValueAtTime:noop,exponentialRampToValueAtTime:noop},connect:noop}}
 createOscillator(){return{frequency:{setValueAtTime:noop,exponentialRampToValueAtTime:noop},connect:noop,start:noop,stop:noop}}
}
function boot(){
 const els={},body={children:[],append(...nodes){for(const n of nodes)this.appendChild(n)},appendChild(n){this.children.push(n);n.parent=this}};
 function create(tag){
  const n={tag,children:[],attrs:{},listeners:{},style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]},removeAttribute(k){delete this.attrs[k]},addEventListener(k,f){this.listeners[k]=f},append(...children){children.forEach(c=>this.appendChild(c))},appendChild(c){c.parent=this;this.children.push(c)},focus:noop,remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}};
  if(tag==='dialog'){n.showModal=()=>n.open=true;n.close=()=>{n.open=false;n.listeners.close?.()}}
  return n;
 }
 function el(id){return els[id]??=Object.assign(create('control'),{textContent:'',innerHTML:'',hidden:false,onclick:noop,getContext:()=>canvas,getBoundingClientRect:()=>({width:450,height:710,left:0,top:0}),setPointerCapture:noop})}
 const win={AudioContext:AudioMock,addEventListener:noop};
 const document={getElementById:el,addEventListener:noop};
 const env={window:win,document,localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>{if(blocked)throw Error('quota');writes++;saved.set(k,String(v))}},navigator:{},Path2D:class{},requestAnimationFrame:noop,setTimeout:()=>0,clearTimeout:noop,Math:Object.create(Math),console,URLSearchParams};
 vm.createContext(env);for(const f of files)vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),env);
 win.ZZGarage.enableCrane();
 return {env,win,p:win.ZZProgression,el,body,dom(){document.createElement=create;document.body=body},run:s=>vm.runInContext(s,env)};
}
function read(){return JSON.parse(saved.get('zz-growth-v1')||'{}')}
let a=boot();
assert.equal(a.p.checkpoint('campaign'),null,'legacy/no-run profile gains no fake checkpoint');
a.run("start('campaign')");
let initial=a.p.checkpoint('campaign');
assert(initial&&initial.wave===1&&initial.score===0&&initial.citizens.length===18);
const originalKey=initial.runKey;
assert.equal(a.p.garage().tickets,10);
a.run("score=950;lives=2;citizens[0].alive=false;citizens[0].absent=17;citizens[1].guardSpent=true;foes=[]");
const before=writes;
a.run("beginClear()");
assert.equal(writes-before,1,'wallet, career counters and next-stage checkpoint share exactly one write');
const cp=a.p.checkpoint('campaign');
assert.equal(cp.wave,2);assert.equal(cp.score,1450);assert.equal(cp.lives,2);assert.equal(cp.citizens[0].alive,false);assert.equal(cp.citizens[0].absent,17);assert(cp.citizens[1].guardSpent);
assert.equal(cp.runKey,originalKey);assert.equal(cp.career.clears,1);assert.equal(cp.career.coins,1);
assert.equal(a.p.garage().tickets,11);assert.equal(a.p.chips(),10);
assert.equal(read().checkpoints.campaign.wave,2);
a.run("pause();$('pause-main-menu').onclick()");
assert.equal(a.run('mode'),'menu');assert.equal(a.p.records('campaign').length,0,'save and exit does not finalize the run');
assert.equal(a.p.checkpoint('campaign').runKey,originalKey);
a=boot();a.dom();
a.run("start('campaign')");
let dialog=a.body.children.find(n=>n.id==='zz-checkpoint-dialog');
assert(dialog&&dialog.open);
assert(dialog.children[2].textContent.includes('STAGE 02')&&dialog.children[2].textContent.includes('1450')&&dialog.children[2].textContent.includes('17/18'));
dialog.children[4].onclick();
assert.equal(a.run('wave'),2);assert.equal(a.run('score'),1450);assert.equal(a.run('lives'),2);
assert.equal(a.run('citizens[0].alive'),false);assert(a.run('citizens[1].guardSpent'));assert.equal(a.p.checkpoint('campaign').runKey,originalKey);
const prior=a.p.chips(),priorCoins=a.p.garage().tickets;
assert.equal(a.p.grant('wave',1,10),false,'same run+stage claim cannot pay twice after restart');assert.equal(a.p.chips(),prior);assert.equal(a.p.garage().tickets,priorCoins);
a.run("mode='playing';foes=[];beginClear()");assert.equal(a.p.checkpoint('campaign').wave,3);assert.equal(a.p.checkpoint('campaign').career.clears,2);
a.run("mode='playing';end('TEST')");assert.equal(a.p.checkpoint('campaign'),null);assert.equal(a.p.records('campaign')[0].clears,2);
// Independent mode slots, mode-specific fresh-start, explicit corrupt-data rejection.
const citizens=Array.from({length:18},(_,i)=>({identity:i,alive:true,absent:0}));
const payload=(mode,wave)=>({mode,wave,score:150,lives:2,hero:'ace',citizens,extras:{growth:{version:1,levels:{speed:1},lastChoiceWave:1}}});
for(const [mode,wave] of [['campaign',1],['mini',2],['fortress',3],['endless',52]]){
 a.p.startRun(mode);assert(a.p.saveCheckpoint(payload(mode,wave)));a.p.suspendRun();
}
const previous=a.p.checkpoint('endless');
a.p.startRun('campaign');assert.equal(a.p.checkpoint('campaign'),null);assert.equal(a.p.checkpoint('endless').runKey,previous.runKey);
assert.equal(a.p.checkpoint('soccer'),null);assert.equal(a.p.saveCheckpoint(payload('soccer',1)),false);
a=boot();assert.equal(a.p.checkpoint('endless').extras.growth.levels.speed,1);assert(a.p.resumeRun('endless',previous.runKey));
blocked=true;assert.equal(a.p.saveCheckpoint(payload('endless',53)),false);assert.equal(a.p.checkpoint('endless').wave,52,'only a written save is shown as available');
blocked=false;
const corrupted=read();corrupted.checkpoints.endless.citizens[1].identity=corrupted.checkpoints.endless.citizens[0].identity;
saved.set('zz-growth-v1',JSON.stringify(corrupted));a=boot();
assert.equal(a.p.checkpoint('endless'),null,'corrupt checkpoints do not compromise legacy permanent data');assert(a.p.checkpoint('mini'));assert.equal(a.p.chips(),prior+10);
console.log('PASS checkpoint: stage-entry capture, atomic reward/next-stage transaction, pause/menu/reload continue, exact citizens and hero, stable claim keys, result cleanup, four mode slots, no soccer, unavailable storage and corruption guards.');

// Defense opening keeps the actual installed survivors and total materials, not
// a second grant of the stage allowance after interruption/reload.
const F=a.win.ZZFortress;
const defense={version:1,stage:4,stock:7,selectedBuild:'ice',refund:2,bonus:8,healed:3,walls:[['wall',2,8],['bollard',3.5,8],['ice',8,10]]};
const freshFoes=[{x:50,y:100,w:16,h:22}];assert(F.restoreCheckpoint(freshFoes,4,defense));assert.equal(freshFoes.length,0);
assert.equal(F.getWallCount(),3);assert.equal(F.getStock(),7);assert.equal(F.getBuildType(),'ice');
const expected=F.checkpoint(5,true);assert.equal(expected.stock,16);
F.begin([],5);assert.equal(F.getStock(),16);assert.equal(F.getWallCount(),3);
assert(F.restoreCheckpoint([],5,expected));assert.equal(F.getStock(),16,'resume cannot replenish the same wave twice');
assert.equal(F.getWallHP(8,10),56);
assert.equal(F.restoreCheckpoint([],5,{...expected,walls:[['wall',0,0],['ice',0,0]]}),false);
assert.equal(F.getStock(),16,'malformed defense checkpoint cannot partially mutate the board');
console.log('PASS defense checkpoint: structures, validated half-grid, material balances, exact projected stock and no duplicated stage supply.');

// Interrupted Endless reward choices keep the same cards, no new reward,
// and the selected rank restores without a second choice or a second heal.
a.p.startRun('fortress');a.p.grant('wave',3,10,0);a.p.finishRun(0,0,'ace');
a.run("start('endless',false)");assert.equal(a.run('wave'),51);
const G=a.win.ZZEndlessGrowth;
G.offer(1,1,()=>0);
a.run("lives=2;score=230;foes=[];beginClear()");
let pending=a.p.checkpoint('endless');assert.equal(pending.wave,52);assert.equal(pending.pendingGrowth,1);
assert.deepEqual(Array.from(pending.extras.growth.pending.ids),['attack','guard','speed']);
const growthCoins=a.p.garage().tickets,growthXP=a.p.garage().xp[0],growthChips=a.p.chips(),growthKey=pending.runKey;
a=boot();a.dom();a.run("start('endless')");
let resume=a.body.children.find(n=>n.id==='zz-checkpoint-dialog');assert(resume&&resume.open);resume.children[4].onclick();
let reward=a.body.children.find(n=>n.id==='endless-growth-dialog');
assert(reward&&reward.open);assert.equal(a.run('mode'),'stageLoading');assert.equal(a.run('wave'),52);
assert.deepEqual(reward.children[3].children.map(n=>n.dataset.perk),['attack','guard','speed']);
reward.children[3].children[0].listeners.click();
assert.equal(a.run('mode'),'playing');assert.equal(a.run('wave'),52);assert.equal(a.run('score'),730);assert.equal(a.run('lives'),2);assert.equal(a.win.ZZFortress.getWallCount(),0);
assert.equal(a.win.ZZEndlessGrowth.level('attack'),1);
pending=a.p.checkpoint('endless');assert.equal(pending.pendingGrowth,0);assert.equal(pending.extras.growth.lastChoiceWave,1);assert.equal(pending.extras.growth.levels.attack,1);
assert.equal(a.p.garage().tickets,growthCoins);assert.equal(a.p.garage().xp[0],growthXP);assert.equal(a.p.chips(),growthChips);
assert.equal(a.p.grant('wave',1,10,0),false);
a=boot();a.dom();a.run("start('endless')");resume=a.body.children.find(n=>n.id==='zz-checkpoint-dialog');resume.children[4].onclick();
assert.equal(a.run('wave'),52);assert.equal(a.run('mode'),'playing');assert.equal(a.win.ZZEndlessGrowth.level('attack'),1);
assert(!a.body.children.some(n=>n.id==='endless-growth-dialog'&&n.open));assert.equal(a.p.checkpoint('endless').runKey,growthKey);
assert.equal(a.p.garage().xp[0],growthXP);assert.equal(a.p.garage().tickets,growthCoins);
a.run("pause();backToSelection();start('endless',false)");
assert.equal(a.run('wave'),51);assert.equal(a.win.ZZEndlessGrowth.level('attack'),1);assert.notEqual(a.p.checkpoint('endless').runKey,growthKey);
console.log('PASS integrated Endless reload before/after confirmed perk: identical choices, exact rank/hearts/score, no repeated choice, no walls, no duplicated chip/coin/XP, explicit new run preserves growth.');

// Full game Defense boundary: prepare and place, clear, then restore the
// projected healed survivors/materials from the next-stage checkpoint.
a.p.startRun('mini');a.p.grant('wave',3,10,0);a.p.finishRun(0,0,'ace');
a.run("mode='menu';start('fortress',false)");assert.equal(a.run('mode'),'building');
const B=a.win.ZZFortress;
const ev={clientX:200,clientY:350,pointerId:1,pointerType:'mouse',button:0};
const canvasControl=a.el('game');assert(B.down(ev,canvasControl));B.finish({...ev,type:'pointerup'},canvasControl);
assert.equal(B.getWallCount(),1);assert.equal(B.getStock(),15);
a.run("fortress.deploy(foes);mode='playing';saveCheckpointBoundary();score=600;foes=[];beginClear()");
const def=a.p.checkpoint('fortress');assert.equal(def.wave,2);assert.equal(def.extras.fortress.stock,23);assert.equal(def.extras.fortress.walls.length,1);
const defCoins=a.p.garage().tickets,defXP=a.p.garage().xp[0];
a=boot();a.dom();a.run("start('fortress')");resume=a.body.children.find(n=>n.id==='zz-checkpoint-dialog');resume.children[4].onclick();
assert.equal(a.run('mode'),'building');assert.equal(a.run('wave'),2);assert.equal(a.win.ZZFortress.getWallCount(),1);assert.equal(a.win.ZZFortress.getStock(),23);
assert.equal(a.p.garage().tickets,defCoins);assert.equal(a.p.garage().xp[0],defXP);assert.equal(a.p.grant('wave',1,10,0),false);
console.log('PASS full game Defense checkpoint: the installed wall carries to next-stage builder with exactly one supply, unchanged XP/coins on reload.');

// Persistent catalog: all 22 purchased abilities plus six existing perks can
// coexist without modifying the ordinary permanent upgrade or currency.
a=boot();a.p.startRun('endless');const ranker=a.win.ZZEndlessGrowth;
assert.equal(ranker.defs.length,28);
assert(a.p.defs.every(d=>ranker.defs.some(g=>g.id===d.id&&g.cap===3)));
const firstRank=a.p.endlessRank('attack');
const baseChips=a.p.chips(),baseLevels=JSON.stringify(a.p.debug().levels);
for(let i=1;i<=100;i++){
 const offered=ranker.offer(i,0,()=>0);
 if(!offered.length)continue;
 const d=ranker.defs.find(d=>d.id===offered[0]);assert(d&&ranker.level(d.id)<d.cap);
 const before=ranker.snapshot();
 const base={...payload('endless',i+51),pendingGrowth:i,extras:{growth:before}};
 assert(a.p.saveCheckpoint(base));
 const nextRank=ranker.level(d.id)+1;
 const chosen={...before,lastChoiceWave:i,pending:null,levels:{...before.levels,[d.id]:nextRank}};
 assert(a.p.commitEndlessGrowth({...base,pendingGrowth:0,extras:{growth:chosen}},{id:d.id,wave:i,level:nextRank}));
 assert(!a.p.commitEndlessGrowth({...base,pendingGrowth:0,extras:{growth:chosen}},{id:d.id,wave:i,level:nextRank}));
 assert(ranker.restore(chosen));
}
assert(ranker.defs.every(d=>ranker.level(d.id)===d.cap));
assert.equal(JSON.stringify(a.p.debug().levels),baseLevels);assert.equal(a.p.chips(),baseChips);
assert.equal(ranker.offer(101,0).length,0);
assert.equal(ranker.offer(102,1)[0],'heal');
for(const stage of [51,100,500,1000,100001,1000001]){
 const cp={...payload('endless',stage+50),extras:{growth:ranker.snapshot()}};
 assert(a.p.saveCheckpoint(cp),String(stage));
 const stale=a;
 a=boot();assert.equal(a.p.checkpoint('endless').wave,stage+50);
 assert(a.p.resumeRun('endless',a.p.checkpoint('endless').runKey));
 a.run("startPrepared('endless',"+JSON.stringify(a.p.checkpoint('endless'))+")");
 assert.equal(a.run('wave'),stage+50);assert.equal(a.run('runMode'),'endless');assert.equal(a.run('fortress.getWallCount()'),0);
 assert(a.run('foes.length')>0&&a.run('foes.length')<100);
 a.run("clearSkills();activate('dual');activate('triple');activate('power');activate('fire')");
 assert(a.run('balls.length')<=6&&a.run('active.fire')<60);
 a.run("foes=[];lives=maxHeroLives();mode='playing';beginClear()");
 assert.equal(a.p.checkpoint('endless').wave,stage+51);
 assert.equal(a.p.checkpoint('endless').pendingGrowth,0);
 a.run("update(.5);update(1.5)");
 assert.equal(a.run('wave'),stage+51,'MAX ranks must not block physical next-stage transition');
 assert.equal(a.run('mode'),'playing');
 assert(!stale.p.saveCheckpoint(cp),'stale tab must not overwrite newer growth/checkpoint');
}
console.log('PASS all 28 rank caps and all 22 catalog skills, independent wallet, high-stage opening+clear+checkpoint at 51/100/500/1000/100001/1000001, bounded multi-ball, stale writes rejected.');

// Import a real v764-format checkpoint only once, preserve permanent wallet,
// then ensure maxed permanent upgrades coexist with all Endless rank caps.
const complete=read();
const persistent=complete.endlessProgress;
const v764={...complete,checkpoints:{...complete.checkpoints,endless:{...complete.checkpoints.endless,extras:{growth:{version:1,levels:{life:2,guard:3,attack:4},lastChoiceWave:9,pending:null}},pendingGrowth:0}}};
delete v764.endlessProgress;saved.set('zz-growth-v1',JSON.stringify(v764));
let migrated=boot();assert.equal(migrated.p.endlessRank('life'),2);assert.equal(migrated.p.endlessRank('attack'),4);assert.equal(migrated.p.chips(),complete.chips);
migrated.p.startRun('endless');assert.equal(read().endlessProgress.levels.attack,4);
migrated=boot();assert.equal(migrated.p.endlessRank('attack'),4);
const stacked={...complete,endlessProgress:persistent,levels:Object.fromEntries(a.p.defs.map(d=>[d.id,5])),checkpoints:{}};
saved.set('zz-growth-v1',JSON.stringify(stacked));a=boot();
for(const mode of ['campaign','mini','fortress','endless']){
 a.run("mode='menu';startPrepared('"+mode+"')");
 assert(a.p.defs.every(d=>a.p.level(d.id)===5));
 assert.equal(a.run("endlessSkillRank('fire')"),mode==='endless'?3:0);
 a.run("clearSkills();activate('dual');activate('triple');activate('power');activate('fire');activate('slow');activate('pierce');activate('shield');activate('bazooka')");
 assert(a.run('balls.length')<=6);assert(a.run('Object.values(active).every(v=>v>0&&v<60)'));
 assert(a.run("fireProfile(5).maxActive")===20);assert(a.run("fireProfile(5).directTargets")===8);
 assert(a.run("fireProfile(5).directRadius")===(mode==='endless'?218:200));
 assert.equal(a.run("maxHeroLives()"),a.run("hero().lives")+(mode==='endless'?2:0));
}
console.log('PASS one-time v764 import and all LV5 permanent × maximum Endless ranks: duration limits, burn caps, six-ball limit and scope across all four combat modes.');
