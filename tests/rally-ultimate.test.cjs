'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const a=require('../dist/rally-ultimate.js'),heroes=require('../dist/hero-expansion-v759.js');
const old=['ace','ruby','liam','mechanic','scarlet','luna','bunny','zero','riot','yuki','peach'];
assert.equal(new Set(Object.keys(a.map)).size,35);
for(const id of [...old,...heroes.ids])assert.ok(a.groups[a.map[id]],id);
assert.equal(new Set(Object.values(a.map)).size,5);
for(const m of ['campaign','mini','fortress','endless']){
 a.reset();
 const balls=Array.from({length:6},()=>({}));
 // Six concurrent returns charge exactly once. First return that reaches
 // full only arms readiness; the next separately timed return spends it.
 for(let i=0;i<9;i++){
  for(const b of balls)assert.equal(a.onReturn(m,'playing','ruby',b,i, '#fff999'),null);
 }
 assert.equal(a.snapshot().charge,100);
 assert.equal(a.onReturn(m,'playing','ruby',balls[0],8.1),null);
 const shot=a.onReturn(m,'playing','ruby',balls[1],9,'#aabbcc');
 assert.equal(shot.profile,a.groups.drive);assert.equal(shot.color,'#aabbcc');
 assert.equal(a.snapshot().charge,0);
 assert.equal(a.consume(m,'playing',balls[0],9.2),null);
 assert.equal(a.consume(m,'playing',balls[1],9.2),shot);
 assert.equal(a.consume(m,'playing',balls[1],9.2),null);
 assert.equal(a.onDirectKill(m,'playing',10,true),false);
 assert.equal(a.onDirectKill(m,'playing',10),true);
 for(let i=0;i<5;i++)assert.equal(a.onDirectKill(m,'playing',10.1),false);
 assert.equal(a.snapshot().charge,3);
 a.restore({version:1,charge:100});
 a.onReturn(m,'playing','ace',balls[0],11);
 assert.equal(a.consume(m,'playing',balls[0],16),null);
 a.restore({version:1,charge:100});
 a.onReturn(m,'playing','ace',balls[0],21);
 a.clearBall(balls[0]);assert.equal(a.consume(m,'playing',balls[0],21.4),null);
 a.restore({version:1,charge:52});
 a.clearStage();assert.equal(a.snapshot().charge,52);
 a.miss();assert.equal(a.snapshot().charge,34);
 a.reset();assert.equal(a.snapshot().charge,0);
 a.restore({version:1,charge:76});assert.equal(a.snapshot().charge,76);
 a.restore({version:1,charge:999});assert.equal(a.snapshot().charge,100);
 a.restore({version:1,charge:NaN});assert.equal(a.snapshot().charge,0);
 a.restore({version:2,charge:100});assert.equal(a.snapshot().charge,0);
}
a.reset();for(const scene of ['paused','menu','stageComic','stageLoading','over','building']){
 assert.equal(a.onReturn('campaign',scene,'ace',{},1),null);assert.equal(a.onDirectKill('campaign',scene,1),false);
}
for(const scene of ['playing','paused']){assert.equal(a.onReturn('soccer',scene,'ace',{},1),null);assert.equal(a.onDirectKill('soccer',scene,1),false)}
const e={hidden:true,dataset:{},attrs:{},setAttribute(k,v){this.attrs[k]=v},style:{}},fill={style:{}},doc={getElementById(id){return id==='rally-ultimate-meter'?e:id==='rally-ultimate-fill'?fill:null}};
a.restore({version:1,charge:100});a.render(doc,'campaign','playing','ace','en','#aabbcc');
assert.equal(e.hidden,false);assert.equal(e.dataset.ready,'1');assert.equal(e.attrs['aria-valuenow'],'100');assert.ok(e.attrs['aria-label'].includes('Next racket return activates'));assert.equal(fill.style.width,'100%');
a.render(doc,'campaign','paused','ace','en','#aabbcc');assert.equal(e.hidden,true);
a.render(doc,'campaign','playing','ace','ja','#aabbcc');assert.equal(e.hidden,false);assert.equal(e.dataset.ready,'1');assert.ok(e.attrs['aria-label'].includes('次の返球で発動'));
a.render(doc,'soccer','playing','ace','en','#aabbcc');assert.equal(e.hidden,true);
const g=fs.readFileSync('dist/game.js','utf8'),h=fs.readFileSync('dist/index.html','utf8'),sw=fs.readFileSync('dist/sw.js','utf8');
assert.ok(g.includes('ZZRallyUltimate?.onReturn(runMode,mode,hero().id,b,clock,hero().accent)'));
assert.ok(g.includes('ZZRallyUltimate?.consume(runMode,mode,b,clock)'));
assert.ok(g.includes('ZZRallyUltimate?.reset();')&&g.includes('ZZRallyUltimate?.restore?.(saved.extras?.rally)')&&g.includes('extras.rally=rally'));
assert.ok(g.includes('ZZRallyUltimate?.onDirectKill'));
assert.ok(g.includes('ZZRallyUltimate?.miss()'));
assert.ok(h.indexOf('rally-ultimate.js?v=2')<h.indexOf('<script src="game.js?'));
assert.ok(h.includes('id="rally-ultimate-meter" hidden role="progressbar"'));assert.ok(h.includes('class="rally-bolt" aria-hidden="true"'));assert.ok(!h.includes('>RALLY</span>'));assert.ok(!g.includes("'RALLY!'"));
assert.ok(sw.includes("'./rally-ultimate.js?v=2'"));
assert.ok(!fs.readFileSync('dist/zombie-soccer.html','utf8').includes('rally-ultimate'));
console.log('PASS: 35 identities / 5 ultimate archetypes, four modes, six-ball charge dedup, next-return activation, one-shot/expiry/miss, snapshot validation, paused and Soccer isolation');
