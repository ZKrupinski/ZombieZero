'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const noop=()=>{},els={},saved={};
const ctx=new Proxy({},{get:(o,k)=>o[k]??noop,set:(o,k,v)=>(o[k]=v,true)});
const nodes=[];
function el(id){
 const out={id,textContent:'',innerHTML:'',style:{setProperty:noop},hidden:false,open:false,dataset:{},onclick:noop,
  listeners:{},children:[],classList:{add:noop,remove:noop},setAttribute:noop,
  addEventListener(event,cb){this.listeners[event]=cb},appendChild(n){this.children.push(n);return n},
  remove(){this.removed=true;this.open=false},getContext:()=>ctx,getBoundingClientRect:()=>({width:450,height:710,left:0,top:0}),setPointerCapture:noop};
 if(id==='dialog'){out.showModal=function(){this.open=true};out.close=function(){this.open=false;this.listeners.close?.()}}
 return out;
}
const math=Object.create(Math);math.random=()=>.001;
const sandbox={navigator:{},document:{getElementById:id=>els[id]??=el(id),addEventListener:noop,createElement:tag=>{const node=el(tag);nodes.push(node);return node}},window:{addEventListener:noop},localStorage:{getItem:k=>saved[k]||null,setItem:(k,v)=>{saved[k]=v}},Path2D:class{},requestAnimationFrame:noop,setTimeout:()=>0,clearTimeout:noop,Math:math,console};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('dist/endless-growth.js','utf8'),sandbox);
vm.runInContext(fs.readFileSync('dist/fortress-mode.js','utf8'),sandbox);
vm.runInContext(fs.readFileSync('dist/game.js','utf8'),sandbox);
const r=expr=>vm.runInContext(expr,sandbox),G=sandbox.window.ZZEndlessGrowth;
const plain=x=>JSON.parse(JSON.stringify(x));
// Seven new original raster assets (six unique ranks plus heal), no reused
// standard catalogue icon and no text/count on the compact marquee.
assert.deepEqual(plain(G.defs.filter(d=>d.asset).map(d=>d.asset)),['strike','wide-racket','turbo','stopwatch','toxin-filter','extra-life']);
for(const name of ['strike','wide-racket','turbo','stopwatch','toxin-filter','extra-life','recovery']){
 const icon=fs.readFileSync('dist/assets/ui/endless-exclusive/'+name+'.webp');assert.equal(icon.toString('ascii',0,4),'RIFF');assert.equal(icon.toString('ascii',8,12),'WEBP');
}
const egSource=fs.readFileSync('dist/endless-growth.js','utf8'),egCss=fs.readFileSync('dist/endless-growth.css','utf8');
assert(!egSource.includes("add(hud,'b','E+')")&&!egSource.includes("add(hud,'b','+'"));assert(egCss.includes('translateX(-50%)')&&egCss.includes('prefers-reduced-motion'));

