'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const view=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
const S=require('../dist/zombie-soccer-sim.js');
const window={};vm.runInNewContext(fs.readFileSync('dist/assets/ip/v2/sprite-geometry.js','utf8'),{window});
const source=view.slice(view.indexOf('function drawClubZombie('),view.indexOf('// Only a real charged shot'));
const standby={kind:'standby',complete:true,naturalWidth:320,naturalHeight:2560};
const ready={kind:'original',complete:true,naturalWidth:1024,naturalHeight:512};
const elite={kind:'elite',complete:true,naturalWidth:768,naturalHeight:2304};
const missing={complete:true,naturalWidth:0},pending={complete:false,naturalWidth:0};
const check=(asset,geom,wanted,renewalResult)=>{
 let renewalCalls=0;
 const painted=[],g={drawImage(im,x,y,w,h,...dest){
  assert(x>=0&&y>=0&&x+w<=im.naturalWidth&&y+h<=im.naturalHeight);
  assert(dest.every(Number.isFinite));painted.push(im.kind);
 },fillRect(){painted.push('emergency');}};
 const ctx={S,window:{ZZSpriteGeometry:geom,ZZRenewalBridge:renewalResult===undefined?undefined:{
  drawSoccer(ctx,p,pose,step,scale){
   assert.equal(ctx,g);assert.equal(p.id,9);assert(pose>=0&&pose<4);assert(Number.isFinite(step));assert(scale>0);
   renewalCalls++;if(renewalResult)painted.push('renewal');return renewalResult;
  }
 }},clubImage:()=>asset,g,clubStandby:standby,
  sharpImage:im=>im.complete&&im.naturalWidth>0,campaignRatio:480/450,
  campaignZombie:[46,47,47],zombieBody:[120,116,120],Z_TILE:192,Z_FOOT:158,
  CLUB_THUMB:80,whiteBag:missing,roster:elite};
 vm.createContext(ctx);
 const draw=vm.runInContext(source+';drawClubZombie',ctx);
 for(let kind=0;kind<11;kind++)for(let pose=0;pose<4;pose++)for(let f=0;f<8;f++){
  painted.length=0;draw({id:9,team:0,stun:pose===3},kind,S.CLUBS[kind].asset,pose,f*.14);
  assert.equal(painted[0],kind<3?'elite':renewalResult===true&&S.CLUBS[kind].code==='GRN'?'renewal':wanted);
 }
 assert.equal(renewalCalls,renewalResult===undefined?0:32);
};
check(ready,window.ZZSpriteGeometry,'original');
check(missing,window.ZZSpriteGeometry,'standby');
check(pending,window.ZZSpriteGeometry,'standby');
check(ready,undefined,'standby');
check(ready,window.ZZSpriteGeometry,'original',false);
check(missing,window.ZZSpriteGeometry,'standby',true);
standby.naturalWidth=0;check(missing,undefined,'emergency');
assert(fs.statSync('dist/soccer-club-standby-v682.webp').size>0);
console.log('PASS v682: every team and pose renders with delayed/failed sheets and unavailable geometry; renewal green routing and legacy fallback verified');
