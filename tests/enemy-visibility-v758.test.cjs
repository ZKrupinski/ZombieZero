'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('dist/assets/ip/v2/object-zombies.js','utf8');
const art={yellow_brain_cube:{w:40,h:43,ax:20,ay:43,src:'data:image/webp;base64,yellow'},'elite-2':{w:56,h:56,ax:28,ay:56,src:'data:image/webp;base64,bottle'},E02:{w:56,h:56,ax:28,ay:46,src:'data:image/webp;base64,sneaker'}};
const imgs=[],draws=[];
class Img{set src(v){this.url=v;imgs.push(this);if(v.startsWith('data:')){this.naturalWidth=this.naturalHeight=96;this.onload?.()}else this.onerror?.()}get src(){return this.url}}
const w={ZZEnemyStandbyArt:art},ctx={save(){},restore(){},drawImage(...a){draws.push(a)}};
const env={window:w,Image:Img,Date,console};vm.runInNewContext(src,env);
const api=w.ZZObjectSprite;
const z={x:100,y:120,w:33,h:44,form:7,seed:1};
api.prefetch(['yellow_brain_cube']);api.prefetchEnemyStandby(['yellow_brain_cube','elite-2','E02']);
assert.equal(api.enemyStandbyLoading(['yellow_brain_cube','elite-2','E02']),false);
assert.equal(api.available(z),false,'both primary requests inaccessible');
assert(api.draw(ctx,z,0));assert.equal(draws.at(-1)[0].src,art.yellow_brain_cube.src);
assert.equal(draws.at(-1)[2]+draws.at(-1)[4],166,'same wheel/feet floor pivot');
assert(api.drawEnemyStandby(ctx,{...z,form:0,eliteKind:2}));assert.equal(draws.at(-1)[0].src,art['elite-2'].src);
assert(api.drawEnemyStandby(ctx,{...z,form:0,eliteKind:2,newEnemyId:'E02'}));assert.equal(draws.at(-1)[0].src,art.E02.src);
const n=imgs.length;for(let i=0;i<120;i++)assert(api.draw(ctx,z,i/60));assert.equal(imgs.length,n,'no per-frame fallback texture creation');
console.log('PASS stage-7 yellow cube unavailable, exact bottle/new-elite standby, same anchor and allocation-free repeated rendering');
