'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
const take=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const fills=[],composites=[],blurs=[];
const fake=kind=>({save(){},restore(){},setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},quadraticCurveTo(){},stroke(){},filter:'none',
 fill(){fills.push({kind,color:this.fillStyle})},drawImage(...args){(kind==='main'?composites:blurs).push({filter:this.filter,args})}});
let count=0;
const vmctx=vm.createContext({W:480,H:760,nativeY:1,paths:new Map(),state:{balls:new Array(6)},colors:['blue','red'],g:fake('main'),
 superArt:{fire:['#ff642d','#ffd461','#fff7d3'],pierce:['#45bcff','#90ffff','#ebffff'],power:['#dcaf36','#fff185','#fffbea']},
 document:{createElement(){const cx=fake(++count===1?'light':'soft');return {getContext(){return cx}}}}});
vm.runInContext(take('let trailLight=null;','function ballStamp('),vmctx);
const light=vmctx.beginTrailLight();
assert.equal(light.im.width,160);assert.equal(light.im.height,254);vmctx.compositeTrailLight(light);assert.equal(composites.length,0);
let i=0;
for(const skill of [undefined,'fire','pierce','power',undefined,'fire']){
 const id=++i;vmctx.paths.set(id,{path:[{x:262,y:360},{x:279,y:360},{x:292,y:360}]});
 vmctx.paintBall({id,x:300,y:360,owner:null,special:skill?{skill,team:i%2}:null},light);
}
const layer=fills.filter(f=>f.kind==='light');
assert.deepEqual(layer.slice(0,8).map(f=>f.color),['#fff0c6','#fff9e6','#ff642d','#ffd461','#45bcff','#90ffff','#dcaf36','#fff185']);
assert.equal(layer.length,12,'two cone fills for each of six free balls');
const before=fills.length;
vmctx.paintBall({id:1,x:300,y:360,owner:0},light);assert.equal(fills.length,before,'no glow on dribble');
vmctx.compositeTrailLight(light);
assert.equal(blurs.length,1);assert.match(blurs[0].filter,/blur/);
assert.equal(composites.length,1,'one small blur and one final composite regardless of ball count');
assert.equal(count,2,'reused low-resolution canvases');
vmctx.beginTrailLight();assert.equal(light.used,false);
light.blur=null;
vmctx.paintBall({id:1,x:300,y:360,owner:null},light);vmctx.compositeTrailLight(light);
assert.equal(blurs.length,1);assert.equal(composites.at(-1).args[0],light.im,'filterless browser keeps two-layer glow');
console.log('PASS ordinary and three skill palettes, dribble guard, six-ball cost, reuse and filterless fallback');
