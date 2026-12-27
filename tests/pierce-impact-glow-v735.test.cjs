'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const game=fs.readFileSync('dist/game.js','utf8');
const section=(a,b)=>{const i=game.indexOf(a),j=game.indexOf(b,i+1);assert(i>=0&&j>i);return game.slice(i,j)};
const hits=Array.from({length:72},(_,i)=>({x:55+(i%12)*18,y:70+Math.floor(i/12)*18,groundY:99+Math.floor(i/12)*18,
 t:.025,life:.22,critical:true,piercing:true,pierceHit:true,spread:22,miniFxScale:.5,angle:1}));
const regular={x:320,y:200,t:.025,life:.39,critical:true,piercing:false,miniFxScale:1};
const ice={x:331,y:230,t:.025,life:.48,critical:false,piercing:true,miniFxScale:1};
const direct=[],captured=[],spills=[],glints=[];let capturing=false;
const env={fxEnabled:true,hitFlashes:[...hits,regular,ice],fx:[],barrelBlasts:[],bazookaBlasts:[],itemPickupFX:[],foes:[],balls:[],
 clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),drawPixelBurst:(...a)=>(capturing?captured:direct).push(a),
 captureBloom(fn){capturing=true;try{fn()}finally{capturing=false;}},
 luminous(fn){fn();env.captureBloom(fn);},drawProjectedLightSpill:(...a)=>spills.push(a),drawHitGroundGlint:(...a)=>glints.push(a)};
vm.createContext(env);
vm.runInContext(section('function drawImpactFlashes(){','function drawBarrelBlasts(){')+section('function drawEffectLightSpills(){','function rect('),env);
env.drawImpactFlashes();
assert.equal(direct.length,74,'every hit gets a base cue, including critical and ice');
const piercing=direct.filter(v=>v[0]<300);
assert.equal(piercing.length,72);assert(piercing.every(v=>v[3]===16&&v[4]===7&&v[11]<=.16&&v[12]===.8),'compact cyan burst retains crisp hit while reducing glow');
const bloom=captured.filter(v=>v[0]<300);
assert(bloom.length>0&&bloom.length<=6);assert(bloom.every(v=>v[12]===.14&&v[11]===0));
assert.equal(new Set(bloom.map(v=>Math.floor(v[0]/44)+':'+Math.floor(v[1]/44))).size,bloom.length);
assert.equal(captured.filter(v=>v[0]===320).length,1,'ordinary critical still uses full bloom');
assert.equal(captured.filter(v=>v[0]===331).length,0,'ice behavior unchanged');
env.drawEffectLightSpills();
const limited=spills.filter(v=>v[0]<300);
assert(limited.length>0&&limited.length<=6);assert(limited.every(v=>v[2]===15&&v[4]<=.17&&v[8]===false));
assert.equal(glints.length,2,'only ordinary hit and ice retain full glint');
const images=[],ctx={clock:1,contactMotionSerial:0,contactPool:[],ballContactFX:[],trashContactFX:[],fxEnabled:true,
 contactAtlasHD:{complete:true,naturalWidth:1536,naturalHeight:1152},contactAtlasImage:null,contactAtlasIndex:()=>0,
 g:{save(){},restore(){},translate(){},scale(){},rotate(){},drawImage(...a){images.push({args:a,alpha:this.globalAlpha,blend:this.globalCompositeOperation})}}};
vm.createContext(ctx);
vm.runInContext(section('function spawnContact(','// Nine nearly touching lanes'),ctx);
vm.runInContext("spawnContact({held:false},80,90,0,1,'enemy',true);drawContactFX(1)",ctx);
assert.equal(images.length,1,'piercing glyph rendered once, no additive stamp');assert.equal(ctx.ballContactFX[0].life,.18);
images.length=0;vm.runInContext('drawContactFX(.32,ballContactFX,null,true)',ctx);assert.equal(images.length,0);
ctx.ballContactFX.length=0;vm.runInContext("spawnContact({held:false},80,90,0,1,'enemy');drawContactFX(1)",ctx);
assert.equal(images.length,2,'ordinary impact glyph unchanged');assert.equal(ctx.ballContactFX[0].life,.30);
assert(game.includes('!burning&&(piercingCritical||z.hp>0&&!critical)'),'no duplicate general critical spark');
assert(game.includes('if(p.pierceHit&&captureOnly)continue;'),'piercing debris never enters bloom');
assert(game.includes("f[2],f[3],'enemy',piercing)"),'physics collision invokes scoped piercing presentation');
console.log('PASS 72 crowded hits: 72 readable cyan cues, <=6 local glow sources, ordinary critical and ice unchanged, no duplicate additive glyphs.');
