'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const game=fs.readFileSync('dist/game.js','utf8'),view=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
const paths=[];let points;
const g={save(){},restore(){},rect(){},clip(){},beginPath(){points=[];},closePath(){},
 moveTo(x,y){points.push([x,y]);},lineTo(x,y){points.push([x,y]);},fill(){paths.push(points);}};
const ctx=vm.createContext({g,nativeY:1,campaignRatio:1,campaignZombie:[46,47,47],W:480,H:760,state:{keep:[]}});
vm.runInContext(game.slice(game.indexOf('function drawHardGroundShadow('),game.indexOf('function drawWorldGroundShadows(')),ctx);
vm.runInContext(view.slice(view.indexOf('const pitchSurface='),view.indexOf('function ballGroundShadow(')),ctx);
for(let kind=0;kind<11;kind++)for(const x of [100,240,380])for(const nativeY of [.7,1,1.4]){
 paths.length=0;ctx.nativeY=nativeY;
 const pose={dx:3,dy:-2,angle:.35},cx=x+3-5*Math.sin(.35),foot=350+(-2+5*Math.cos(.35))*nativeY;
 ctx.groundShadows([.2,1],new Map([[{kind,x,y:350},pose]]),[],[]);
 assert.deepEqual(paths.map(p=>p.length),[5,6]);assert.equal(g.shadowBlur,0);
 ctx.drawHardGroundShadow(cx,foot,(ctx.campaignZombie[kind]||43)*.88,9.5,true,.31);
 for(let i=0;i<2;i++)paths[i].forEach(([px,py],j)=>{
  const [tx,ty]=paths[i+2][j];assert(Math.abs(px-tx)<1e-6&&Math.abs(py-foot-(ty-foot)*nativeY)<1e-6);
 });
}
// Assert both keeper shadows use actual straight-sided contact and cast paths,
// anchored to the identical top/bottom bitmap wheel baseline at all display ratios.
ctx.S={AWAY_ANCHOR:22};
for(const team of [0,1])for(const span of [60,74,78,90])for(const x of [100,240,380])for(const nativeY of [.7,1,1.4]){
 paths.length=0;ctx.nativeY=nativeY;
 const k={team,widthCap:span,x,y:team?95:665};
 ctx.state.keep=[k];
 ctx.groundShadows([.2,1],new Map(),[],[]);
 assert.deepEqual(paths.map(p=>p.length),[5,6],'keeper casts precisely two angular polygons, no oval stamps');
 const foot=k.y+((team?22:0)-7.5)*nativeY;
 ctx.drawHardGroundShadow(x,foot,span*.92,11.5*span/78,true,.33);
 for(let i=0;i<2;i++)paths[i].forEach(([px,py],j)=>{
  const [tx,ty]=paths[i+2][j];assert(Math.abs(px-tx)<1e-6&&Math.abs(py-foot-(ty-foot)*nativeY)<1e-6);
 });
}
console.log('PASS angular shadows match campaign for all 11 clubs and both keeper wheel baselines at three display ratios');
