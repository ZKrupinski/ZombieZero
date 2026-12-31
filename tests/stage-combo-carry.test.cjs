'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const noop=()=>{},files=['crane','garage','season','progression','fortress-mode','endless-growth','game'];
const saved=new Map();let writes=0,blocked=false;
const canvas=new Proxy({createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop,set:(o,k,v)=>(o[k]=v,true)});
class AudioMock{
 constructor(){this.currentTime=0;this.sampleRate=44100;this.destination={}}
 resume(){}
 createBuffer(n,len){return{getChannelData:()=>new Float32Array(len)}}
 createBufferSource(){return{connect:noop,start:noop,stop:noop}}
 createDelay(){return{delayTime:{value:0},connect:noop}}
 createDynamicsCompressor(){return{threshold:{value:0},ratio:{value:0},connect:noop}}
 createGain(){return{gain:{value:1,setValueAtTime:noop,exponentialRampToValueAtTime:noop},connect:noop}}
 createOscillator(){return{frequency:{setValueAtTime:noop,exponentialRampToValueAtTime:noop},connect:noop,start:noop,stop:noop}}
}
function boot(){
 const els={},body={children:[],append(...nodes){for(const n of nodes)this.appendChild(n)},appendChild(n){this.children.push(n);n.parent=this}};
 function create(tag){
  const n={tag,children:[],attrs:{},listeners:{},style:{setProperty:noop},dataset:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]},removeAttribute(k){delete this.attrs[k]},addEventListener(k,f){this.listeners[k]=f},append(...children){children.forEach(c=>this.appendChild(c))},appendChild(c){c.parent=this;this.children.push(c)},focus:noop,remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}};
  if(tag==='canvas'){n.getContext=()=>canvas;}
  if(tag==='dialog'){n.showModal=()=>n.open=true;n.close=()=>{n.open=false;n.listeners.close?.()}}
  return n;
 }
 function el(id){return els[id]??=Object.assign(create('control'),{textContent:'',innerHTML:'',hidden:false,onclick:noop,getContext:()=>canvas,getBoundingClientRect:()=>({width:450,height:710,left:0,top:0}),setPointerCapture:noop})}
 const win={AudioContext:AudioMock,addEventListener:noop};
 const document={getElementById:el,addEventListener:noop};
 const env={window:win,document,localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>{if(blocked)throw Error('quota');writes++;saved.set(k,String(v))}},navigator:{},Path2D:class{},requestAnimationFrame:noop,setTimeout:()=>0,clearTimeout:noop,Math:Object.create(Math),console,URLSearchParams};
 vm.createContext(env);for(const f of files)vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),env);
 win.ZZGarage.enableCrane();
 return {env,win,p:win.ZZProgression,el,body,dom(){document.createElement=create;document.body=body},run:s=>vm.runInContext(s,env)};
}
function read(){return JSON.parse(saved.get('zz-growth-v1')||'{}')}

