'use strict';
const {readFileSync}=require('node:fs'), assert=require('node:assert/strict'), vm=require('node:vm');
const s=readFileSync('dist/zombie-soccer-view.js','utf8');
const events=[], gradient=[];
const g={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},rect(...a){events.push(['bounds',...a]);},clip(){},translate(){},fill(){events.push(['path',this.globalAlpha,this.globalCompositeOperation]);},
 drawImage(im,...a){events.push([im.ball?'ball':'stamp',this.globalAlpha,...a]);}};
const document={createElement(){gradient.push(1);return {getContext(){return {createRadialGradient(){return {addColorStop(){}}},fillRect(){}}}}}};
const b={x:240,y:385,id:1,goalMouth:null,special:{skill:'fire'}},ghost={...b,goalMouth:0};
const z={x:150,y:430,kind:0}, keep=[{x:150,y:663,team:0,widthCap:75},{x:220,y:97,team:1,widthCap:82}];
const ctx=vm.createContext({g,document,W:480,H:760,nativeY:1,S:{AWAY_ANCHOR:22},state:{keep},campaignZombie:[34],campaignRatio:1,
  paths:new Map(),ballArt:{ball:true},traceTrailRibbon(){},ballStampSize:()=>27,sharpImage:()=>true,superArt:{fire:['#ff642d','#ffd461']},
  samples:{b,ghost,z}});
vm.runInContext(s.slice(s.indexOf('const pitchSurface='),s.indexOf('function render(){')),ctx);
const run=v=>vm.runInContext(v,ctx);
run("groundShadows(pitchSurface.park,new Map([[samples.z,{dx:0,dy:0,angle:0}]]),[samples.b,samples.ghost],[])");
assert.equal(events.filter(e=>e[0]==='stamp').length,2,'only the in-play ball retains two soft stamps; no keeper blur or net leak');
assert.equal(events.filter(e=>e[0]==='path').length,6,'two hard contact and cast polygons each for one zombie and both keepers');
assert.deepEqual(events[0],['bounds',44,60,392,640]);
assert.equal(gradient.length,1,'ball contacts reuse a single cached shadow bitmap');
events.length=0;
run("groundBallLight(pitchSurface.park,[samples.b],[])");
assert.equal(events.filter(e=>e[0]==='ball').length,0,'rough turf has no mirror-image copy');
const turf=events.find(e=>e[0]==='stamp')[1]; events.length=0;
run("groundBallLight(pitchSurface.frost,[samples.b,samples.ghost],[])");
assert.equal(events.filter(e=>e[0]==='ball').length,1);
assert.ok(events.find(e=>e[0]==='stamp')[1]>turf*1.7);
assert.equal(gradient.length,2,'same fire stamp stays cached across surfaces');
events.length=0;
run("groundTrail(pitchSurface.neon,[{x:235,y:88},{x:205,y:80}],superArt.fire,.4)");
assert.deepEqual(events.filter(e=>e[0]==='path').map(e=>e[2]),['multiply','screen','screen']);
assert.ok(events.filter(e=>e[0]==='path').every(e=>e[1]<=.12),'retiring trails fade reflection and shadow together');
console.log('PASS: cached contacts on both keeper baselines, net clip, rough/glossy ball response and fading trail surface layers');
