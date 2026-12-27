'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ui=fs.readFileSync('dist/crane-ui.js','utf8');
const engine=fs.readFileSync('dist/crane.js','utf8');
const advance=vm.runInNewContext(ui.slice(ui.indexOf(' function advancePlayback('),ui.indexOf(' function tick(now)'))+';advancePlayback');
function playback(phase,opts={}){
 const frames=Array.from({length:60},()=>({claw:{phase,settling:!!opts.settling},prizes:opts.prizes||[]}));
 const sim={done:true,frames,advance(){throw Error('finished physics must not rerun')}};
 let a={command:{kind:opts.kind||'grab'},session:sim,t:.25};
 advance(a,1/60);
 return a.t-.25;
}
assert(playback('emptyReturn')>2*playback('lift'),'miss returns faster without changing grab physics');
assert(playback('fall',{prizes:['ace']})>3*playback('release'),'speed up after the visible prize');
assert.equal(playback('fall'),playback('release'),'do not speed up an unconfirmed falling prize');
assert(playback('fall',{settling:true})>8*playback('release'),'speed up settled claw tail');
assert.equal(playback('fall',{settling:true,kind:'reset'}),playback('release'),'reset cadence unchanged');
let args;const session={done:false,frames:[{claw:{phase:'lift'}}],advance(...v){args=v;}};
const pending={command:{kind:'grab'},session,t:0};advance(pending,.016);
assert.equal(pending.t,0,'cannot outrun real generated frames');
assert.deepEqual(args,[42,5],'prebuffer is time-bounded');
assert.match(engine,/settleSteps\(b.bodies,120,k=>push\(k,\{\.\.\.c,settling:true\}\),collect\)/);
assert.match(ui,/frame\?\.prizes\?\.length>\(anim\.shownPrizes\|\|0\)/,'show sound and prize on the collector frame, not the save');
assert.match(ui,/craneMusicResultUntil=prizeGlowAt\+1250/);
console.log('Crane: short returned-claw tail, bounded prebuffer, unchanged physical prize receipt.');
