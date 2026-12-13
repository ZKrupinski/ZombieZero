'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('dist/zombie-soccer.html','utf8'),view=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
const source=view.slice(view.indexOf('const assetSources='),view.indexOf('function pause(force)'));
assert(source.length>1000&&html.includes('html:not([data-soc-visible="true"]) .stage{visibility:hidden;pointer-events:none}'));
assert(!html.includes('rel="preload" as="image" href="./soccer-roster')&&!html.includes('rel="preload" as="image" href="./soccer-white-bag'));
const img=name=>({src:'https://example.test/'+name,complete:true,naturalWidth:128,decode:async()=>{}});
const pitch=img('pitch'),ballArt=img('ball'),goals=['a','b'].map(img),impactHD=img('impact');
const atlas={image:img('icons'),keys:['fire','pierce','power','dual','triple'],ready:true};
let gates=new Map(),clubLoads=[],heroLoads=[],commits=[],painted=[],pairs=[[0,4],[7,10]],window={ZZItemIcons:atlas,ZZSpriteGeometry:{r:{walkUnion:[0,0,10,10]}}};
const assets=new Map(),gfile=name=>{if(!assets.has(name)){const im=img(name);im.decode=()=>gates.get(name)?.promise??Promise.resolve();assets.set(name,im);}return assets.get(name);};
const gate=name=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});gates.set(name,{promise,resolve,reject});return gates.get(name);};
const node=()=>({hidden:false,toggleAttribute(){}}),nodes=new Map(),root={dataset:{}},c={closest:()=>({removeAttribute(){}}),focus(){}};
const ctx={window,document:{hidden:false,fonts:{load:async()=>[{}]}},root,c,location:{href:'https://example.test/game/'},URL,options:{open:false},
 setTimeout,clearTimeout,console:{warn(){}},$:id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);},tr:(_,ko)=>ko,
 S:{CLUBS:Array.from({length:11},(_,i)=>i===0?{}:{asset:'r'}),SUPERS:atlas.keys,make:(seed,seconds,heroes,pair)=>{commits.push({seed,heroes,pair});return {pair}},difficultyForStreak:()=>1},
 pitch,ballArt,goals,impactHD,matchImpact:null,impactSmall:null,scoreFont:'400 27px "Press Start 2P"',
 sharpImage:im=>!!im?.complete&&im.naturalWidth>0,art:img,
 clubImage:k=>{clubLoads.push(k);return gfile('club-'+k);},
 keeperSheets:id=>{heroLoads.push(id);return [gfile(id+'-idle'),gfile(id+'-attack'),0];},
 prepareNextClubs(){const pair=pairs.shift();assert(pair);return {seed:pair[0]+240,pair};},
 chosen:{id:'ace'},matchRivals:[{id:'ruby'},{id:'liam'}],MATCH_SECONDS:90,
 prepared:null,wantsMatch:false,hasMatch:false,lastClubs:[],lastRival:null,match:null,state:null,winStreak:0,acc:0,comicBeat:0,inputX:null,ptr:null,playing:false,paused:false,seen:0,
 fitRenderSurface(){},render(){painted.push({state:ctx.state,wasVisible:root.dataset.socVisible==='true'});},menu(){},
 itemBirths:null,soundAt:new Map(),paths:new Map(),netImpulse:[],pulses:[],sparks:[],banners:[],impactFX:[],scoreBoards:[],keys:new Set()};
vm.createContext(ctx);vm.runInContext(source,ctx);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 const delay=gate('club-4');ctx.start();await flush();ctx.revealMatch();
 assert.deepEqual(clubLoads,[0,4]);assert.equal(heroLoads.length,2);assert.equal(commits.length,0);assert.equal(root.dataset.socVisible,undefined);
 delay.resolve();await flush();ctx.revealMatch();
 assert.equal(root.dataset.socVisible,'true');assert.equal(painted[0].wasVisible,false);
 assert.deepEqual(commits[0].pair,[0,4]);
 const old=ctx.state,late=gate('club-10');ctx.playing=false;ctx.prepareMatch();await flush();
 assert.deepEqual(clubLoads,[0,4,7,10]);assert.equal(ctx.state,old);
 ctx.start();ctx.revealMatch();assert.equal(ctx.state,old);
 late.reject(new Error('missing'));await flush();await flush();
 assert.equal(ctx.prepared.status,'failed');ctx.revealMatch();assert.equal(ctx.state,old);
 gates.delete('club-10');ctx.start(true);await flush();ctx.revealMatch();
 assert.deepEqual(commits.map(s=>s.pair),[[0,4],[7,10]]);
 assert.equal(commits.length,2);assert.equal(ctx.playing,true);
 console.log('PASS v684: selected match only, hidden first paint, no early next match, strict error and same-plan retry');
})().catch(e=>{console.error(e);process.exitCode=1});
