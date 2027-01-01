'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('dist/game.js','utf8');
function runtime(){
 const noop=()=>{},els={},g=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop,set:(o,k,v)=>(o[k]=v,true)});
 const el=id=>els[id]??={textContent:'',innerHTML:'',style:{},hidden:false,addEventListener:noop,setAttribute:noop,getContext:()=>g,getBoundingClientRect:()=>({width:450,height:710,left:0,top:0}),setPointerCapture:noop};
 let seed=778;const math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const sb={navigator:{},document:{getElementById:el,addEventListener:noop},window:{addEventListener:noop},localStorage:{getItem:()=>0,setItem:noop},Path2D:class{},requestAnimationFrame:noop,setTimeout:()=>0,clearTimeout:noop,Math:math,console};
 vm.createContext(sb);sb.document.createElement=()=>({getContext:()=>null});
 for(const name of ['fortress-mode.js','ball-pair-physics.js'])vm.runInContext(fs.readFileSync('dist/'+name,'utf8'),sb);
 vm.runInContext(source,sb);return sb;
}
const poseProbe=vm.runInContext(`(()=>{
 const east={x:100,y:100,w:40,h:44,seed:1},west={...east},renewed={...east,newEnemyId:'E01'},big={...east,boss:true,h:105};
 const actors=[east,west,renewed,big];
 for(let i=0;i<60;i++){
  clock+=1/60;enemyAnimationClock=clock;
  for(const z of actors){z.x+=(z===west?-1:1)*1.5;updateLivingEnemyPose(z,1/60,14/60)}
 }
 const lean=actors.map(z=>z._bodyLean);
 if(!(lean[0]>.025&&lean[1]<-.025))throw Error('travel direction controls body weight '+lean);
 for(const z of actors){const displacement=Math.abs(z._bodyLean)*Math.max(18,z.h*1.3),limit=z.newEnemyId?1.5:z.boss?3:2.5;if(displacement>limit+1e-7)throw Error('sprite tilt outside cap')}
 east.impactX=-1;east.recoil=.29;
 for(let i=0;i<12;i++)updateLivingEnemyPose(east,1/60,14/60);
 if(east._bodyLean>=-.02)throw Error('recoil not directional');
 east.fortressFrozenUntil=clock+3;updateLivingEnemyPose(east,1/60,14/60);
 if(east._bodyLean!==0)throw Error('frozen sprite leaned');
 const b=newBall(180,250,430,0,false),trace=[];
 for(let i=0;i<72;i++){
  if(i===36){b.vx=-430;ballImpact(b,'x',-1,'wall')}
  b.x+=b.vx/60;const before=[b.x,b.y,b.vx,b.vy];
  updateBallSpin(b,1/60);
  if(before.some((v,j)=>v!==[b.x,b.y,b.vx,b.vy][j]))throw Error('spin changed physics');
  trace.push(b.spinVelocity);
 }
 if(trace[32]<9||trace[70]>-9)throw Error('wider rolling rate or reversal missing '+trace[32]+','+trace[70]);
 if(Math.abs(trace[36]-trace[35])>3.5)throw Error('abrupt rotation reversal');
 return {lean,rollAtSpeed:trace[32],rollAfterWall:trace[70],reversalStep:trace[36]-trace[35]};
})()`,runtime());
console.log('Pose/roll proof',JSON.stringify(poseProbe));
// Compare full actual simulation, not fabricated motion: identical seeded
// gameplay with the former upright render and old cosmetic spin restored.
function replay(before,m){
 const sb=runtime();sb.before=before;sb.playMode=m;
 return vm.runInContext(`(()=>{
  if(before){
   updateLivingEnemyPose=()=>{};
   updateBallSpin=(b,dt)=>{
    if(!b||!Number.isFinite(dt)||dt<=0)return;
    if(selectedHero===4){b.spinVelocity=0;b.spinAngle=0;return}
    const factor=HERO_BALL_SPIN_FACTORS[selectedHero]||1,speed=Math.hypot(b.vx||0,b.vy||0),
     goal=(b.held?.95:clamp(speed/92,2.7,7.1))*factor*(b.spinDirection||1),
     easing=1-Math.exp(-dt*6.5);
    b.spinVelocity=(b.spinVelocity||0)+(goal-(b.spinVelocity||0))*easing;
    b.spinAngle=((b.spinAngle||0)+b.spinVelocity*dt)%(Math.PI*2);
   };
  }
  start(playMode);wave=playMode==='mini'?20:4;rack();mode='playing';
  clearSkills();activate('fire');activate('pierce');activate('power');
  balls=Array.from({length:6},(_,i)=>newBall(80+i*55,425+i%2*25,(i%2?-1:1)*120,-250,false));
  const snapshots=[];
  for(let i=0;i<180;i++){
   target=225+Math.sin(i/15)*115;
   update(1/60);
   snapshots.push(JSON.stringify({mode,score,lives,car,foes:foes.map(z=>[z.x,z.y,z.hp,z.burn,z.hitHold,z.knockTime]),balls:balls.map(b=>[b.x,b.y,b.vx,b.vy,b.held,b.hitLock,b.pierceContacts.size]),skills:active}));
   if(mode!=='playing')break;
  }
  return {snapshots,frames:snapshots.length,remaining:foes.length,balls:balls.length};
 })()`,sb,{timeout:45000});
}
for(const mode of ['campaign','mini','fortress','endless']){
 const a=replay(true,mode),b=replay(false,mode);
 assert.deepEqual(Array.from(a.snapshots),Array.from(b.snapshots),mode+' exact deterministic replay');
 assert(a.frames>=60,mode+' exercised enough combat');
 console.log('Physics unchanged:',mode,a.frames+' frames',a.remaining+' enemies',a.balls+' balls');
}
