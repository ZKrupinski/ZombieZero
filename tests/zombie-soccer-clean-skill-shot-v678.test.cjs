'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const view=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
const render=view.slice(view.indexOf('function paintBallFace('),view.indexOf('function paintGoals('));
const balls=[];
const paint=vm.runInNewContext(render+';paintBallFace',{paths:new Map(),ballStampSize:()=>27,ballStamp:(...xs)=>balls.push(xs)});
for(const [team,skill] of [[0,'fire'],[1,'pierce'],[0,'power']]){
 const charge={team,skill,[skill]:true};paint({id:1,x:50,y:65,special:charge});
 assert.equal(balls.at(-1).at(-1),charge,'base sprite receives the current charge');
}
paint({id:1,x:50,y:65,special:null});
assert.equal(balls.at(-1).at(-1),null);
assert.equal(balls.length,4);
assert.doesNotMatch(render,/drawSkillIcon|ellipse|paintShotTeamRing|\bring\s*\(/);
const scope=view.slice(view.indexOf('function drawSuperSupport()'),view.indexOf('function render()'));
assert.match(scope,/drawSkillIcon\(skill,40\)/);assert.match(scope,/drawSkillIcon\(id,21\)/);assert.match(scope,/Math\.PI\*2\*ratio/);
console.log('PASS regular and charged balls have no icons; shared bitmap lighting, falling items and both keeper timers remain');
