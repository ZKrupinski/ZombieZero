'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('dist/game.js','utf8');
const slice=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)+a.length));
const env={has:k=>env.active.has(k),active:new Set(['fire','pierce','power','triple','dual']),
 fxEnabled:true,particles:[],fx:[],hitFlashes:[],balls:[],Math};
vm.createContext(env);
vm.runInContext(slice('function multiCount(){','function syncMulti(')+
 slice('let sharedParticleGlow=false;','function icon(')+slice('function rallyParticlePaintCount(','function draw(){'),env);
assert.equal(env.multiCount(),6,'dual and triple stack into six live balls');
env.balls=Array.from({length:env.multiCount()},()=>({held:false}));
assert.equal(env.useSharedParticleGlow(),false);
env.hitFlashes=new Array(4);
assert.equal(env.useSharedParticleGlow(),true);
env.balls.pop();assert.equal(env.useSharedParticleGlow(),false);
env.balls.push({held:false});env.fxEnabled=false;assert.equal(env.useSharedParticleGlow(),false);
const commands=[];
env.g={save(){},restore(){},translate(){},fillRect(...shape){
 commands.push({shape,color:this.fillStyle,alpha:this.globalAlpha,blur:this.shadowBlur});
}};
const paint=shared=>{
 commands.length=0;
 vm.runInContext('sharedParticleGlow='+shared+";drawPixelBurst(90,120,.1,55,32,1.5,['#fff','#aaa','#333'])",env);
 return commands.slice();
};
const normal=paint(false),shared=paint(true);
assert(normal.every(c=>c.blur>0));
assert.deepEqual(normal.map(c=>({...c,blur:0})),shared,'all particle geometry, colors and timing remain in shared glow');
assert(game.includes('sharedParticleGlow=useSharedParticleGlow();'));
assert.equal(env.rallyParticlePaintCount(920,true),96,'bounded decorative particle paint work');
assert.equal(env.rallyParticlePaintCount(60,true),60,'ordinary particle density stays intact');
assert.equal(env.rallyParticlePaintCount(920,false),920,'ordinary game keeps full density');
assert(game.includes('particles[Math.floor(j*n/visibleCount)]'),'sampling spans the whole queue');
assert(game.includes('g.shadowBlur=sharedParticleGlow?0:6*fade;'));
assert(game.includes('captureBloom(bloomDraw);'));
console.log('PASS: six-ball impact burst keeps every visible sprite square while shifting shadows to shared bloom.');
