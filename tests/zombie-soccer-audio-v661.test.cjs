'use strict';
const assert=require('node:assert/strict'),{build}=require('../dist/zombie-soccer-audio.js');
const context={createBuffer:(channels,frames,rate)=>({
 channels,frames,rate,data:[],copyToChannel(c,i){this.data[i]=c;},
})};
const a=build(context),b=build(context),duration=(x)=>x.frames/x.rate;
assert.deepEqual(Object.fromEntries(Object.entries(a).map(([k,v])=>[k,v.length])),{whistle:1,crowd:1,away:1,groan:6,effortLow:4,effortHigh:4});
assert.equal(duration(a.whistle[0]),.38);
assert.ok(duration(a.crowd[0])>1.75&&duration(a.away[0])>1.4);
for(const [name,clips] of Object.entries(a)){
 for(const [i,clip] of clips.entries()){
  assert.deepEqual(clip.data,b[name][i].data);
  assert.equal(clip.channels,['crowd','away'].includes(name)?2:1);
  for(const c of clip.data){
   let peak=0,sum=0,dc=0;for(const x of c){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));sum+=x*x;dc+=x;}
   assert.ok(peak>.45&&peak<.80);assert.ok(Math.sqrt(sum/c.length)>.04);assert.ok(Math.abs(dc/c.length)<.011);
   assert.ok(Math.abs(c[0])<.002&&Math.abs(c.at(-1))<.002);
  }
 }
}
assert.notDeepEqual(a.crowd[0].data[0],a.crowd[0].data[1]);
assert.notDeepEqual(a.groan[0].data[0],a.groan[1].data[0]);
console.log('Six sound groups, deterministic nonverbal voice variants, stereo crowd and headroom verified');
