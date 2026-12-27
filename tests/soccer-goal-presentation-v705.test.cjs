'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {build,GOAL_CONTACT_SECONDS:GOAL_STRIKE}=require('../dist/zombie-soccer-audio.js');
const bank=build({createBuffer:(channels,frames,rate)=>({channels,frames,rate,pcm:[],copyToChannel(x,i){this.pcm[i]=x;}})});
assert.equal(GOAL_STRIKE,.095);
const rms=x=>Math.sqrt(x.reduce((a,b)=>a+b*b,0)/x.length);
for(const key of ['crowd','away']){
 const {pcm:[l,r],channels,frames,rate}=bank[key][0],at=t=>Math.round(t*rate);
 assert.equal(channels,2);
 assert(frames/rate>=2.1);
 assert(rms(l.slice(at(.002),at(.020)))>.025,'v715 immediate vocal attack at the score event');
 assert(rms(l.slice(at(.005),at(.06)).map((v,i)=>v-r[at(.005)+i]))>.035,'early stereo crowd before synchronized net strike');
 assert(rms(l.slice(at(.095),at(.133)))>rms(l.slice(at(.25),at(.39)))*1.15,'defined net transient');
 assert(rms(l.slice(at(.7),at(1.45)))>.1,'sustained crowd body');
 assert(rms(l.slice(at(.4),at(1.2)).map((v,i)=>v-r[at(.4)+i]))>.12,'wide stands');
 assert(l.every(v=>Math.abs(v)<.80)&&r.every(v=>Math.abs(v)<.80),'headroom');
}
const view=fs.readFileSync('dist/zombie-soccer-view.js','utf8'),part=(a,b)=>view.slice(view.indexOf(a),view.indexOf(b,view.indexOf(a)));
let W=450,H=710,now=1000;
const cameraWorld={style:{}},goalScreen={style:{opacity:'0'}},netImpulse=[null,null],impactFX=[];
const cam=vm.createContext({W,H,GOAL_STRIKE,cameraWorld,goalScreen,netImpulse,impactFX,cameraActive:false,flashRendered:false,lastScreenFlashAt:-Infinity,flashHit:null,lastFlashCandidate:null,
 paused:false,document:{hidden:false},options:{open:false},reducedMotion:{matches:false},reducedTransparency:{matches:false},performance:{now:()=>now}});
vm.runInContext(part('const cameraWeights=','function render(){'),cam);
const wall={kind:'wall',x:6,y:330,t:.035,id:1},save={...wall,kind:'return'},strike={...wall,kind:'superShot'};
const {soccerCameraPose:pose,updateSoccerCamera:update}=cam;
assert.equal(pose(null,[]),null);
assert(pose(null,[wall]).zoom<pose(null,[save]).zoom&&pose(null,[save]).zoom<pose(null,[strike]).zoom);
for(const [laneX,end] of [[170,1],[280,0]]){
 const hit={end,x:laneX,age:GOAL_STRIKE+.025},p=pose(hit,[strike]);
 assert(p.zoom>1.07);assert.equal(p.x,laneX/W);assert.equal(p.y,end?.135:.865);
 assert(-p.x*(p.zoom-1)+p.dx<=1e-9);
 assert((1-p.x)*(p.zoom-1)+p.dx>=-1e-9);
 assert(-p.y*(p.zoom-1)+p.dy<=1e-9);
 assert((1-p.y)*(p.zoom-1)+p.dy>=-1e-9);
 assert.equal(pose({...hit,age:GOAL_STRIKE-.005},[]),null);
 assert.equal(pose({...hit,age:GOAL_STRIKE+.53},[]),null);
}
netImpulse[1]={end:1,x:183,age:GOAL_STRIKE+.03};update();
assert.match(cameraWorld.style.transform,/scale\(1\.0/);
assert(goalScreen.style.opacity>.10&&goalScreen.style.opacity<.20);
assert.equal(goalScreen.style.background,'#def3ff');
now+=270;netImpulse[0]={end:0,x:264,age:.13};netImpulse[1].age=.4;update();
assert.equal(goalScreen.style.opacity,'0','goals in quick succession cannot strobe');
now+=600;netImpulse[0]={end:0,x:264,age:.13};netImpulse[1]=null;update();
assert.equal(goalScreen.style.background,'#ffe1d7');
assert(goalScreen.style.opacity>.10);
cam.reducedMotion.matches=true;update();
assert.equal(cameraWorld.style.transform,'');
assert.equal(goalScreen.style.opacity,'0');
now+=600;cam.reducedMotion.matches=false;cam.reducedTransparency.matches=true;
netImpulse[0]={end:0,x:230,age:.13};update();
assert.equal(goalScreen.style.opacity,'0');assert.notEqual(cameraWorld.style.transform,'');
cam.paused=true;update();assert.equal(cameraWorld.style.transform,'');
const voices=[];
const audio=vm.createContext({muted:false,ac:{state:'running',currentTime:1},soundAt:new Map(),CX:225,matchCue:(...v)=>voices.push(v),originalCue:()=>false});
vm.runInContext(part('function cue(',"const options=$('options-dialog')"),audio);
audio.cue('goal',1,{team:0});audio.cue('own',2,{team:1});
assert.equal(voices.length,1);assert.deepEqual(voices[0],['crowd',1,225,1.12,3]);
audio.ac.currentTime=1.3;audio.cue('own',3,{team:1});assert.equal(voices[1][0],'away');
audio.ac.currentTime=1.6;audio.muted=true;audio.cue('goal',4,{team:0});assert.equal(voices.length,2);
console.log('PASS v705 directional bounded goal camera, layered impact weight, rate-limited full-field pulse, reduced motion, stereo score-onset timing and mute');

