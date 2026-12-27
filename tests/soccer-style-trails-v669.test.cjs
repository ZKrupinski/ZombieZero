'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('dist/game.js','utf8');
const take=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const commands=[];
let batch=[];
const g={
 save(){},restore(){},
 beginPath(){batch=[]},
 moveTo(...args){batch.push(['m',...args])},
 lineTo(...args){batch.push(['l',...args])},
 quadraticCurveTo(...args){batch.push(['q',...args])},
 closePath(){batch.push(['z'])},
 fill(){commands.push({type:'fill',color:this.fillStyle,path:batch})},
 stroke(){commands.push({type:'stroke',color:this.strokeStyle,path:batch})}
};
const ctx=vm.createContext({Math,g,fxEnabled:true,has:k=>ctx.skills.includes(k)});
vm.runInContext(take('const ARCADE_SKILL_TRAILS=', '// V83:'),ctx);
const step=(shape,keys,r)=>{
 ctx.path=Array.from({length:49},(_,i)=>({x:shape==='return'?Math.min(i,48-i)*4:i*4,y:10,s:i*4}));
 ctx.skills=keys;ctx.r=r;commands.length=0;
 vm.runInContext('drawBallSkillTrail({},r,path);drawSimpleSkillTrailAccent({},r,path)',ctx);
 return commands;
};
const identity={
 fire:['#ff642d','#ffd461','#fff7d3'],
 pierce:['#45bcff','#90ffff','#ebffff'],
 power:['#dcaf36','#fff185','#fffbea']
};
for(const [type,colors] of Object.entries(identity)){
 const q=step('line',[type],8);
 assert.deepEqual(q.slice(0,3).map(x=>x.color),colors);
 assert.ok(q[0].path[0][2]>q[0].path[12][2],type+' trail tapers');
 assert.equal(q[3].type,type==='fire'?'fill':'stroke');
 assert.ok(q[3].path.some(x=>x[0]===(type==='fire'?'q':'l')));
}
assert.equal(step('line',[],8).length,0);
for(const shape of ['line','return'])for(const r of [4,8,12]){
 const q=step(shape,['fire','pierce','power'],r);
 assert.equal(q.length,5,'three ribbon layers + one flame fill + one streak stroke');
 assert.ok(q.every(b=>b.path.flatMap(p=>p.slice(1)).every(Number.isFinite)));
 assert.ok(q.every(b=>b.path.length<=40));
 assert.ok(ctx.path.arcadeSkillEdge.edge.length<=17);
 if(shape==='return')assert.equal(q[0].path.filter(a=>a[0]==='m').length,2,'break at the physical reversal');
}
const scene=take('function draw(){','// V349: measure real RAF');
assert.match(scene,/const trailPath=getBallRenderTrailPath\(b,r\)/);
assert.equal(scene.split('captureBloom(()=>drawElementalTrailBody').length,2);
assert.match(scene,/fxRenderer\.composite\(g,stackedBallGlow\(\)\)/);
assert.match(scene,/drawHeroBallTrail\(b,r,trailPath\)/);
console.log('PASS v669: main-mode Soccer colors and three silhouettes, bounded stacked cost, reversal, unchanged ordinary trail and one cached bloom capture.');
