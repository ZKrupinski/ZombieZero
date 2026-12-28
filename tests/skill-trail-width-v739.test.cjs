'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('dist/game.js','utf8');
const code=source.slice(source.indexOf('const ARCADE_SKILL_TRAILS='),source.indexOf('function drawElementalTrailBody('));
const ctx=vm.createContext({Math,g:{save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},quadraticCurveTo(){},closePath(){},fill(){},stroke(){}}});
vm.runInContext(code,ctx);
let tested=0;
for(const scale of [.5,.6,.7,.8,1,1.2])for(const mask of [1,2,3,4,5,6,7]){
 const r=(mask&4?12:8)*scale;
 for(const len of [6,20,170,190])for(const shape of ['straight','rebound','curve']){
  const path=Array.from({length:49},(_,i)=>{const s=len*i/48;return {x:shape==='rebound'?Math.min(s,len-s):shape==='curve'?Math.sin(s/50)*50:s,y:shape==='curve'?Math.cos(s/50)*50:0,s};});
  ctx.path=path;ctx.r=r;ctx.mask=mask;
  const geom=vm.runInContext('arcadeTrailEdge(path,r,mask)',ctx);
  assert.ok(geom.edge.length<=17);
  assert.ok(geom.edge.every(p=>Math.hypot(p.nx,p.ny)<=r*.85+1e-8),'opaque ribbon narrower than ball diameter');
  const first=geom.edge[0],last=geom.edge.at(-1);
  assert.ok(Math.hypot(last.nx,last.ny)<Math.hypot(first.nx,first.ny));
  assert.ok(Math.abs(Math.hypot(first.nx,first.ny)/r-geom.profile.half*Math.min(1,len/20))<1e-8);
  assert.equal(geom,vm.runInContext('arcadeTrailEdge(path,r,mask)',ctx),'reuse same geometry for accents');
  tested++;
 }
}
assert.match(source,/p\.x\+p\.nx\*1\.12\*d/,'short flame tip');
assert.match(source,/g\.lineWidth=Math\.max\(\.65,r\*\.16\)/,'bounded streak width');
console.log('PASS v739: '+tested+' actual renderer geometries; opaque head maximum 85% of gameplay diameter across scale, skills and rebounds.');
