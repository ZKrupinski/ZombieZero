'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const view=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
const section=(a,b)=>view.slice(view.indexOf(a),view.indexOf(b,view.indexOf(a)));
const netImpulse=[null,null],calls=[];
const g={save(){},restore(){},translate(x,y){calls.push(['position',x,y])},scale(x,y){calls.push(['scale',x,y])},
 strokeText(t){calls.push(['stroke',t,this.font])},fillText(t){calls.push(['fill',t,this.fillStyle,this.globalCompositeOperation])}};
const reducedMotion={matches:false};
const paint=vm.runInNewContext(section('function paintGoalLetters()','function scoreboard()')+';paintGoalLetters',{netImpulse,g,S:{Y0:58,Y1:702},CX:240,nativeY:1,reducedMotion,renderScale:2});
paint();assert.equal(calls.length,0);
for(const [end,color] of [[0,'#ff7777'],[1,'#70d5ff']]){
 netImpulse.fill(null);netImpulse[end]={age:.14,color};calls.length=0;
 paint();
 assert.equal(calls.filter(x=>x[0]==='position').length,1,'only scoring net is labeled');
 const [,x,y]=calls[0];assert.notEqual(x,240,'quick goal label tremor');assert(end?y<90:y>630,'goal-local, outside midfield');
 assert(calls.some(x=>x[0]==='stroke'&&x[1]==='GOAL !'&&x[2].includes('Press Start 2P')));
 assert(calls.some(x=>x[0]==='fill'&&x[1]==='GOAL !'&&x[2]===color&&x[3]==='lighter'));
 assert.equal(calls.at(-1)[2],color,'actual lettering is scoring-side color');
 reducedMotion.matches=true;calls.length=0;paint();
 assert.deepEqual(calls[0],['position',240,end?80:657]);assert.deepEqual(calls[1],['scale',1,1]);
 reducedMotion.matches=false;netImpulse[end].age=.64;calls.length=0;paint();assert.equal(calls.length,0,'marker has a short lifetime');
}
const bloom=section('function paintGoalAddBloom','function paintGoalStrike');
assert.match(bloom,/globalCompositeOperation='lighter'/);
assert.match(bloom,/createRadialGradient/);
assert.match(section('function render','function drawImpactFX'),/scoreboard\(\);paintGoalLetters\(\)/);
assert.doesNotMatch(view,/\bbanners\b|ONE-TWO!/);
console.log('PASS matched red/blue pixel goal labels, one net at a time, damped shake, short fade, reduced motion, localized additive light');
