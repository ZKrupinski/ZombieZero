'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),S=require('../dist/zombie-soccer-sim');
const ids=['ace','ruby','liam','mechanic','scarlet','luna','bunny','zero','riot','yuki','peach'];
const source=fs.readFileSync('dist/zombie-soccer-view.js','utf8'),ctx=vm.createContext({});
vm.runInContext(source.slice(source.indexOf('const keeperPose='),source.indexOf('// The HD atlas'))+'\nthis.pose=keeperPose;',ctx);
function vertical(pair,team,dx){
 const s=S.make(57,90,pair);s.phase='play';s.z=[];
 const k=s.keep[team],d=team?-1:1;
 Object.assign(s.balls[0],{x:k.x+dx,y:k.y-d*111,vx:0,vy:d*10500,inv:9});
 S.tick(s,[{},{}]);return s.stats.returns[team];
}
let scanned=0;
for(const a of ids)for(const b of ids){
 const pair=[{id:a},{id:b}],s=S.make(57,90,pair),[home,away]=s.keep;
 assert.ok(away.widthCap<=home.widthCap);
 assert.ok(away.guardLeft<=home.guardRight&&away.guardRight<=home.guardLeft);
 for(const p of [home,away])for(const row of ctx.pose[p.profile.id])for(const [w,h,base] of row){
  const n=Math.min(S.KEEPER_HEIGHT*p.artScale/h,p.widthCap/w);
  assert.ok(w*n<=home.widthCap+1e-6&&h*n<=S.KEEPER_HEIGHT+1e-6&&base<=192);
 }
 const h=[],v=[];
 for(let x=-61;x<=61;x++){
  h.push(vertical(pair,0,x));v.push(vertical(pair,1,-x));scanned+=2;
  assert.ok(!v.at(-1)||h.at(-1),'opponent must not save at an offset the player cannot mirror: '+[a,b,x]);
 }
}
const special=vm.runInNewContext('(p)=>Math.max(0,Math.min(7,Math.floor((1-p.hit/p.hitSpan)*8)))');
for(const span of [.18,.27]){
 assert.equal(special({hit:span,hitSpan:span}),0);
 assert.equal(special({hit:.0001,hitSpan:span}),7);
}
assert.match(source,/Math\.max\(0,Math\.min\(7,Math\.floor\(\(1-p\.hit\/p\.hitSpan\)\*8\)\)\)/);
console.log('121 keeper pairings, 11 true sprite calibrations, opponent never exceeds mirrored player reach and '+scanned+' fast contact traces.');
