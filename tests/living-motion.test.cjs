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
 if(!(lean[0]>.18&&lean[1]<-.18))throw Error('travel direction controls body weight '+lean);
 for(const z of actors)if(Math.abs(z._bodyLean)>combatLeanLimit(z)+1e-7)throw Error('walk tilt outside cap');
 east.impactX=-1;east.recoil=.29;
 for(let i=0;i<12;i++)updateLivingEnemyPose(east,1/60,14/60);
 if(east._bodyLean>=-.25)throw Error('recoil too weak / not directional');
 east.fortressFrozenUntil=clock+3;updateLivingEnemyPose(east,1/60,14/60);
 if(east._bodyLean!==0)throw Error('frozen sprite leaned');
 // Vertical march selects alternating weighted feet; no stationary sway only.
 const forward={x:110,y:100,w:33,h:44,seed:3};
 let min=1,max=-1;
 for(let i=0;i<90;i++){clock+=1/60;enemyAnimationClock+=1/60;forward.y+=.18;updateLivingEnemyPose(forward,1/60,14/60);min=Math.min(min,forward._bodyLean);max=Math.max(max,forward._bodyLean)}
 if(min>-.105||max<.105)throw Error('vertical walk has no visible alternating weight '+min+','+max);
 // Reserved chain motion starts only at its own staggered contact. Verify
 // delay, full lean, and settle without using a direct recoil.
 const chain={x:120,y:100,w:33,h:44,seed:2,knockFromX:100,knockFromY:100,knockChain:true,knockDuration:.52,knockDelay:.25,knockFreeze:0,knockTime:.52};
 updateLivingEnemyPose(chain,1/60,14/60);if(chain._bodyLean)throw Error('chain leans during waiting delay');
 chain.knockTime=.20;for(let i=0;i<10;i++)updateLivingEnemyPose(chain,1/60,14/60);
 if(chain._bodyLean<.33)throw Error('chain recoil unreadable '+chain._bodyLean);
 const death={x:150,y:200,w:33,h:44,seed:2},flight=deathMotionFor(death,{x:-300,y:-400});
 if(Math.abs(flight.dx+10.2)>.001||Math.abs(flight.dy+13.6)>.001||flight.angle>-.5)throw Error('lethal drift/angle incorrect '+JSON.stringify(flight));
 const depth=deathDepthFoot({z:death,t:.26,motion:flight});
 if(Math.abs(depth-(enemyGroundDepth(death)+flight.dy))>.001)throw Error('corpse depth does not follow drift');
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
 return {lean,forward:[min,max],chain:chain._bodyLean,death:flight,rollAtSpeed:trace[32],rollAfterWall:trace[70],reversalStep:trace[36]-trace[35]};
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
// Real ball contacts and staggered chain, with visible directional lethal
// movement in both ordinary and mini modes. Fixture positions only; update()
// performs the actual swept ball collision, damage and reserved knock plan.
for(const playMode of ['campaign','mini','fortress','endless']){
 const sb=runtime();sb.playMode=playMode;
 const out=vm.runInContext(`(()=>{
  start(playMode);wave=1;rack();mode='playing';clearSkills();clock=0;enemyAnimationClock=0;
  const cast=foes.filter(z=>z.form===0&&!z.boss&&!Number.isInteger(z.eliteKind)).slice(0,5);
  const [a,b,d,lethal,guard]=cast,w=a.w,h=a.h;
  for(let k=0;k<cast.length;k++){const z=cast[k];z.hp=9;z.max=12;z.row=k<3?0:k;z.col=k;delete z.arrivalTime;delete z.wormParade;}
  a.x=118;a.y=200;b.x=a.x+w+1;b.y=200;d.x=b.x+w+1;d.y=200;
  lethal.x=230;lethal.y=345;lethal.hp=1;guard.x=365;guard.y=90;
  foes=cast;balls=[newBall(72,200+h*.5,420,0,false),newBall(180,345+h*.5,420,0,false)];
  let maxHit=0,maxChain=0,death=null,chainWait=false;
  for(let i=0;i<56;i++){
   update(1/60);
   if(a.hp<9)maxHit=Math.max(maxHit,a._bodyLean||0);
   if(b.knockChain&&b.knockTime>0){maxChain=Math.max(maxChain,b._bodyLean||0);if(knockMotionProgress(b)===0)chainWait=true}
   death??=enemyDeaths.find(x=>x.source===lethal)?.motion;
   if(mode!=='playing')break;
  }
  return {maxHit,maxChain,chainWait,death,hitHP:a.hp,score};
 })()`,sb);
 assert(out.hitHP<9&&out.maxHit>.19,playMode+' actual contact '+JSON.stringify(out));
 assert(out.chainWait&&out.maxChain>.18,playMode+' delayed chain '+JSON.stringify(out));
 assert(out.death?.dx>8&&out.death.angle>.4,playMode+' actual lethal visual '+JSON.stringify(out));
 console.log('Actual ball/chain/death proof',playMode,JSON.stringify(out));
}
