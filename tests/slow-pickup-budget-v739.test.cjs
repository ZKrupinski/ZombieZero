'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync('dist/game.js','utf8');
const defs=src.slice(src.indexOf('let slowTintCache='),src.indexOf('\n',src.indexOf('const SLOW_TINT_PIXEL_LIMIT=')));
const helper=src.slice(src.indexOf('function resetSlowTintCache(){'),src.indexOf('function zombie(z){'));
const harness=new Function(`
 let slow=false,mode='playing',items=[],allocations=0,ms=0,tileCost=.25;
 const calls=[];
 const performance={now:()=>ms};
 const has=k=>k==='slow'&&slow;
 let resumeMode="playing";
 const document={createElement(){allocations++;ms+=tileCost;return {width:0,height:0,getContext(){return {drawImage(){},fillRect(){}}}}}};
 ${defs}
 ${helper}
 const image={width:2048,height:2048},target={drawImage(...a){calls.push(a)}};
 const live=slowTintContext(target),warm=slowTintContext(target,true);
 function paint(proxy,index,cell=80,dest=40){proxy.drawImage(image,index%16*cell,Math.floor(index/16)*cell,cell,cell,10,20,dest,dest);return calls.at(-1)[0]!==image;}
 return {begin:slowTintBeginFrame,reset:resetSlowTintCache,paint,live,warm,image,
  alloc:()=>allocations,pixels:()=>slowTintPixels,cost:v=>{tileCost=v},item:v=>{items=v?[{k:'slow'}]:[]},active:v=>{slow=v},isWarm:()=>slowTintPrewarming,
  clear:()=>{calls.length=0},calls};
`)();
// Renewed sprites can visit 144 different cells on the very first slow frame.
// The old implementation allocated every cold cell before painting the frame.
harness.active(true);harness.begin();let tinted=0;
for(let i=0;i<144;i++)if(harness.paint(harness.live,i))tinted++;
assert.equal(harness.alloc(),4,'only four new raster tiles per frame');
assert.equal(tinted,4,'cold fallback remains visible and correctly positioned');
assert.deepEqual(harness.calls.at(-1).slice(1),[15*80,8*80,80,80,10,20,40,40]); // check original crop/destination

for(let f=0;f<35;f++){harness.begin();for(let i=0;i<144;i++)harness.paint(harness.live,i);}
harness.begin();for(let i=0;i<144;i++)assert(harness.paint(harness.live,i));
assert.equal(harness.alloc(),144,'cold raster work spread across frames; fully cached afterward');
assert(harness.pixels()<=3500000);
harness.reset();harness.active(false);harness.item(true);harness.begin();
assert(harness.isWarm(),'warm while the slow pickup falls, before activation');
const before=harness.alloc();for(let i=0;i<16;i++)assert(!harness.paint(harness.warm,i),'no blue tint before pickup');
assert.equal(harness.alloc()-before,4);
harness.active(true);harness.item(false);harness.begin();assert(!harness.isWarm());
for(let i=0;i<4;i++)assert(harness.paint(harness.live,i),'blue tint immediately available on prewarmed cels');
harness.begin();harness.cost(1.5);
const beforeMs=harness.alloc();for(let i=50;i<60;i++)harness.paint(harness.live,i);
assert.equal(harness.alloc()-beforeMs,1,'slow hardware stops after crossing wall-time budget');
// 144 actual live cels fit the bounded cache without historical contention.
harness.reset();harness.cost(.25);
for(let f=0;f<36;f++){
 harness.begin();for(let i=0;i<144;i++)harness.paint(harness.live,i,256);
}
harness.begin();for(let i=0;i<144;i++)assert(harness.paint(harness.live,i,256));
assert.equal(harness.pixels(),144*128*128,'small actor crops cap at 128; all live cells fit');
const stable=harness.alloc();
for(let f=0;f<150;f++){
 harness.begin();for(let i=0;i<144;i++)assert(harness.paint(harness.live,i,256));
}
assert.equal(harness.alloc(),stable,'no repeat allocations with stable current poses');
assert(harness.pixels()<=3500000);
harness.reset();harness.begin();assert(harness.paint(harness.live,1,256,120));assert.equal(harness.pixels(),256*256,'large boss cels retain original 256 cap');
assert(src.includes('const SLOW_ENEMY_SPEED_RATE=.10,SLOW_HOSTILE_SHOT_RATE=.10;'));
assert(!src.includes('SLOW_ECHO_DELAY'));
assert(/function draw\(\)\{(?:if\(typeof auditEnemyVisibility===\x27function\x27\)auditEnemyVisibility\(\);)?slowTintBeginFrame\(\);/.test(src),'audit does not bypass per-frame slow budget reset');
assert(!src.includes('slowTintFinishFrame'));
console.log('PASS slow pickup: 144 cold bitmap cells spread over 36 frames, 4/frame or 1.25ms budget, warm during pickup fall without early tint, no historical work, preserved slow rate.');
