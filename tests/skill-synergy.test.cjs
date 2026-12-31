'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const synergy=require('../dist/skill-synergy.js');
const noop=()=>{},elements={},drawCtx=new Proxy({},{get:(o,k)=>o[k]??noop,set:(o,k,v)=>(o[k]=v,true)});
function el(id){return elements[id]??={textContent:'',innerHTML:'',style:{},hidden:false,
 addEventListener:noop,setAttribute:noop,getContext:()=>drawCtx,
 getBoundingClientRect:()=>({width:450,height:710,left:0,top:0}),setPointerCapture:noop}}
class AudioMock{
 constructor(){this.currentTime=0;this.sampleRate=44100;this.destination={}}
 resume(){}createBuffer(n,len){return{getChannelData:()=>new Float32Array(len)}}
 createBufferSource(){return{connect:noop,start:noop,stop:noop}}
 createDelay(){return{delayTime:{value:0},connect:noop}}
 createGain(){return{gain:{value:1,setValueAtTime:noop,exponentialRampToValueAtTime:noop},connect:noop}}
 createOscillator(){return{frequency:{setValueAtTime:noop,exponentialRampToValueAtTime:noop},connect:noop,start:noop,stop:noop}}
}
const sandbox={navigator:{},document:{getElementById:el,addEventListener:noop},
 window:{AudioContext:AudioMock,addEventListener:noop,ZZSkillSynergy:synergy},localStorage:{getItem:()=>0,setItem:noop},
 Path2D:class{},requestAnimationFrame:noop,setTimeout:()=>0,clearTimeout:noop,
 Math:Object.create(Math),console};
vm.createContext(sandbox);

