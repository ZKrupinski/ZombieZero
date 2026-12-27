'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const S=require('../dist/zombie-soccer-sim.js');
const shots=['fire','pierce','power'];
function set(s,t,mask){
 s.support[t].active=Object.fromEntries(shots.filter((_,i)=>mask&(1<<i)).map(n=>[n,s.tick+480]));
}
function returnAt(s,t,b=s.balls[0]){
 const k=s.keep[t],d=t?1:-1;
 Object.assign(b,{x:k.x,y:k.y+d*30,vx:0,vy:-d*770,goalMouth:null,owner:null,lock:0,last:-1});
 S.tick(s,[{},{}]);
 assert.equal(s.events.at(-1).ballId,b.id,'every return identifies only the ball it changed');
 return b;
}
for(const first of [0,1])for(let incoming=1;incoming<8;incoming++)for(let outgoing=0;outgoing<8;outgoing++){
 const s=S.make(7);s.phase='play';s.z=[];
 set(s,first,incoming);set(s,1-first,outgoing);
 const b=returnAt(s,first),old=b.special,timers=s.support.map(a=>({...a.active}));
 assert.equal(old.team,first);
 // A return must also discard accumulated impact bookkeeping from the previous shooter.
 old.hitIds=424;old.hits=0;old.seconds=.5;
 returnAt(s,1-first,b);
 if(!outgoing){assert.equal(b.special,null);assert.equal(s.events.at(-1).type,'return');}
 else{
  assert.notEqual(b.special,old);assert.equal(b.special.team,1-first);
  assert.deepEqual(shots.map(id=>b.special[id]),shots.map((_,i)=>Boolean(outgoing&(1<<i))));
  assert.equal(b.special.hitIds,0);assert.ok(b.special.seconds>1);
  assert.equal(s.events.at(-1).type,'superShot');
  assert.equal(Boolean(s.events.at(-1).stacked),Boolean(outgoing&(outgoing-1)));
 }
 assert.deepEqual(s.support.map(a=>({...a.active})),timers,'ball replacement never consumes either team timer');
}
{
 const s=S.make(33);s.phase='play';s.z=[];set(s,0,1);
 s.support[0].active.dual=480;
 const b=returnAt(s,0);
 const extra={...b,id:b.id+1,x:110,y:440,vx:0,vy:-155,special:{...b.special}};
 s.balls.push(extra);returnAt(s,1,b);
 assert.equal(b.special,null);assert.equal(extra.special.team,0);assert.equal(extra.special.fire,true);
}
const view=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
const helper=view.slice(view.indexOf('function trackBallPath('),view.indexOf('function frame('));
const track=vm.runInNewContext(helper+';trackBallPath');
const home={team:0,fire:true},away={team:1,pierce:true},model={x:7,y:9,special:home,owner:null},path={charge:home,path:[{x:0,y:0}]};
track(path,model,4);assert.equal(path.path.length,2);
model.special=away;track(path,model,5);assert.equal(path.path.length,0,'no recolor of the previous side’s trail');
track(path,model,6);assert.equal(path.path.length,1);
model.special=null;track(path,model,7);assert.equal(path.path.length,0,'neutral return replaces active badge and trail at once');
assert.match(view,/const \{skill,team\}=b.special/,'team color stays in shot trail');
assert.match(view,/colors\[team\]/);
assert.doesNotMatch(view,/paintShotTeamRing/);
assert.match(view,/\[\x27#70d5ff\x27,\x27#ff7777\x27\]/);
console.log('PASS 112 opposing returns, neutral wipes, same-team skill stacking, independent multiball ownership, and no recolored legacy trails');