const fixture={version:1,legacyUnlockedModes:['mini','fortress','endless'],chips:0,levels:{},claims:{},checkpoints:{}};
const nearly=(x,y)=>assert(Math.abs(x-y)<1e-7,String(x)+' != '+y);
for(const mode of ['campaign','mini','fortress','endless']){
 saved.clear();saved.set('zz-growth-v1',JSON.stringify(fixture));
 let a=boot();
 a.run("startPrepared('"+mode+"')");
 const stage=mode==='endless'?51:1;
 assert.equal(a.run('wave'),stage);assert.equal(a.run('killCombo'),0);
 if(mode==='fortress')a.run("fortress.deploy(foes);mode='playing';saveCheckpointBoundary()");
 // Make a genuine last enemy kill with three previous kills in its streak.
 a.run("serve();Math.random=()=>.99;killCombo=3;killTimer=2.5;score=950;combo=0;citizens[0].alive=false;citizens[0].absent=20;foes=[foes[0]];foes[0].form=0;foes[0].boss=false;foes[0].hp=foes[0].max=1;damage(foes[0],1,true)");
 assert.equal(a.run('killCombo'),4);
 const cp=a.p.checkpoint(mode);assert.equal(cp.wave,stage+1);assert.equal(cp.extras.killStreak.count,4);assert.equal(cp.extras.killStreak.remaining,6);
 assert.equal(cp.citizens[0].alive,false);assert.equal(cp.career.clears,1);
 const cash=a.p.chips(),coins=a.p.garage().tickets,xp=a.p.garage().xp[0],key=cp.runKey;
 // Clear/loading/pause states cannot subtract timer time or replay rescue.
 a.run("pause();update(10);pause()");assert.equal(a.run('killCombo'),4);assert.equal(a.run('killTimer'),6);
 // Interrupted clear resumes next stage, including unresolved Endless card.
 a=boot();a.dom();a.run("start('"+mode+"')");
 const dlg=a.body.children.find(n=>n.id==='zz-checkpoint-dialog');assert(dlg&&dlg.open);dlg.children[4].onclick();
 if(mode==='endless'){
  const card=a.body.children.find(n=>n.id==='endless-growth-dialog');assert(card&&card.open);card.children[3].children[0].listeners.click();
 }
 if(mode==='fortress')a.run("fortress.deploy(foes);mode='playing';saveCheckpointBoundary()");
 if(mode==='campaign')a.run("campaignComicSession=null;mode='playing'"); // headless comic asset shim; browser proof uses actual comic
 assert.equal(a.run('wave'),stage+1);assert.equal(a.run('killCombo'),4);assert.equal(a.run('killTimer'),6);assert.equal(a.run('combo'),0);
 assert.equal(a.run('comboDisplayTime'),0);assert.equal(a.run('citizens[0].alive'),false);
 a.run("update(4)");assert.equal(a.run('killTimer'),6,'waiting for next serve keeps the carried timer intact');
 assert.equal(a.p.chips(),cash);assert.equal(a.p.garage().tickets,coins);assert.equal(a.p.garage().xp[0],xp);
 assert.equal(a.p.grant('wave',stage-(mode==='endless'?50:0),10,0),false);
 // Exactly one real next-stage kill increments the chain to five and rescues
 // exactly one citizen. There was no synthetic kill during stage transition.
 a.run("serve();update(.12)");nearly(a.run('killTimer'),5.88);
 a.run("const testKill=foes[0];testKill.form=0;testKill.boss=false;testKill.hp=testKill.max=1;damage(testKill,1,true)");
 assert.equal(a.run('killCombo'),5);assert.equal(a.run('citizens.filter(p=>p.alive).length'),18);
 assert.equal(a.run('combo'),0);assert.equal(a.p.chips(),cash);assert.equal(a.p.garage().tickets,coins);
 // Active play expires exactly as before, and ordinary miss/reset loses it.
 a.run("killTimer=.02;update(.03)");assert.equal(a.run('killCombo'),0);
 a.run("killCombo=9;killTimer=6;lives=2;balls=[newBall(225,H+80,0,400,false)];update(.016)");assert.equal(a.run('killCombo'),0);assert.equal(a.run('killTimer'),0);
 a.run("killCombo=2;killTimer=.02;update(.03)");assert.equal(a.run('killCombo'),0,'ordinary held-serve idle timer unchanged; only cleared-stage carry is frozen');
 // Reload from immutable stage-opening checkpoint, not the replayed live kill.
 a=boot();a.run("startPrepared('"+mode+"',"+JSON.stringify(a.p.checkpoint(mode))+")");assert.equal(a.run('killCombo'),4);
 assert.equal(a.p.checkpoint(mode).runKey,key);assert.equal(a.p.garage().tickets,coins);
 a.run("startPrepared('"+mode+"')");assert.equal(a.run('killCombo'),0);assert.equal(a.run('killTimer'),0);
}
const citizens=Array.from({length:18},(_,i)=>({identity:i,alive:true}));
let a=boot();a.p.startRun('campaign');
const base={mode:'campaign',wave:2,hero:'ace',score:0,lives:2,citizens};
for(const killStreak of [{count:0,remaining:6},{count:-4,remaining:3},{count:10,remaining:99},{count:3.2,remaining:4},{count:5,remaining:0}]){
 assert(a.p.saveCheckpoint({...base,extras:{killStreak}}));assert(!a.p.checkpoint('campaign').extras.killStreak);
}
assert(a.p.saveCheckpoint({...base,extras:{killStreak:{count:7,remaining:4.25,untrusted:'data'}}}));
assert.deepEqual(JSON.parse(JSON.stringify(a.p.checkpoint('campaign').extras.killStreak)),{count:7,remaining:4.25});
assert(a.p.saveCheckpoint(base));assert(!a.p.checkpoint('campaign').extras.killStreak,'old checkpoints remain valid with zero streak');
console.log('PASS all four stage-open and interrupted checkpoints carry exactly one kill streak; no duplicate rescue/reward, timer frozen on held serve/pause, expires during combat, miss/new-game reset and malformed payload rejected.');
