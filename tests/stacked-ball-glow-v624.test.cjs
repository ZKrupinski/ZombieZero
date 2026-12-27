'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('dist/game.js','utf8');
const start=game.indexOf('function stackedBallGlow()');
const env={balls:[],ITEM_ICON_KEYS:['fire','pierce','power','triple','slow'],skills:new Set(),has:k=>env.skills.has(k)};
const select=vm.runInNewContext(game.slice(start,game.indexOf('function draw(){',start))+'\nstackedBallGlow',env);
env.balls=[{held:true}];env.skills=new Set(['fire','power']);assert.equal(select(),false);
env.balls=[{held:false}];env.skills=new Set(['fire']);assert.equal(select(),false);
env.skills.add('pierce');assert.equal(select(),true);
env.skills=new Set();env.balls.push({held:false});assert.equal(select(),true);
assert(game.includes('fxRenderer.composite(g,stackedBallGlow());drawEffectLightSpills()'));
const ops=[],canvases=[];
function makeCanvas(){
 const ctx={filter:'none',clearRect(...a){ops.push(['clear',...a])},
  drawImage(source,...a){ops.push(['blur',this.filter,this.globalCompositeOperation,this.globalAlpha,source,...a])}};
 const canvas={getContext:key=>key==='2d'?ctx:null,addEventListener(){}};canvases.push(canvas);return canvas;
}
const fx=vm.runInNewContext(fs.readFileSync('dist/fx-renderer.js','utf8')+'\nFXRenderer',
 {window:{},document:{createElement:makeCanvas}});
const renderer=new fx(450,710);
let transfers=0;
renderer.gl={isContextLost(){transfers++;return true}};
const target={canvas:{width:900,height:1420},save(){ops.push(['saved'])},restore(){ops.push(['restored'])},
 setTransform(){},drawImage(img,...a){ops.push(['target',this.globalAlpha,img,...a])}};
renderer.composite(target,true);assert.equal(ops.length,0,'no work when bloom source is empty');
renderer.dirty=true;
for(let frame=0;frame<2;frame++){
 ops.length=0;renderer.composite(target,true);
 const blur=ops.filter(o=>o[0]==='blur');
 assert.deepEqual(blur.map(o=>o.slice(1,4)),[['blur(3px)','lighter',.65],['blur(6px)','lighter',.75]]);
 assert(blur.every(o=>o[4]===renderer.source&&o[7]===225&&o[8]===355));
 const paint=ops.filter(o=>o[0]==='target');
 assert.deepEqual(paint,[
  ['target',.6,renderer.source,0,0],
  ['target',1,canvases[2],0,0,450,710]
 ]);
 assert.deepEqual([ops[0][0],ops.at(-1)[0]],['saved','restored']);
}
assert.equal(canvases.length,3,'one reusable half-resolution intermediate');
assert.equal(transfers,0,'stacked shots never use WebGL upload or readback');
renderer.composite(target,false);assert.equal(transfers,1,'single-skill rendering stays on the original path');
renderer.stackedGlow=null;renderer.composite(target,true);assert.equal(transfers,2,'unsupported 2D filter falls back');
const html=fs.readFileSync('dist/index.html','utf8'),sw=fs.readFileSync('dist/sw.js','utf8');
for(const name of ['game','fx-renderer'])assert.match(html,new RegExp(name+'\\.js\\?v=[^"]+-v624-stacked-ball-glow'));
assert(sw.includes('v624-stacked-ball-glow'));
console.log('PASS: stacked glow retains both lobes and the crisp additive pass, with no WebGL transfer.');
