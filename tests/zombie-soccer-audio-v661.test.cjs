'use strict';
const assert=require('node:assert/strict'),{build,effortCueForHero}=require('../dist/zombie-soccer-audio.js');
const context={createBuffer:(channels,frames,rate)=>({
 channels,frames,rate,data:[],copyToChannel(c,i){this.data[i]=c;},
})};
const a=build(context),b=build(context),duration=(x)=>x.frames/x.rate;
assert.deepEqual(Object.fromEntries(Object.entries(a).map(([k,v])=>[k,v.length])),{whistle:1,crowd:1,crowdDirect:1,away:1,groan:6,effortBoy:4,effortGirl:4});
assert.equal(duration(a.whistle[0]),.38);
assert.ok(duration(a.crowd[0])>1.75&&duration(a.away[0])>1.4);
for(const [name,clips] of Object.entries(a)){
 for(const [i,clip] of clips.entries()){
  assert.deepEqual(clip.data,b[name][i].data);
  assert.equal(clip.channels,['crowd','crowdDirect','away'].includes(name)?2:1);
  for(const c of clip.data){
   let peak=0,sum=0,dc=0;for(const x of c){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));sum+=x*x;dc+=x;}
   assert.ok(peak>.45&&peak<.80);assert.ok(Math.sqrt(sum/c.length)>.04);assert.ok(Math.abs(dc/c.length)<.011);
   assert.ok(Math.abs(c[0])<.002&&Math.abs(c.at(-1))<.002);
  }
 }
}
assert.notDeepEqual(a.crowd[0].data[0],a.crowd[0].data[1]);
assert.notDeepEqual(a.groan[0].data[0],a.groan[1].data[0]);
console.log('Seven sound groups, deterministic nonverbal voice variants, stereo crowd and headroom verified');
// Main roster IDs are stable, including RIA's historical "liam" ID.
const cast={ace:'Boy',ruby:'Girl',liam:'Girl',mechanic:'Boy',scarlet:'Girl',
 luna:'Girl',bunny:'Girl',zero:'Boy',riot:'Boy',yuki:'Girl',peach:'Girl'};
assert.deepEqual(Object.fromEntries(Object.keys(cast).map(id=>[id,effortCueForHero(id)])),
 Object.fromEntries(Object.entries(cast).map(([id,group])=>[id,'effort'+group])));
assert.equal(effortCueForHero('constructor'),null);
assert.equal(effortCueForHero('unknown'),null);
function pitch(clip){
 const x=clip.data[0],lo=Math.floor(clip.rate*.055),hi=Math.floor(clip.rate*.115);
 let best=-1,lag=0;
 for(let d=52;d<=110;d++){
  let xy=0,xx=0,yy=0;
  for(let i=lo+d;i<hi;i++){xy+=x[i]*x[i-d];xx+=x[i]*x[i];yy+=x[i-d]*x[i-d];}
  const correlation=xy/Math.sqrt(xx*yy);
  if(correlation>best){best=correlation;lag=d;}
 }
 return clip.rate/lag;
}
const boys=a.effortBoy.map(pitch),girls=a.effortGirl.map(pitch);
assert.ok(Math.min(...boys)>=230&&Math.max(...boys)<=330, boys);
assert.ok(Math.min(...girls)>Math.max(...boys)+20, girls);
const vm=require('node:vm'),fs=require('node:fs');
const view=fs.readFileSync('dist/zombie-soccer-view.js','utf8'),outputs=[];
const cues=vm.createContext({muted:false,ac:{state:'running',currentTime:1},soundAt:new Map(),CX:240,
 match:[{id:'mechanic'},{id:'liam'}],window:{ZZSoccerAudio:{effortCueForHero}},
 matchCue:(...args)=>outputs.push(args),originalCue:()=>true});
vm.runInContext(view.slice(view.indexOf('function cue('),view.indexOf("const options=$('options-dialog')")),cues);
cues.cue('return',1,{team:0,x:100});
cues.cue('return',2,{team:1,x:299});
cues.cue('return',3,{team:1,x:299});
cues.cue('bump',4,{team:1,x:221});
cues.muted=true;
cues.cue('return',5,{team:0,x:100});
assert.deepEqual(outputs.map(x=>x[0]),['effortBoy','effortGirl','groan']);
console.log('All eleven keepers routed by cast, both returns audible in the same frame, distinct estimated pitch bands:',boys,girls);
