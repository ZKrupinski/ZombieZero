'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {build,GOAL_CONTACT_SECONDS}=require('../dist/zombie-soccer-audio.js');
const b=build({createBuffer:(channels,frames,rate)=>({channels,frames,rate,pcm:[],copyToChannel(c,i){this.pcm[i]=c;}})});
const rms=x=>Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length);
assert.equal(GOAL_CONTACT_SECONDS,.095);
for(const key of ['crowd','away']){
 const {pcm:[l,r],rate}=b[key][0],at=t=>Math.round(t*rate);
 const first=l.findIndex((x,i)=>Math.abs(x)>.005||Math.abs(r[i])>.005);
 assert(first>=0&&first/rate<.008,'vocal onset within 8ms of score');
 assert(rms(l.slice(at(.01),at(.05)))>.05,'no perceptible silent wait');
 let high=0,total=0;for(let i=at(.5);i<at(1.4);i++){high+=(l[i]-l[i-1])**2;total+=l[i]**2;}
 assert(high/total>.034,'bright cartoon crowd');
}
const html=fs.readFileSync('dist/zombie-soccer.html','utf8');
assert(Number(html.match(/zombie-soccer-audio\.js\?v=(\d+)/)?.[1])>=715&&Number(html.match(/zombie-soccer-music\.js\?v=(\d+)/)?.[1])>=714);
console.log('PASS v715 immediate high-register cheer and boo with synchronized net strike');
