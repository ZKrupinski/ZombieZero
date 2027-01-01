'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('dist/zombie-soccer.html','utf8'),view=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
const source=view.slice(view.indexOf('const assetSources='),view.indexOf('function pause(force)'));
assert(source.length>1000&&html.includes('html:not([data-soc-visible="true"]) .stage{visibility:hidden;pointer-events:none}'));
assert.match(html,/<progress id="soc-load-meter"[^>]+max="100"/);
assert.match(html,/<progress id="soc-rematch-meter"/);
assert.match(html,/src="data:image\/webp;base64,/);
assert.match(html,/loading-shell-ready/);
assert.match(html,/<script defer src="zombie-soccer-view\.js\?v=\d{3}"/);
assert(!html.includes('rel="preload" as="image" href="./soccer-roster')&&!html.includes('rel="preload" as="image" href="./soccer-white-bag'));
const img=name=>({src:'https://example.test/'+name,complete:true,naturalWidth:128,decode:async()=>{}});
const pitch={replaceWith(next){replaced.push(next.src);}},replaced=[],ballArt=img('ball'),goals=['a','b'].map(img),impactHD=img('impact');
const atlas={image:img('icons'),keys:['fire','pierce','power','dual','triple'],ready:true};
let gates=new Map(),clubLoads=[],heroLoads=[],commits=[],painted=[],pairs=[[0,4],[7,10]],window={ZZItemIcons:atlas,ZZSpriteGeometry:{r:{walkUnion:[0,0,10,10]}}};
const assets=new Map(),gfile=name=>{if(!assets.has(name)){const im=img(name);im.decode=()=>gates.get(name)?.promise??Promise.resolve();im.setAttribute=()=>{};im.replaceWith=next=>replaced.push(next.src);assets.set(name,im);}return assets.get(name);};
const gate=name=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});gates.set(name,{promise,resolve,reject});return gates.get(name);};
const node=()=>({hidden:false,toggleAttribute(name,v){if(name==='value'&&!v)this.value=undefined;}}),nodes=new Map(),root={dataset:{}},c={closest:()=>({removeAttribute(){}}),focus(){}};
let now=1000;
const ctx={window,Date:{now:()=>now},document:{hidden:false,fonts:{load:async()=>[{}]}},root,c,location:{href:'https://example.test/game/'},URL,options:{open:false},
 setTimeout,clearTimeout,console:{warn(){}},$:id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);},tr:(_,ko)=>ko,
 S:{CLUBS:Array.from({length:11},(_,i)=>i===0?{}:{asset:'r'}),SUPERS:atlas.keys,make:(seed,seconds,heroes,pair)=>{commits.push({seed,heroes,pair});return {pair}},difficultyForStreak:()=>1},
 pitch,ballArt,goals,impactHD,matchImpact:null,impactSmall:null,scoreFont:'400 27px "Press Start 2P"',
 sharpImage:im=>!!im?.complete&&im.naturalWidth>0,art:gfile,
 clubImage:k=>{clubLoads.push(k);return gfile('club-'+k);},
 keeperSheets:id=>{heroLoads.push(id);return [gfile(id+'-idle'),gfile(id+'-attack'),0];},
 prepareNextClubs(){const pair=pairs.shift();assert(pair);return {seed:pair[0]+240,pair};},
 chosen:{id:'ace'},matchRivals:[{id:'ruby'},{id:'liam'}],MATCH_SECONDS:90,
 prepared:null,wantsMatch:false,hasMatch:false,lastClubs:[],lastRival:null,match:null,state:null,winStreak:0,acc:0,comicBeat:0,inputX:null,ptr:null,playing:false,paused:false,seen:0,
 fitRenderSurface(){},render(){painted.push({state:ctx.state,wasVisible:root.dataset.socVisible==='true'});},menu(){},
 itemBirths:null,soundAt:new Map(),paths:new Map(),netImpulse:[],keeperVictoryAge:[Infinity,Infinity],goalLabels:[{age:1,color:"red"},{age:.5,color:"blue"}],pulses:[],sparks:[],banners:[],impactFX:[],scoreBoards:[],keys:new Set(),scoredBalls:[],retiredBalls:[],resultHold:0,goldenBallId:null};
