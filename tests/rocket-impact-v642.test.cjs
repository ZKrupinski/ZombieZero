'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('dist/game.js','utf8');
const pick=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
let stacks=0,deaths=[],motion=[],lights=[],sparks=[],hits=[];
const g={globalAlpha:1,save(){stacks++},restore(){stacks--},translate(x,y){motion.push([x,y])},beginPath(){},ellipse(x,y,rx,ry){lights.push([x,y,rx,ry])},stroke(){},fillRect(){}};
const z=(x,y,extras={})=>({x:x-10,y:y-10,w:20,h:20,kind:0,form:0,hp:1,max:1,seed:1,...extras});
const east=z(245,300),west=z(155,300),north=z(200,255),south=z(200,345),center=z(200,300),outside=z(340,300);
const boss=z(210,290,{hp:10,max:10,boss:true});
const ctx={W:450,H:710,g,mode:'playing',runMode:'campaign',score:0,combo:0,clock:1,fxEnabled:true,
 window:{ZZGreenDeath:{ready:true,draw:(_g,z)=>deaths.push(z)}},
 foes:[east,west,north,south,center,boss,outside],citizens:[],balls:[],items:[],hitFlashes:[],enemyDeaths:[],
 criticalPopups:[],fireWaves:[],active:{},TYPES:[{color:'#a9d67c'}],
 clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),growth:()=>0,isMiniHorde:()=>false,has:()=>false,
 enemyAnim(){},enemyReaction(){},knockVisualPosition:z=>z,applyKnockback:z=>hits.push(z),
 effect(){},burst(){},sfx(){},feedback(){},drawTrashContact(){},drawMiniEnemy:(z,p)=>p(z),
 zombie:z=>deaths.push(z),recordKill(){},citizenReaction(){},drop(){},hud(){},skillUI(){},
 hitShakeOffset:()=>({x:0,y:0}),beginClear(){ctx.mode='clearing'},
 drawPixelBurst(...args){sparks.push(args)}
};
vm.createContext(ctx);
vm.runInContext([
 pick('function damage(', '// Fire has a hard simultaneous'),
 pick('function rocketDeathFlight(', 'function updateEnemyVisuals('),
 pick('function drawEnemyDeaths(', '// Apply a single uniform canvas transform'),
 pick('const BAZOOKA_RADIUS_MIN=', '// Approved v618 bitmap art.'),
 pick('const ROCKET_BURST_COLORS=', 'function drawJunk('),
 pick('function clearSkills(', 'function start(')
].join('\n'),ctx);
const run=x=>vm.runInContext(x,ctx);
run('rockets=[{tx:200,ty:300,radius:64,t:0,duration:.01}];updateBazooka(.02)');
const ds=ctx.enemyDeaths;assert.equal(ds.length,5);assert.equal(ctx.foes.length,2);
assert.equal(boss.hp,2);assert.equal(outside.hp,1);assert.deepEqual(hits,[boss]);
const [e,w,n,s,c]=ds.map(d=>d.rocketBlast);
assert.ok(e.dx>50&&Math.abs(e.dy)<1);assert.ok(w.dx<-50&&Math.abs(w.dy)<1);
assert.ok(n.dy<-50&&Math.abs(n.dx)<1);assert.ok(s.dy>50&&Math.abs(s.dx)<1);
assert.ok(Math.hypot(c.dx,c.dy)>60);
assert.equal(ctx.score,525);assert.ok(ds.every(d=>d.spriteMode&&d.split>=.52));
run('for(const d of enemyDeaths)d.t=.17;drawEnemyDeaths()');assert.equal(deaths.length,5);assert.equal(stacks,0);assert.equal(motion.length,5);
run('drawRocketImpact(bazookaBlasts[0],false);drawRocketImpact(bazookaBlasts[0],true)');
assert.equal(lights.length,2);assert.equal(sparks[0][4],42);assert.equal(sparks[1][4],16);assert.equal(stacks,0);
run('clearSkills(true)');assert.equal(run('bazookaBlasts.length'),1);run('clearSkills()');assert.equal(run('bazookaBlasts.length'),0);
ctx.window.ZZGreenDeath.ready=false;
ctx.foes=[z(200,300)];
run('mode="playing";rockets=[{tx:200,ty:300,radius:64,t:0,duration:.01}];updateBazooka(.02)');
const cold=ds.at(-1);assert.equal(cold.spriteMode,false);assert.equal(ctx.mode,'clearing');
deaths=[];cold.t=.34;run('drawEnemyDeaths(enemyDeaths.at(-1))');assert.equal(deaths.length,1);assert.equal(stacks,0);
console.log('PASS one blast: unchanged damage/score/radius, four-way flights, original cels and cold-art fallback, bounded bloom, shift cache');
