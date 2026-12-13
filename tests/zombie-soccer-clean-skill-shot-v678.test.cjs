'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const view=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
const render=view.slice(view.indexOf('function paintBallFace('),view.indexOf('function paintGoals('));
const rings=[],balls=[];
const g={save(){},restore(){},translate(){},rotate(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},ellipse(){}};
const colors=['#70d5ff','#ff7777'],superArt={fire:['red','amber'],power:['gold','yellow'],pierce:['cyan','blue']};
const paint=vm.runInNewContext(render+';paintBallFace',{paths:new Map(),g,colors,superArt,ring:(...xs)=>rings.push(xs),ballStamp:(...xs)=>balls.push(xs)});
for(const [team,skill] of [[0,'fire'],[1,'pierce'],[0,'power']]){
 rings.length=0;paint({id:1,x:50,y:65,special:{team,skill,[skill]:true}});
 assert.deepEqual(rings.at(-1),[50,65,16,16,colors[team],2.7]);
}
rings.length=0;paint({id:1,x:50,y:65,special:null});assert.equal(rings.length,0);
assert.equal(balls.length,4);
assert.doesNotMatch(render,/drawSkillIcon|roundRect/);
const scope=view.slice(view.indexOf('function drawSuperSupport()'),view.indexOf('function render()'));
assert.match(scope,/drawSkillIcon\(skill,40\)/);assert.match(scope,/drawSkillIcon\(id,21\)/);assert.match(scope,/Math\.PI\*2\*ratio/);
console.log('PASS regular and charged balls have no icons; team rings, falling items and both keeper timers remain');
