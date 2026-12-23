'use strict';
const assert=require('node:assert/strict');
const {build,GOAL_CONTACT_SECONDS}=require('../dist/zombie-soccer-audio.js');
const b=build({createBuffer:(channels,frames,rate)=>({channels,frames,rate,pcm:[],copyToChannel(c,i){this.pcm[i]=c;}})});
const [cheer,boo]=[b.crowd[0],b.away[0]];
assert.equal(GOAL_CONTACT_SECONDS,.095);
assert.notDeepEqual(cheer.pcm[0].slice(6000,30000),boo.pcm[0].slice(6000,30000));
function edgeRatio(c){const a=c.pcm[0];let high=0,total=0;for(let i=12000;i<33600;i++){high+=(a[i]-a[i-1])**2;total+=a[i]**2;}return high/total;}
assert(edgeRatio(cheer)>edgeRatio(boo)*1.15,'open cheer must be brighter than rounded boo');
console.log('Distinct score and concede crowd spectra verified');
