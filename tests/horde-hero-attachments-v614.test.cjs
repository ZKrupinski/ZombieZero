'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const game=fs.readFileSync('dist/game.js','utf8');
const section=(a,b)=>{const from=game.indexOf(a),to=game.indexOf(b,from+a.length);assert(from>=0&&to>from);return game.slice(from,to)};
const calls=[];
const c={selectedHero:0,clock:0,runMode:'campaign',mode:'playing',car:204,PY:584,VIEW_DELTA:0,
 heroCarShadowFoot(){return 627+c.VIEW_DELTA;},poison:40,POISON_MAX:100,poisonGaugeAlpha:1,groggyTime:0,poisonFlash:0,
 g:{globalAlpha:1,save(){},restore(){},fillRect(...a){calls.push(a);}}};
vm.createContext(c);
vm.runInContext(section('const HELD_BALL_OFFSETS','// Impact pose')+section('function heroHordeArtScale(','function withHeroHordeArtScale(')+section('function newBall(','// The first serve')+section('function drawPoisonGauge(){','function drawGroggyFeedback(){'),c);
const run=s=>vm.runInContext(s,c);
const nearly=(a,b)=>assert(Math.abs(a-b)<1e-9,`expected ${a} to equal ${b}`);
for(const mode of ['campaign','endless','mini','fortress']){
 c.runMode=mode;
 for(let i=0;i<11;i++){
  c.selectedHero=i;
  for(const view of [0,90]){
   c.VIEW_DELTA=view;c.PY=584+view;
   const base=run('baseHeldBallOffset()'),ball=run('newBall()');
   const scale=mode==='mini'||mode==='fortress'?.6:1,pivot=(i===3?625:627)+view;
   nearly(ball.x,c.car+base.x*scale);
   nearly(ball.y,pivot+(c.PY+base.y-pivot)*scale);
   assert(ball.held);
   calls.length=0;run('drawPoisonGauge()');
   assert.deepEqual(calls[0].slice(2),[10,22],'retain readable meter size');
   assert.equal(calls[0][0],Math.round(c.car+(i===2?-31:31)*scale-(i===2?8:0))-1);
   assert.equal(calls[0][1],Math.round(pivot+(c.PY-33-pivot)*scale-10)-1);
  }
 }
}
assert(game.includes('withHeroHordeArtScale(heroHordePivotY(),playerSprite)'));
assert(game.includes('const origin=heldBallOffset();\n balls[0].x=car+origin.x;balls[0].y=PY+origin.y;'));
console.log('PASS held ball and poison gauge follow every hero around its wheel pivot; standard modes and dimensions preserved');