const every={fire:1,power:1,pierce:1,slow:1,dual:1,triple:1};
for(const mode of ['campaign','mini','fortress','endless'])assert.equal(synergy.mask(every,mode),7);
for(const mode of ['soccer','menu','paused','unknown'])assert.equal(synergy.mask(every,mode),0);
for(const k of Object.keys(every))assert.equal(synergy.mask({[k]:1},'campaign'),0);
assert.equal(synergy.mask({slow:1,triple:1},'campaign'),synergy.STATIC);
assert.equal(synergy.mask({fire:0,power:1},'campaign'),0);
assert.deepEqual(synergy.announced(1,7).map(r=>r.id),['flame','static']);
for(const r of synergy.recipes)for(const l of ['ko','en','ja'])assert.ok(synergy.name(r,l));
const dense=Array.from({length:144},(_,i)=>({x:Math.floor(i%18)*20,y:Math.floor(i/18)*26,w:16,h:22,hp:10,burn:0}));
let scans=0,applied=0;
const tracked=new Proxy(dense,{get(target,key){if(key===Symbol.iterator)scans++;return Reflect.get(target,key,target)}});
const sess=synergy.create();
for(let i=0;i<1000;i++)sess.hit(7,1,tracked,dense[10],210,40,.6,true,()=>true,()=>{applied++;return true});
assert.equal(scans,3,'all-six-ball burst does not multiply neighbourhood scans');
assert.ok(applied<=5,'one burst can affect at most 2+1+2 neighbours');
sess.hit(7,1.69,tracked,dense[10],210,40,.6,true,()=>true,()=>true);
assert.equal(scans,3,'cooldowns use gameplay clock, not frame count');
sess.reset();sess.hit(7,1.69,tracked,dense[10],210,40,.6,true,()=>true,()=>true);
assert.equal(scans,6,'new round resets cooldown');
assert.equal(sess.hit(7,4,[],null,200,40,1,true,()=>false,()=>{throw Error('stage changed')}),0);
const src=fs.readFileSync('dist/game.js','utf8');
vm.runInContext(src+`
function check(c,m){if(!c)throw Error(m)}
function near(a,b){return Math.abs(a-b)<1e-8}
function foe(x,y=100,boss=false){return {x,y,w:33,h:44,hp:18,max:20,kind:0,form:0,boss,seed:2,flash:0,burn:0,burnTick:0,spreadTick:0,row:1,col:Math.floor(x/45)}}
Math.random=()=>.5;mode='playing';runMode='campaign';wave=10;clock=100;fx=[];particles=[];
clearSkills();fxEnabled=true;
activate('fire',225,505);
const pairNames=new Set(window.ZZSkillSynergy.recipes.flatMap(r=>[r.ko,r.en,r.ja]));
const blastColor=window.ZZSkillSynergy.recipes.find(r=>r.id==='blast').color;
const pairSparks=()=>particles.filter(p=>p.color===blastColor).length;
check(!fx.some(f=>pairNames.has(f.text))&&pairSparks()===0,'single skill no combo label or spark');
activate('power',225,505);
check(!fx.some(f=>pairNames.has(f.text))&&pairSparks()===6,'real pickup shows one graphic spark only');
activate('power',225,505);
check(!fx.some(f=>pairNames.has(f.text))&&pairSparks()===6,'refresh cannot spam pair graphic or label');
check(active.fire===SKILLS.fire.duration*hero().duration&&active.power===SKILLS.power.duration*hero().duration,'existing durations unchanged');
fxEnabled=false;
const primary=foe(88),nearLeft=foe(35),nearRight=foe(141),far=foe(280),boss=foe(88,43,true);
foes=[primary,nearLeft,nearRight,far,boss];combo=0;const initialBlastScore=score;
hit(primary,null,false);
check(score-initialBlastScore===75,'one direct + two secondary ordinary damage scores, no synthetic direct-hit combo');
check(near(nearLeft.hp,17.2)&&near(nearRight.hp,17.2),'physical hit triggers nearest 2 blast targets');
check(far.hp===18&&boss.hp===18&&combo===1,'no far/boss extra damage or synthetic direct contacts');
check(applyBallSynergy(primary,primary.x+16.5,primary.y+22,false)===0,'same frame no repeated splash');
clock+=.71;
check(applyBallSynergy(primary,primary.x+16.5,primary.y+22,false)===2,'cooldown expires in gameplay time');
clearSkills();active={fire:10,pierce:10};clock+=1;
const p=foe(80),close=foe(130),extended=foe(180),farther=foe(240);
foes=[p,close,extended,farther];
hit(p,null,true);
check(p.burn>0&&close.burn>0&&extended.burn>0&&extended.burnDepth===1,'piercing fire adds one non-propagating neighbour beyond base impact');
check(farther.burn===0&&burningCount()<=fireProfile(0).maxActive,'no further chain or cap overrun');
clearSkills();active={fire:10,pierce:10};clock+=1;
foes=[foe(20),foe(60),foe(100),foe(140),foe(180),foe(220),foe(260)];
for(const z of foes.slice(0,fireProfile(0).maxActive))ignite(z);
check(applyBallSynergy(foes[5],foes[5].x+16.5,foes[5].y+22,true)===0,'existing global fire cap still respected');
check(burningCount()===fireProfile(0).maxActive,'fire cap unchanged');
clearSkills();active={slow:14,dual:16,triple:16};clock+=1;
const a=foe(88),b=foe(35),d=foe(141),e=foe(280),f=foe(88,43,true);
foes=[a,b,d,e,f];
check(applyBallSynergy(a,a.x+16.5,a.y+22,false)===2,'multi-slow chooses two nearest');
check(near(b.hp,17.55)&&near(d.hp,17.55)&&near(b.trashStopUntil,clock+.55)&&b.hitHold>=.55,'static chip and stagger');
check(e.hp===18&&f.hp===18&&!f.trashStopUntil,'static never affects far actors or freezes a boss');
for(let i=0;i<6;i++)check(applyBallSynergy(a,a.x+16.5,a.y+22,false)===0,'six balls share cooldown');
active.slow=0;clock+=3;
check(applyBallSynergy(a,a.x+16.5,a.y+22,false)===0,'expiration immediately disables recipe');
active.slow=14;runMode='soccer';
check(applyBallSynergy(a,a.x+16.5,a.y+22,false)===0,'explicitly excluded soccer');
runMode='campaign';mode='paused';clock+=3;
check(applyBallSynergy(a,a.x+16.5,a.y+22,false)===0,'no proc while paused');
console.log('PASS: real pickup + direct contact synergy, timers, fire cap, shared cooldown, no boss/Soccer secondary hits, no paused proc');
`,sandbox);
const html=fs.readFileSync('dist/index.html','utf8'),sw=fs.readFileSync('dist/sw.js','utf8');
assert.ok(html.indexOf('<script src="skill-synergy.js?')<html.indexOf('<script src="game.js?'));
assert.ok(sw.includes("'./skill-synergy.js?v=1'"));
assert.ok(!fs.readFileSync('dist/zombie-soccer.html','utf8').includes('skill-synergy.js'));
console.log('PASS: 144-actor target search bounded across 1000 contacts; boot/precache integration; Soccer untouched');
