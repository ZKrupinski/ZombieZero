'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const S=require('../dist/zombie-soccer-sim.js');
const view=fs.readFileSync(path.join(__dirname,'../dist/zombie-soccer-view.js'),'utf8');
const extract=(from,to)=>view.slice(view.indexOf(from),view.indexOf(to));
const goalEvent=(end,x,own=false,golden=false,depth=S.BALL_R-6)=>{
 const state=S.make(23,90,undefined,[1,0]);
 state.phase='play';state.overtime=golden;
 const y=end===0?S.Y0:S.Y1,dir=end===0?-1:1;
 state.z.forEach((z,i)=>{z.x=i%2?400:75;z.y=240+i*20;z.stun=2});
 state.balls=[Object.assign(state.balls[0],{x,y:y+depth*dir,vx:0,vy:420*dir,goalMouth:end,
  owner:null,cleanKick:own,playTeam:1-end})];
 const ballId=state.balls[0].id;
 S.tick(state,[{},{}]);
 return {e:state.events.find(e=>e.type==='goal'||e.type==='own'),state,ballId};
};
const top=goalEvent(0,190),bottom=goalEvent(1,282,true),golden=goalEvent(0,243,false,true);
for(const [info,team,type] of [[top,0,'goal'],[bottom,1,'own'],[golden,0,'goal']]){
 assert.equal(info.e?.type,type);assert.equal(info.e.team,team);
 assert.equal(info.e.ballId,info.ballId);assert.equal(info.state.score[team],1);
}
assert.equal(golden.state.phase,'end');
assert.equal(goalEvent(0,95).e,undefined,'side-wall rebound is not a goal');
const calls=[];
let mode='full',now=1000;
const rings=[],ballStamps=[];
const g=new Proxy({},{
 get:(obj,k)=>obj[k]??((...args)=>{
  calls.push({k,args,op:obj.globalCompositeOperation,alpha:obj.globalAlpha});
  if(k==='createRadialGradient')return {addColorStop(){}};
 })
});
const goals=[{id:'home'},{id:'away'}],netImpulse=[null,null],goalLabels=[null,null],scoredBalls=[];
const ctx=vm.createContext({
 S,W:S.W,H:S.H,CX:S.CX,CY:S.CY,Y1:S.Y1,BALL_R:S.BALL_R,DT:S.DT,
 GOAL_STRIKE:.095,GOAL_VISUAL:.56,nativeY:1,colors:['#70d5ff','#ff7777'],reducedMotion:{matches:false},
 itemBirths:null,keeperVictoryAge:[Infinity,Infinity],cue(){},tr:(k,v)=>v,superArt:{},goals,netImpulse,goalLabels,scoredBalls,
 sharpImage:()=>true,comicBeat:0,paths:new Map(),banners:[],sparks:[],impactFX:[],pulses:[],state:{balls:[]},
 ballStamp:(...x)=>ballStamps.push(x),ring:(...x)=>rings.push(x),g,
 document:{hidden:false},navigator:{vibrate:(...x)=>{calls.push({k:'vibrate',args:x});return true;}},
 localStorage:{getItem:()=>mode},performance:{now:()=>now},lastGoalBuzz:-Infinity
});
vm.runInContext(extract('function buzzGoal','function ring')+extract('function paintGoals','const scoreBoards='),ctx);
ctx.event({type:'wall',x:70,y:S.Y0,id:1});
assert.equal(scoredBalls.length,0);assert.equal(calls.filter(x=>x.k==='vibrate').length,0);
ctx.event(top.e);assert.equal(scoredBalls.length,1);assert.equal(scoredBalls[0].x,top.e.x);
assert.equal(netImpulse[1].color,'#70d5ff');assert.equal(goalLabels[1].color,'#70d5ff');assert.equal(calls.filter(x=>x.k==='vibrate').length,1);
calls.length=0;ctx.paintGoals();
assert.equal(ballStamps.length,1);assert.equal(ballStamps[0][1],top.e.y);
assert.ok(!calls.some(c=>c.k==='createRadialGradient'),'no premature net strike');
calls.length=0;ballStamps.length=0;scoredBalls[0].age=.115;ctx.paintGoals();
const hot=calls.filter(c=>c.k==='drawImage'&&c.args[0]===goals[1]);
assert.ok(hot[0].args[1]>=496,'struck net selects animation frame');
assert.ok(Math.abs(hot[0].args[6]-(S.Y0-64))>=6,'first mesh recoil is visually clear');
assert.ok(hot.length===2&&hot[1].op==='screen'&&hot[1].alpha>.75,'single stronger flash on the net');
assert.ok(calls.some(c=>c.k==='createRadialGradient'&&c.args.at(-1)>=66),'broad localized bloom');
assert.ok(calls.filter(c=>c.k==='stroke').length>=13,'directional impact sparks');
scoredBalls[0].age=.47;calls.length=0;ctx.paintGoals();
assert.equal(calls.filter(c=>c.k==='drawImage'&&c.args[0]===goals[1]).length,1,'bright flash does not repeat');
assert.ok(calls.some(c=>c.k==='fillRect'&&c.op==='screen'&&c.alpha<.3),'only faint afterglow remains');
scoredBalls[0].age=.115;
assert.ok(ballStamps[0][1]<top.e.y,'ball continues into net after score');
ctx.reducedMotion.matches=true;calls.length=0;ctx.paintGoals();
const quiet=calls.find(c=>c.k==='drawImage'&&c.args[0]===goals[1]);
assert.equal(quiet.args[6],S.Y0-64,'reduced-motion net stays in place');
now+=300;mode='off';calls.length=0;ctx.event(bottom.e);
assert.equal(scoredBalls.length,2);assert.equal(netImpulse[0].color,'#ff7777');assert.equal(goalLabels[0].color,'#ff7777');
assert.ok(!calls.some(c=>c.k==='vibrate'));
now+=300;mode='player';ctx.event(bottom.e);assert.ok(!calls.some(c=>c.k==='vibrate'));
now+=300;mode='full';ctx.event(bottom.e);assert.ok(calls.some(c=>c.k==='vibrate'));
console.log('Score/own goal/golden end vs wall; ball retention, contact flash, net jolt, haptics and reduced motion passed.');
