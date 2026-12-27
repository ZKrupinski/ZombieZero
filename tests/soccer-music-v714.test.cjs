'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {render,create,BPM,BARS}=require('../dist/zombie-soccer-music.js');
const calls=[],sources=[];
const ac={state:'running',currentTime:0,destination:{},createBuffer:(channels,frames,rate)=>({channels,frames,rate,duration:frames/rate,pcm:[],copyToChannel(c,i){this.pcm[i]=c;}}),createBufferSource(){const s={connect(){},disconnect(){},start(t,offset){calls.push(['start',t,offset]);},stop(){calls.push(['stop']);}};sources.push(s);return s;},createGain(){return {gain:{value:0,setTargetAtTime(...a){calls.push(['gain',...a]);},cancelScheduledValues(){}},connect(){},disconnect(){}};}};
const b=render(ac);assert.equal(b.channels,2);assert(Math.abs(b.duration-BARS*4*60/BPM)<1/b.rate);
for(const c of b.pcm){let p=0,sum=0;for(const x of c){assert(Number.isFinite(x));p=Math.max(p,Math.abs(x));sum+=x*x;}assert(p<.92&&Math.sqrt(sum/c.length)>.05);assert(Math.abs(c[0])<.002&&Math.abs(c.at(-1))<.005);}
assert.notDeepEqual(b.pcm[0],b.pcm[1]);
const m=create(ac);m.sync(true);m.sync(true);assert.equal(sources.length,1);assert(sources[0].loop);
ac.currentTime=2;m.sync(true);assert.equal(m.duck,undefined);assert.deepEqual(calls.filter(x=>x[0]==='gain').map(x=>x[1]),[.25]);
m.sync(false);m.sync(false);assert.equal(calls.filter(x=>x[0]==='stop').length,1);
ac.currentTime=8;m.sync(true);assert.deepEqual(calls.filter(x=>x[0]==='start').at(-1),['start',8,2]);m.stop(true);m.sync(true);assert.deepEqual(calls.filter(x=>x[0]==='start').at(-1),['start',8,0]);
const view=fs.readFileSync('dist/zombie-soccer-view.js','utf8'),html=fs.readFileSync('dist/zombie-soccer.html','utf8');
assert(view.includes("playing&&!paused&&!muted&&musicEnabled&&!document.hidden&&!options.open"));
assert.doesNotMatch(view,/soccerMusic\?\.duck/);
assert(view.includes("pagehide',()=>{suspendSoccerSurface();soccerMusic?.stop(true);}") );
assert(Number(html.match(/zombie-soccer-music\.js\?v=(\d+)/)?.[1])>=714&&html.includes('id="soc-bgm"'));
console.log('PASS v714 stereo arcade loop, single voice, unchanged score volume, pause/resume, mute and exit wiring');