assert.deepEqual(plain(G.offer(1,0,()=>0)),['attack','guard','speed']);
const unresolved=JSON.stringify(G.snapshot());
assert.equal(G.choose('life',1),null,'unoffered option cannot be selected');
assert.equal(G.restore(JSON.parse(unresolved)),true);
assert.deepEqual(plain(G.offer(1,0,()=>.999)),['attack','guard','speed'],'resume preserves exact offer');
assert.equal(G.choose('attack',1).level,1);assert.equal(G.choose('guard',1),null,'repeat click is a no-op');
assert.equal(G.bonus('attack'),8);
const chosen=plain(G.snapshot());
assert.equal(chosen.lastChoiceWave,1);assert.equal(chosen.pending,null);
assert(!G.restore({...chosen,levels:{attack:-1}}));
assert(G.restore({...chosen,lastChoiceWave:0}),'persistent ranks are not tied to current run ordinal');
assert(!G.restore({...chosen,pending:{wave:2,ids:['attack','attack']}}));
assert.equal(G.bonus('attack'),8,'malformed snapshots leave current build untouched');
G.reset();assert.equal(G.bonus('attack'),8);
r("start('endless')");
assert.equal(r('wave'),51);assert.equal(r('fortress.getWallCount()'),0);assert.equal(r('hasEndlessStructures()'),false);
assert.equal(G.bonus('attack'),8);
sandbox.document.body=el('body');
r("foes=[foes[0]];enemyDeath(foes[0],false);enemyDeaths[0].split=enemyDeaths[0].freeze+.72;foes=[];beginClear()");
assert.equal(G.pendingFor(1),true,'rolled at clear to prevent checkpoint reroll');
assert.equal(G.level('attack'),1,'clear alone never grants selected growth');
const initialScore=r('score');
r('update(.35)');
assert.equal(G.isOpen(),false,'dialog does not obscure last death');
assert.equal(r('wave'),51);
r('update(1);update(.35)');
assert.equal(G.isOpen(),true);assert.equal(r('wave'),51);assert.equal(r('nextStageLoad'),null,'no next-stage loader until choice');
const currentTime=r('clock'), currentSurvival=r('endlessSurvival');
r('update(10);pause()');
assert.equal(r('clock'),currentTime);assert.equal(r('endlessSurvival'),currentSurvival);assert.equal(r('mode'),'endlessShift');assert.equal(r('score'),initialScore);
const dlg=nodes.findLast(n=>n.id==='endless-growth-dialog'&&n.open);
const buttons=dlg.children.find(n=>n.className==='eg-options').children;
assert.equal(buttons.length,3);const pick=buttons.find(b=>b.dataset.perk==='attack');assert(pick);
pick.listeners.click();pick.listeners.click();
assert(!G.isOpen());assert.equal(G.bonus('attack'),16);assert.equal(r('wave'),51);assert.equal(r('score'),initialScore);
r('update(.016);update(1.5)');assert.equal(r('wave'),52);assert.equal(r('mode'),'playing');assert.equal(r('score'),initialScore+500);assert.equal(r('fortress.getWallCount()'),0);
assert.equal(G.bonus('attack'),16);
// Real gameplay hooks: same character, active run levels and no garage mutations.
const levels={attack:2,guard:1,speed:1,duration:1,resist:1,life:1};
assert(G.restore({version:1,levels,lastChoiceWave:7}));
assert.equal(r('maxHeroLives()'),r('hero().lives')+1);
assert.equal(r("racketReach(0)"),r('hero().paddle')+3);
sandbox.window.ZZGarage={combatStats:()=>({guard:65})};
sandbox.window.ZZHeroPlay={reach:(base,id,b)=>base+Math.min(47,b)};
assert.equal(r("racketReach(0)"),r('hero().paddle')+47+3,'run growth is independent of permanent equipment reach cap');
delete sandbox.window.ZZGarage;delete sandbox.window.ZZHeroPlay;
r('clearSkills();car=225;target=300;update(.01)');
assert(Math.abs(r('car')-(225+r('hero().speed')*1.06*.01))<.001);
r("poison=0;groggyTime=0;clearSkills();blockHostileShot({type:'trash',enemyScale:1},225,PY)");
assert(Math.abs(r('poison')-20*(1-r('hero().resist')/100)*.93)<.001);
r("activate('power')");assert(Math.abs(r('active.power')-14*1.08)<.001);
r('foes=[{x:170,y:220,w:33,h:44,form:0,kind:0,seed:1,hp:100,max:100}];clearSkills();Math.random=()=>.999;hit(foes[0]);');
assert(Math.abs(r('foes[0].hp')-(100-r('hero().damage')*1.16))<.00001);
sandbox.document.body=null;
r("start('campaign')");
assert.equal(G.bonus('attack'),16);assert.equal(r('maxHeroLives()'),r('hero().lives'));assert.equal(r('wave'),1);
r("start('endless')");assert.equal(r('wave'),51);assert.equal(G.level('life'),1);assert.equal(r('fortress.getWallCount()'),0);
for(let stage=1;stage<=100;stage++){
 const ids=G.offer(stage,0,()=>0);if(ids.length){assert.equal(new Set(ids).size,ids.length);G.choose(ids[0],stage)}
}
for(const d of G.defs)assert(G.level(d.id)>=d.cap);
const capped=plain(G.snapshot());
assert(G.restore({...capped,lastChoiceWave:100,pending:null}));
const ids=G.offer(101,0,()=>0);assert.equal(ids.length,3);
const chosenRank=G.level(ids[0]);const oldMaster=G.masteryMultiplier('ball');
assert.equal(G.choose(ids[0],101).level,chosenRank+1);
assert(G.masteryMultiplier('ball')>oldMaster);
assert.equal(G.offer(102,2,()=>0).length,3);
assert.equal(G.bonus('life'),2);
assert.equal(G.baseRank('attack'),5);
assert.equal(G.bonus('attack'),40);
assert(G.restore({version:3,levels:{attack:1000000,guard:1000000,speed:1000000,life:1000000,resist:1000000},lastChoiceWave:0,pending:null}));
assert(Number.isFinite(G.masteryMultiplier('ball'))&&G.masteryMultiplier('ball')>100);
assert.equal(G.bonus('guard'),15);assert.equal(G.bonus('speed'),30);assert.equal(G.bonus('life'),2);assert.equal(G.bonus('resist'),35);

const source=fs.readFileSync('dist/game.js','utf8');
assert(!/fortress\??\.setupEndless/.test(source));
assert(source.includes("yukiDriveMultiplier()*(1+endlessRunBonus('speed')/100)"));
assert(!Object.keys(saved).some(key=>key.includes('endless-growth')),'growth never directly writes permanent storage');
console.log('PASS ENDLESS: deterministic bounded picks, checkpoint offer/restore, no duplicate award, death gate, frozen time, next loading after pick, effective stats and mode reset');
