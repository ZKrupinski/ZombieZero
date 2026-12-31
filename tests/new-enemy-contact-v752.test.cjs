'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync('dist/new-enemy-runtime.js','utf8');
function setup(){let api;class Image{set src(v){v=v.split("?")[0];const c=Object.values(api.catalog).find(x=>Object.values(x.files).includes(v));const k=Object.keys(c.files).find(k=>c.files[k]===v);[this.naturalWidth,this.naturalHeight]=c.dims[k];queueMicrotask(()=>this.onload());}decode(){return Promise.resolve()}}
const box={window:{},Image,setTimeout,clearTimeout};vm.runInNewContext(src,box);api=box.window.ZZNewEnemySprites;return api;}
function actor(c,mini=1){return {newEnemyId:c.id,x:180,y:90,w:c.baseWidth*mini,h:c.baseHeight*mini,miniBaseH:c.baseHeight,miniScale:mini,seed:0,row:0,col:1,newSignatureNext:0};}
test('30 families: actual cel top/bottom, regular/mini scale and blank head gaps',async()=>{
 const s=setup();let falseHead=0,overhang=0,total=0;
 for(const c of Object.values(s.catalog)){
  assert(await s.request([c.id]));
  for(const pose of ['idle','front','left','right','attack','hit',...(c.boss?['special_b']:[])])for(let frame=0;frame<8;frame++){
   for(const mini of [1,.6]){
    const a=actor(c,mini);a.newSignature={clip:pose,frame};
    const p=s.contactProfile(a,0);assert(p&&p.w>0&&p.h>0,c.id);
    // Every occupied band hits its own center; just outside true alpha is empty.
    const {bands,originX,originY,unit}=p;
    for(let i=0;i<bands.length;i+=4){
     const x=originX+(bands[i]+bands[i+2])*.5*unit,y=originY+(bands[i+1]+bands[i+3])*.5*unit;
     assert(s.ballContact(p,x,y,0.05*mini),[c.id,pose,frame,i]);
     total++;
    }
    assert.equal(s.ballContact(p,p.x+p.w*.5,p.y-9*mini,8*mini),null,c.id);
    assert.equal(s.ballContact(p,p.x+p.w+9*mini,p.y+p.h*.5,8*mini),null,c.id);
    if(p.y-a.y>9*mini){assert.equal(s.ballContact(p,a.x+a.w*.5,a.y,8*mini),null);falseHead++;}
    // A genuine alpha overhang outside the old rectangle remains hittable.
    const i=Array.from({length:bands.length/4},(_,j)=>j*4).find(i=>originX+bands[i]*unit<a.x-1);
    if(i!==undefined){assert(s.ballContact(p,originX+bands[i]*unit+.25*unit,originY+(bands[i+1]+bands[i+3])*.5*unit,.1));overhang++;}
    if(mini===.6){const full=actor(c);full.newSignature=a.newSignature;const q=s.contactProfile(full,0);assert(Math.abs(p.w-q.w*.6)<1e-6&&Math.abs(p.h-q.h*.6)<1e-6);}
   }
  }
 }
 assert(falseHead>100&&overhang>100,[falseHead,overhang]);console.log({totalBands:total,falseHead,overhang});
});
test('all signature props travel and persist; local shield stays source-mounted, no direction lines',async()=>{
 const s=setup();let tested=0,minTravel=Infinity;
 for(const c of Object.values(s.catalog)){
  assert(await s.request([c.id]));
  for(const seq of c.boss?[0,1]:[0]){
   s.reset();const z=actor(c);z.newSignatureSeq=seq;const ctx={foes:[z],canMove:()=>true,minX:16,maxX:()=>420,bottom:570};
   const shape=s.ruleFor(c.id,seq?'special_b':'attack')[1],stamps=[];
   const draw={save(){},restore(){},globalAlpha:1,lineTo(){assert.fail('vector line')},stroke(){assert.fail('vector stroke')},drawImage(img,sx,sy,sw,sh,x,y,w,h){stamps.push([x+w/2,y+h/2,w]);}};
   s.stepSignature(z,.016,0,ctx);s.drawEffects(draw,[z]);assert.equal(stamps.length,0);
   for(let f=1;f<Math.ceil((c.timing[0]+.035)/.016);f++)s.stepSignature(z,.016,f*.016,ctx);
   stamps.length=0;s.drawEffects(draw,[z]);assert(stamps.length>0,c.id);const initial=stamps.map(x=>x.slice());
   for(let i=0;i<48;i++)s.updateEffects(1/60,[],570);
   stamps.length=0;s.drawEffects(draw,[z]);assert(stamps.length, c.id+' survived 0.8 s');
   assert(stamps.every(x=>x[2]>=20));
   const travel=Math.max(...stamps.map((q,i)=>Math.hypot(q[0]-initial[i][0],q[1]-initial[i][1])));
   if(shape==='shield'){assert(travel<10);}
   else{minTravel=Math.min(minTravel,travel);assert(travel>65,[c.id,shape,travel]);s.cancel(z,3);assert(s.stats().effects>0,'fired art survives a hit');}
   s.reset();tested++;
  }
 }
 assert.equal(tested,42);console.log({tested,minTravel});
});
