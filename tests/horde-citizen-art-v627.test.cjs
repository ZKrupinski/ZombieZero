'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('dist/game.js','utf8');
const section=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert(i>=0&&j>i,a);return source.slice(i,j)};
const img={},paints=[],shadows=[],hitFX=[],rects=[],stack=[];
let x=0,y=0,sx=1,sy=1;
const point=(a,b)=>[x+a*sx,y+b*sy];
const g={
 save(){stack.push([x,y,sx,sy])},restore(){[x,y,sx,sy]=stack.pop()},
 translate(a,b){[x,y]=point(a,b)},scale(a,b){sx*=a;sy*=b},rotate(){},
 drawImage(...args){const [a,b,w,h]=args.slice(-4);paints.push([...point(a,b),w*sx,h*sy]);}
};
const p={x:100,y:682,alive:true,dying:0,phase:0,style:0,identity:0};
const env={g,window:{},citizens:[p],clock:0,mode:'playing',runMode:'campaign',cheerTime:0,H:710,fxEnabled:false,
 Math,rect:(a,b,w,h)=>rects.push([...point(a,b),w*sx,h*sy]),
 drawTrashContact:()=>hitFX.push([sx,sy]),
 drawHardGroundShadow:(...args)=>shadows.push(args)};
vm.createContext(env);
vm.runInContext(section('const isFortress=','// Scale raw zombie displacement')+
 section('function citizenSpriteFrame(','// Citizen support uses its own projectiles'),env);
const frame=()=>{paints.length=shadows.length=rects.length=hitFX.length=0;env.drawCrowd();assert.equal(stack.length,0);assert.deepEqual(hitFX,[[1,1]],'incoming contact graphics are world space');};
for(const variant of ['modern','legacy','fallback']){
 env.window=variant==='modern'?{ZZCitizenCast18:{ready:true,sheets:[img],cell:128}}:variant==='legacy'?{ZZCitizenCast:{ready:true,attack:img,cheer:img}}:{};
 for(const pose of ['idle','support','hurt','returning']){
  Object.assign(p,{alive:pose!=='hurt',dying:pose==='hurt'?.8:0,returning:pose==='returning'?.6:0,supportTime:pose==='support'?.25:0});
  env.runMode='campaign';frame();
  const original=(paints.length?paints:rects.slice(2)).map(a=>a.slice()),shadow=shadows[0];
  for(const mode of ['endless','mini','fortress']){
   env.runMode=mode;frame();
   const scale=mode==='endless'?1:.75,foot=p.y+21;
   assert.deepEqual(shadows[0].slice(0,4),[p.x,foot,shadow[2]*scale,shadow[3]*scale]);
   assert.deepEqual(rects.slice(0,2),[[20,659,410,4],[20,663,410,3]],'railing unchanged');
   const actual=paints.length?paints:rects.slice(2);
   assert.equal(actual.length,original.length);
   actual.forEach((a,i)=>a.forEach((v,j)=>{
    const [u,b,w,h]=original[i];
    const expect=[p.x+(u-p.x)*scale,foot+(b-foot)*scale,w*scale,h*scale];
    assert(Math.abs(v-expect[j])<1e-9,variant+' '+pose+' '+mode);
   }));
  }
 }
}
// Full board: 18 foreground citizens and 19 render-only seats with
// varied art in the back. Blank the crowd after all citizens are gone.
env.citizens=Array.from({length:18},(_,i)=>({...p,x:48+i*(354/17),y:682+(i%2)*5,
 identity:i,phase:i*.9,alive:true,returning:0}));
env.window={ZZCitizenCast18:{ready:true,sheets:env.citizens.map(()=>img),cell:128}};
const snapshot=JSON.stringify(env.citizens);
for(const [mode,count,w] of [['campaign',18,52],['mini',37,39],['fortress',37,39],['endless',18,52]]){
 env.runMode=mode;paints.length=0;env.drawCrowd();
 assert.equal(paints.length,count);
 assert(paints.every(a=>a[2]===w&&a[3]===w));
 if(count===37){
  const centers=paints.map(a=>a[0]+a[2]*.5);
  assert(Math.min(...centers)<35&&Math.max(...centers)>415,'back row spans the outside seats');
  for(let i=0;i<17;i++){
   const a=env.citizens[i],b=env.citizens[i+1];
   assert(Math.abs(centers[i+1]-(a.x+b.x)*.5)<1e-6,'every foreground gap has a back seat');
  }
 }
 assert.equal(JSON.stringify(env.citizens),snapshot,'rendering never changes the collision roster');
}
env.runMode='mini';env.citizens.forEach(c=>{c.alive=false;c.dying=0});paints.length=0;
env.drawCrowd();assert.equal(paints.length,0,'no phantom crowd persists after all citizens are gone');
assert(source.includes('const box={x:p.x-10,y:p.y-13,w:20,h:34};'),'gameplay guard hitbox unchanged');
assert(fs.readFileSync('dist/index.html','utf8').includes('v629-packed-stands'));
assert(fs.readFileSync('dist/sw.js','utf8').includes('v629-packed-stands'));
console.log('PASS: SWARM and DEFENSE 75% citizen art and filled visual crowd, unchanged gameplay roster and other modes.');
