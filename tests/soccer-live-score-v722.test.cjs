'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync('dist/zombie-soccer-view.js','utf8'),html=fs.readFileSync('dist/zombie-soccer.html','utf8');
assert.match(html,/class="match-hud"><output id="match-time".*id="match-status".*id="live-player">0<\/span> <b>:<\/b> <span id="live-rival">0/);
assert.match(html,/#live-player\{color:#38aaff\}/);assert.match(html,/#live-rival\{color:#ff5057\}/);
assert.doesNotMatch(html,/#match-status\{[^}]*background/);
const nodes={},pops=[],stops=[];
function $(id){
 return nodes[id]??={dataset:{},toggleAttribute(k,v){this[k]=v;},getAttribute(k){return this[k];},setAttribute(k,v){this[k]=v;},
 getAnimations(){return this.anim?[this.anim]:[];},
 animate({transform},{duration}){
  assert(transform.some(t=>t.includes('-.22em')&&t.includes('scale(1.29)')));
  assert.equal(transform.at(-1),'none');assert(duration<500);
  pops.push(id);this.anim={cancel:()=>{stops.push(id);this.anim=null;}};
 }};
}
const state={time:90,score:[0,0]},reducedMotion={matches:false};
const ctx=vm.createContext({$,state,reducedMotion,tr:(k,v)=>v});
vm.runInContext(code.slice(code.indexOf('const scoreBoards='),code.indexOf('// Same alpha bitmap and key lookup')),ctx);
function frame(x,y){
 state.score=[x,y];ctx.scoreboard();
 assert.equal($('live-player').textContent,String(x));assert.equal($('live-rival').textContent,String(y));
}
frame(0,0);assert.equal($('match-time').textContent,'1:30');
frame(1,0);frame(1,0);frame(2,0);frame(2,1);
assert.deepEqual(pops,['live-player','live-player','live-rival']);
assert.deepEqual(stops,['live-player']);
frame(10,2);assert.equal($('live-player').dataset.digits,2);
assert.deepEqual(pops.slice(-2),['live-player','live-rival']);
state.overtime=true;reducedMotion.matches=true;frame(10,3);assert.equal($('match-time').textContent,'GG');
vm.runInContext('scoreBoards.fill(null)',ctx);reducedMotion.matches=false;frame(0,0);
assert.equal(pops.length,5);
console.log('PASS live score, back-to-back goals, simultaneous goals, reduced motion and reset');