vm.createContext(ctx);vm.runInContext(source,ctx);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 vm.runInContext("pitchDeck=['moon','harbor']",ctx);
 const delay=gate('club-4'),firstField=gate('./soccer-pitches/harbor.webp?v=699-v712-approved-pitches');
 let coverReady;window.ZZSoccerLoadingReady=new Promise(resolve=>{coverReady=resolve});
 ctx.location.href='https://example.test/game/?entryAt=500';ctx.start();await flush();ctx.revealMatch();
 assert(assets.has('./soccer-pitches/harbor.webp?v=699-v712-approved-pitches'));assert(!assets.has('./soccer-pitches/moon.webp?v=699-v712-approved-pitches'));
 assert.equal(replaced.length,0);
 const meter=nodes.get('soc-load-meter');
 const percent=meter.value;
 assert.ok(percent>0&&percent<100,'progress counts decoded resources');
 assert.equal(nodes.get('soc-load-percent').textContent,percent+'%');
 assert.deepEqual(clubLoads,[0,4]);assert.equal(heroLoads.length,2);assert.equal(commits.length,0);assert.equal(root.dataset.socVisible,undefined);
 delay.resolve();await flush();ctx.revealMatch();assert.equal(replaced.length,0);assert.ok(meter.value>percent&&meter.value<100);
 firstField.resolve();await flush();ctx.revealMatch();assert.equal(replaced.length,0,'ready assets still wait on illustrated cover');
 now+=500;ctx.revealMatch();assert.equal(replaced.length,0,'match waits until complete artwork/title reveal');
 coverReady(now);await flush();now+=1999;ctx.revealMatch();assert.equal(replaced.length,0);now++;ctx.revealMatch(); // full composed cover was visible for two seconds
 assert.equal(root.dataset.socPitch,'harbor');assert.equal(replaced.length,1);
 assert.equal(root.dataset.socVisible,'true');assert.equal(painted[0].wasVisible,false);assert.deepEqual(ctx.goalLabels,[null,null]);
 assert.deepEqual(commits[0].pair,[0,4]);
 const old=ctx.state,late=gate('./soccer-pitches/moon.webp?v=699-v712-approved-pitches');ctx.playing=false;ctx.prepareMatch();await flush();
 assert.deepEqual(clubLoads,[0,4,7,10]);assert.equal(ctx.state,old);
 ctx.start();ctx.revealMatch();assert.equal(ctx.state,old);assert.equal(nodes.get('soc-rematch-meter').hidden,false);assert.ok(nodes.get('soc-rematch-meter').value<100);
 late.reject(new Error('missing'));await flush();await flush();
 assert.equal(ctx.prepared.status,'failed');ctx.revealMatch();assert.equal(ctx.state,old);assert.equal(nodes.get('soc-rematch-meter').hidden,true);assert.equal(nodes.get('soc-retry').hidden,false);
 assert.equal(replaced.length,1);assert.equal(root.dataset.socPitch,'harbor');
 gates.delete('./soccer-pitches/moon.webp?v=699-v712-approved-pitches');ctx.start(true);await flush();ctx.revealMatch();assert.equal(replaced.length,1,'retry also holds cover');now+=2000;ctx.revealMatch();
 assert.deepEqual(commits.map(s=>s.pair),[[0,4],[7,10]]);
 assert.equal(replaced.length,2);assert.equal(root.dataset.socPitch,'moon');
 const rounds=vm.runInContext(`pitchDeck=[]; Array.from({length:30},()=>{const p=nextPitch();lastPitchId=p.id;return p.id;})`,ctx);
 for(let i=0;i<30;i+=10)assert.equal(new Set(rounds.slice(i,i+10)).size,10);
 for(let i=1;i<30;i++)assert.notEqual(rounds[i],rounds[i-1]);
 assert.equal(commits.length,2);assert.equal(ctx.playing,true);
 console.log('PASS v684: selected match only, completed-asset meter, hidden first paint, no early next match, strict error and same-plan retry');
})().catch(e=>{console.error(e);process.exitCode=1});
