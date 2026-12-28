'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const S=require('../dist/zombie-soccer-sim.js');
function setup(){
 const s=S.make(37);s.phase='play';s.keep[1].x=410;
 s.z.forEach((z,i)=>{z.x=z.hx=i%2?410:70;z.y=z.hy=220+i*32;z.stun=20;});
 return s;
}
const tick=s=>S.tick(s,[{},{}]);
function hit(s,team,b=s.balls[0]){
 const k=s.keep[team],dir=team?1:-1;
 Object.assign(b,{x:k.x,y:k.y+dir*30,vx:0,vy:-dir*770,goalMouth:null,owner:null,lock:0,last:-1,inv:0});
 tick(s);
 assert(['return','superShot'].includes(s.events.at(-1).type));
 return b;
}
function finish(s,b=s.balls[0],team=0){
 const dir=team?1:-1,line=team?S.Y1:S.Y0;
 Object.assign(b,{x:S.CX,y:line+dir*(S.BALL_R-6),vx:0,vy:dir*420,goalMouth:team,owner:null});
 tick(s);
 return s.events.filter(e=>['goal','own'].includes(e.type)).at(-1);
}
{
 const s=setup(),b=hit(s,0);
 assert.equal(b.directPlayerShot,true);
 for(let i=0;i<240&&!s.score[0];i++)tick(s);
 const e=s.events.find(e=>e.type==='goal');
 assert.equal(e?.direct,true,'real unobstructed player return scores directly');
 assert.equal(s.balls[0].directPlayerShot,false,'restart is a fresh ball');
}
for(const skill of [null,'fire','pierce','power']){
 const s=setup();if(skill)s.support[0].active[skill]=480;
 const b=hit(s,0),z=s.z[0];
 assert.equal(b.directPlayerShot,true);
 Object.assign(z,{x:240,hx:240,y:270,hy:270,stun:0,kx:0,ky:0});
 Object.assign(b,{x:240,y:294,vx:0,vy:-530,inv:0,lock:0});
 tick(s);
 assert(s.events.some(e=>skill?e.type==='superBreak':e.type==='bump'),'real zombie contact');
 assert.equal(b.directPlayerShot,false,skill||'normal bumper');
 assert.equal(finish(s,b).direct,undefined,'contact is never a clean goal');
}
{
 const s=setup(),b=hit(s,0);hit(s,1,b);
 assert.equal(b.directPlayerShot,false,'opposing keeper return disqualifies player shot');
 hit(s,0,b);assert.equal(b.directPlayerShot,true,'new direct player shot restores eligibility');
 assert.equal(finish(s,b).direct,true);
}
{
 const s=setup(),b=s.balls[0];assert.equal(finish(s,b).direct,undefined,'kickoff/untouched ball is not a player shot');
}
{
 const s=setup(),b=hit(s,0);assert.equal(finish(s,b,1).direct,undefined,'player own goal never rewarded');
}
{
 const s=setup();s.support[0].active.dual=480;
 const first=hit(s,0),second={...s.balls[0],id:first.id+1,x:330,y:320,vx:0,vy:-420,directPlayerShot:false};
 s.balls.push(second);
 assert.equal(finish(s,second).direct,undefined,'other ball cannot inherit direct flag');
 assert.equal(first.directPlayerShot,true);
 assert.equal(finish(s,first).direct,true);
}
const view=fs.readFileSync('dist/zombie-soccer-view.js','utf8'),out=[];
const ctx=vm.createContext({muted:false,ac:{state:'running',currentTime:1},soundAt:new Map(),CX:240,matchCue:(...a)=>{out.push(a);return true;}});
vm.runInContext(view.slice(view.indexOf('function cue('),view.indexOf("const options=$('options-dialog')")),ctx);
ctx.cue('goal',1,{team:0});ctx.cue('goal',2,{team:0,direct:true});ctx.ac.currentTime=2;
ctx.cue('own',3,{team:0});ctx.ac.currentTime=3;ctx.cue('goal',4,{team:1});ctx.muted=true;ctx.cue('goal',5,{team:0,direct:true});
assert.deepEqual(out.map(x=>[x[0],x[4]]),[['crowd',3],['crowdDirect',4],['crowd',3],['away',3]]);
assert.doesNotMatch(view,/soccerMusic\?\.duck/);
const {build}=require('../dist/zombie-soccer-audio.js');
const bank=build({createBuffer:(channels,frames,rate)=>({channels,frames,rate,copyToChannel(){}})});
assert(bank.crowdDirect[0].frames>bank.crowd[0].frames);
for(const f of ['goal-cheer-v717.mp3','goal-direct-v717.mp3'])assert(fs.statSync('dist/assets/soccer-audio-v717/'+f).size>10000);
console.log('PASS v717 actual clean shot, zombie collisions including piercing, keeper reset, multiball, own goal, direct sound, no score duck');
