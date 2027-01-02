'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('dist/game.js','utf8');
const pick=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
let stacks=0,deaths=[],motion=[],lights=[],sparks=[],cores=[],squares=[],hits=[],labels=[],bursts=0;
const g={globalAlpha:1,save(){stacks++},restore(){stacks--},translate(x,y){motion.push([x,y])},
 beginPath(){this.path=null},ellipse(x,y,rx,ry){this.path={ellipse:[x,y,rx,ry]}},
 moveTo(x,y){this.path={start:[x,y]}},lineTo(x,y){this.path.end=[x,y]},
 stroke(){if(this.path?.ellipse)lights.push({alpha:this.globalAlpha,r:this.path.ellipse[2]});else if(this.path?.end)sparks.push({alpha:this.globalAlpha,...this.path})},
 fill(){},createRadialGradient(x,y,a,b,c,r){const grad={r,stops:[],addColorStop(...s){this.stops.push(s)}};cores.push(grad);return grad;},
 fillRect(){squares.push({alpha:this.globalAlpha,fill:this.fillStyle})}};

const z=(x,y,extras={})=>({x:x-10,y:y-10,w:20,h:20,kind:0,form:0,hp:1,max:1,seed:1,...extras});
const east=z(245,300),west=z(155,300),north=z(200,255),south=z(200,345),center=z(200,300),outside=z(340,300);
const boss=z(210,290,{hp:10,max:10,boss:true});
let itemBirthClears=0;
const ctx={itemBirths:{clear(){itemBirthClears++}},W:450,H:710,g,mode:'playing',runMode:'campaign',score:0,combo:0,clock:1,fxEnabled:true,
 window:{ZZGreenDeath:{ready:true,draw:(_g,z)=>deaths.push(z)}},
 foes:[east,west,north,south,center,boss,outside],citizens:[],balls:[],items:[],hitFlashes:[],enemyDeaths:[],
 criticalPopups:[],fireWaves:[],active:{},TYPES:[{color:'#a9d67c'}],
 clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),growth:()=>0,isMiniHorde:()=>false,has:()=>false,
 enemyAnim(){},enemyReaction(){},knockVisualPosition:z=>z,applyKnockback:z=>hits.push(z),
 effect(...args){labels.push(args)},burst(){bursts++},sfx(){},feedback(){},drawTrashContact(){},drawMiniEnemy:(z,p)=>p(z),
 zombie:z=>deaths.push(z),recordKill(){},citizenReaction(){},drop(){},hud(){},skillUI(){},
 hitShakeOffset:()=>({x:0,y:0}),beginClear(){ctx.mode='clearing'}
};
vm.createContext(ctx);
vm.runInContext([
 pick('const endlessMasteryDamage=', 'const maxHeroLives='),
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
assert.equal(labels[0][7],true,'blast caption must not also render the generic pixel burst');
assert.equal(bursts,0,"direct rocket casualties cannot stack generic bursts");
assert.equal(ctx.hitFlashes.length,0,"direct rocket hits use only the rocket presentation");
const frames=[0,.016,.05,.12,.24,.38,.46,.57,.60].map(t=>{
 lights=[];sparks=[];cores=[];squares=[];
 run('bazookaBlasts[0].t='+t+';drawRocketImpact(bazookaBlasts[0],false)');
 const base={lights:[...lights],sparks:[...sparks],cores:[...cores],squares:[...squares]};
 lights=[];sparks=[];cores=[];squares=[];
 run('drawRocketImpact(bazookaBlasts[0],true)');
 assert.equal(lights.length,0,'the expanding ring must not add a big bloom');
 assert.ok(sparks.length<=5&&sparks.every(x=>x.alpha<=.34));
 assert.ok(squares.every(x=>x.alpha<=.28));
 return base;
});
assert.equal(frames[0].sparks.length,0);
assert.ok(frames[1].sparks.length<frames[3].sparks.length);
assert.ok(frames[3].lights[0].r>frames[2].lights[0].r);
assert.ok(frames[4].lights[0].alpha<frames[3].lights[0].alpha);
assert.ok(frames[5].sparks.length>0,'embers should outlast the flash');
assert.equal(frames[5].cores.length,0);
assert.ok(frames.slice(0,5).flatMap(f=>f.cores).every(c=>c.r<=16&&c.stops.at(-1)[1].endsWith(',0)')));
assert.ok(frames.flatMap(f=>f.squares).every(s=>s.fill.stops?.length===3),'never a solid rectangular flash');
assert.equal(frames.at(-1).sparks.length,0);
assert.equal(stacks,0);
run('clearSkills(true)');assert.equal(run('bazookaBlasts.length'),1);run('clearSkills()');assert.equal(run('bazookaBlasts.length'),0);assert.equal(itemBirthClears,2,'each skill reset clears item spawn effects');
ctx.window.ZZGreenDeath.ready=false;
ctx.foes=[z(200,300)];
run('mode="playing";rockets=[{tx:200,ty:300,radius:64,t:0,duration:.01}];updateBazooka(.02)');
const cold=ds.at(-1);assert.equal(cold.spriteMode,false);assert.equal(ctx.mode,'clearing');
deaths=[];cold.t=.34;run('drawEnemyDeaths(enemyDeaths.at(-1))');assert.equal(deaths.length,1);assert.equal(stacks,0);
console.log('PASS one blast: unchanged damage/score/radius, four-way flights, original cels and cold-art fallback, staggered sparks, soft flash and bounded bloom, shift cache');
