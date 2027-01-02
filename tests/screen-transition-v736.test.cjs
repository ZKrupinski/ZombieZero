'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const source=fs.readFileSync('dist/screen-transition-v736.js','utf8'),css=fs.readFileSync('dist/screen-transition-v736.css','utf8');
const layer={hidden:false,dataset:{},setAttribute(){}};const body={children:[],appendChild(el){this.children.push(el)}};
const w={matchMedia:()=>({matches:true})},ctx={window:w,document:{body,createElement:()=>layer},setTimeout,clearTimeout,requestAnimationFrame:f=>setTimeout(f,0)};
vm.runInNewContext(source,ctx);

function makeHarness(edge='hard'){
 const vars={},callbacks=new Map(),timers=new Map();let seq=0,art,layer;
 const animation={currentTime:0,pause(){},get animationName(){return (layer.dataset.phase==='covering'?'zz-mosaic-cover':'zz-mosaic-reveal')+(edge==='hard'?'':'-soft');}};
 const doc={body:{appendChild(){}},hidden:true,documentElement:{dataset:{}},createElement(){
  const el={hidden:false,dataset:{},style:{setProperty(k,v){vars[k]=v;}},appendChild(){},setAttribute(){},getAnimations(){return [animation]}};
  if(!layer)layer=el;else art=el;return el;
 }};
 const win={innerWidth:749,innerHeight:832,matchMedia:()=>({matches:false})};if(edge!=='hard')win.CSS={registerProperty(){},supports:(p)=>p==='mask-composite'?edge==='dots':true};
 class FakeImage{set src(v){this.onload?.();}}
 const raf=f=>{callbacks.set(++seq,f);return seq;};const caf=id=>callbacks.delete(id);
 const timer=f=>{timers.set(++seq,f);return seq;};const clear=id=>timers.delete(id);
 vm.runInNewContext(source,{window:win,document:doc,Image:FakeImage,setTimeout:timer,clearTimeout:clear,requestAnimationFrame:raf,cancelAnimationFrame:caf});
 let time=0;
 const tick=ms=>{time+=ms;const old=[...callbacks.entries()];callbacks.clear();for(const [,f] of old)f(time);};
 return {vars,layer,doc,win,animation,tick};
}
function parsePolygon(css){const n=[...css.matchAll(/(-?[0-9.]+)%/g)].map(m=>Number(m[1]));return Array.from({length:n.length/2},(_,i)=>[n[2*i],n[2*i+1]]);}
function contains(poly,x,y){
 let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
 }return inside;
}
const midpoint=(a,b)=>a.map((p,i)=>p.map((v,j)=>(v+b[i][j])/2));
const sourceDest={down:[[50,8],[50,92]],up:[[50,92],[50,8]],right:[[8,50],[92,50]],left:[[92,50],[8,50]],'down-right':[[8,8],[92,92]],'down-left':[[92,8],[8,92]],'up-right':[[8,92],[92,8]],'up-left':[[92,92],[8,8]]};
(async()=>{
 const fx=w.ZZScreenFX;assert.equal(body.children.length,1);assert(layer.hidden);
 const a=fx.cover(),b=fx.cover();assert.equal(await a,await b);assert.equal(fx.phase(),'covered');assert(fx.busy());assert(fx.blocksGameplay());assert(!fx.snapshotPlaying());assert(!layer.hidden);
 await fx.reveal(await a);assert(layer.hidden);assert.equal(fx.phase(),'idle');assert(!fx.blocksGameplay());
 let committed=0;await fx.swap(()=>{assert.equal(fx.phase(),'covered');committed++});await fx.reveal();assert.equal(committed,1);
 assert(layer.hidden);
 const old=await fx.cover();await fx.reveal(old);const current=await fx.cover();await fx.reveal(old);
 assert.equal(fx.phase(),'covered','stale reveal cannot uncover the next screen');await fx.reveal(current);
 assert.equal(fx.phase(),'idle');assert(layer.hidden);
 assert(css.includes('z-index:2147483647'));assert(css.includes('prefers-reduced-motion:reduce'));assert(css.includes('dialog[open]'));assert(!source.includes('startViewTransition'));assert(css.includes('zz-mosaic-cover 650ms'));assert(css.includes('zz-mosaic-reveal 780ms'));assert(css.includes('#zz-screen-wipe-art'));assert(css.includes('pointer-events:auto'));assert(!/(?:^|[;{])\s*(?:filter|backdrop-filter)\s*:/im.test(css));assert(css.includes('@property --zz-feather-progress'));assert(css.includes('mask-composite:add,intersect'));assert(css.includes('mask-size:100% 100%,100% 100%,var(--zz-dot-pitch) var(--zz-dot-pitch)'));assert(css.includes('zz-mosaic-cover-soft 650ms'));assert(css.includes('zz-mosaic-reveal-soft 780ms'));for(const name of ['menu','return','comic','play','load'])assert(source.includes("'"+name+"'"));
 const manifest=JSON.parse(fs.readFileSync('dist/assets/ip/renewal-v2/transition/mosaics-v795.json','utf8'));
 assert.equal(manifest.layout,"overlapping-heads-only");assert.equal(manifest.cols,8);assert.equal(manifest.rows,12);assert.equal(manifest.looks.length,36);assert.equal(manifest.patterns.length,6);
 const layouts=new Set();
 for(const m of manifest.patterns){
  const bytes=fs.readFileSync('dist/assets/ip/renewal-v2/transition/'+m.file);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),m.sha256);assert.equal(m.uncovered_pixels,0);assert.ok(m.foreground_coverage>.94);assert.equal(new Set(m.order).size,36);assert.equal(m.order.length,96);assert.equal(m.angles.length,96);assert.ok(m.angles.every(v=>Math.abs(v)>=3&&Math.abs(v)<=9));assert.ok(m.angles.some(v=>v<0)&&m.angles.some(v=>v>0));
  for(let y=0;y<12;y++)for(let x=0;x<8;x++){const f=m.order[y*8+x];assert.notEqual(f,m.order[y*8+(x+1)%8]);assert.notEqual(f,m.order[((y+1)%12)*8+x]);}
  layouts.add(m.order.join(','));
 }
 assert.equal(layouts.size,6);
 const h=makeHarness(),legacy=h.win.ZZScreenFX,vars=h.vars,seen=[];let previousMosaic='',previousOffset='';
 for(let i=0;i<18;i++){
  const ticket=await legacy.cover(false,['menu','return','comic','play','load'][i%5]);
  const d=h.layer.dataset;seen.push(d.wipe);assert.notEqual(d.mosaic,previousMosaic);assert.notEqual(d.mosaicOffset,previousOffset);previousMosaic=d.mosaic;previousOffset=d.mosaicOffset;
  assert.equal(d.mosaicReady,'true');assert.equal(vars['--zz-mosaic-rows'],'12');assert.equal(d.scope,'board');assert.equal(d.engine,'compositor');assert(legacy.blocksGameplay());
  const bw=parseFloat(vars['--zz-frame-width']),bh=parseFloat(vars['--zz-frame-height']);
  assert.ok(Math.abs(bw/bh-450/710)<1e-8);assert.equal(bh,832);
  assert.ok(Math.abs(parseFloat(vars['--zz-frame-left'])-(749-bw)/2)<1e-8);
  assert.ok(Math.abs(parseFloat(vars['--zz-frame-cell-x'])*7-bw)<1e-8);assert.ok(Math.abs(parseFloat(vars['--zz-frame-cell-y'])*11-bh)<1e-8);
  const open=parsePolygon(vars['--zz-wipe-start']),closed=parsePolygon(vars['--zz-wipe-full']);
  const revealFull=parsePolygon(vars['--zz-wipe-reveal-full']),revealEnd=parsePolygon(vars['--zz-wipe-reveal-end']);
  assert.equal(open.length,closed.length);assert.equal(revealFull.length,revealEnd.length);
  for(let y of [5,25,50,75,95])for(let x of [5,25,50,75,95]){
   assert(!contains(open,x,y),d.wipe+' cover start leaked');assert(contains(closed,x,y),d.wipe+' cover end hole');assert(contains(revealFull,x,y),d.wipe+' reveal start hole');assert(!contains(revealEnd,x,y),d.wipe+' reveal end leaked');
  }
  const coverMid=midpoint(open,closed),revealMid=midpoint(revealFull,revealEnd);
  if(d.wipe==='iris'){
   assert(vars['--zz-wipe-start'].includes('evenodd'));assert(!contains(coverMid,50,50));assert(!contains(revealMid,50,50));for(const [x,y] of [[7,7],[93,7],[7,93],[93,93]]){assert(contains(coverMid,x,y));assert(contains(revealMid,x,y));}
  }else{
   const [src,dst]=sourceDest[d.wipe];assert(contains(coverMid,...src),d.wipe+' source not covered');assert(!contains(coverMid,...dst));assert(!contains(revealMid,...src),d.wipe+' reveal source not exposed');assert(contains(revealMid,...dst));
  }
  await legacy.reveal(ticket);assert(h.layer.hidden);
 }
 assert.equal(new Set(seen.slice(0,9)).size,9);assert.equal(new Set(seen.slice(9,18)).size,9);assert.notEqual(seen[8],seen[9]);
 // A 600ms render stall may advance at most 70ms of either real CSS animation.
 assert.equal(h.layer.dataset.edge,'hard');
 h.doc.hidden=false;
 const pending=legacy.cover(false,'play');h.tick(16);h.tick(600);assert.equal(h.animation.currentTime,70);assert.equal(legacy.phase(),'covering');
 for(let i=0;i<10;i++)h.tick(70);const ticket=await pending;assert.equal(legacy.phase(),'covered');
 const rev=legacy.reveal(ticket);h.tick(16);h.tick(16);await Promise.resolve();h.tick(16);h.tick(600);
 assert.equal(h.animation.currentTime,70);assert.equal(legacy.phase(),'revealing');assert(legacy.blocksGameplay());
 for(let i=0;i<12;i++)h.tick(70);await rev;assert(h.layer.hidden);assert.equal(legacy.phase(),'idle');
 for(const kind of ['dots','soft']){const m=makeHarness(kind),f=m.win.ZZScreenFX;m.doc.hidden=false;const pending=f.cover(false,'play');assert.equal(m.layer.dataset.edge,kind);m.tick(16);m.tick(600);assert.equal(m.animation.currentTime,70);for(let i=0;i<10;i++)m.tick(70);const tid=await pending;assert.equal(f.phase(),'covered');const opening=f.reveal(tid);m.tick(16);m.tick(16);await Promise.resolve();m.tick(16);m.tick(600);assert.equal(m.animation.currentTime,70);for(let i=0;i<12;i++)m.tick(70);await opening;assert.equal(f.phase(),'idle');}
 console.log('PASS feather/dot fallback, nine no-repeat wipes, all endpoints and directed midpoints, 6 tilted 96-cell atlases, both 600ms render stalls, input shield and stale token protection.');
})().catch(e=>{console.error(e);process.exitCode=1});
