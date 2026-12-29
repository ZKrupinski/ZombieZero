'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ui=fs.readFileSync('dist/garage-ui.js','utf8');
const ids=['ace','ruby','liam','mechanic','scarlet','luna','bunny','zero','riot','yuki','peach'];
const roster=ids.map(id=>({id,name:id.toUpperCase(),role:'SURVIVOR'}));
const app={window:{matchMedia:()=>({matches:true})},Math,console,performance:{now:()=>Date.now()}};
vm.createContext(app);
for(const f of ['crane','garage'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),app);
const C=app.window.ZZCrane,G=app.window.ZZGarage;
G.configureRoster(roster);G.enableCrane();
const alpha=new Uint8Array(C.MASK*C.MASK);
for(let y=28;y<68;y++)for(let x=28;x<68;x++)alpha[y*C.MASK+x]=255;
for(const h of [...roster,...C.ZOMBIES])C.registerMask(h.id,alpha);
let data=G.blank();
const capture=[],events={};
class Node{
 constructor(){this.dataset={};this.style={};this.attrs={};this.children=[];this.innerHTML='';this.clientWidth=450;this.hidden=false;this.parentNode=null;this.textContent=''}
 appendChild(n){this.children.push(n);n.parentNode=this;return n}
 setAttribute(k,v){this.attrs[k]=String(v)}
 querySelectorAll(sel){return sel==='[data-step]'?this.children.filter(n=>n.dataset.step):this.children.filter(n=>n.className==='hero-card hero-reel-proxy')}
}
const stage=new Node(),root=new Node(),empty=new Node(),left=new Node(),right=new Node();
left.dataset.step='-1';right.dataset.step='1';
stage.appendChild(left);stage.appendChild(right);
const sources=roster.map((h,i)=>({id:'hero-'+i,innerHTML:'<b>'+h.name+'</b>',textContent:h.name,click(){app.selectedHero=i;app.window.ZZRefreshHeroReel?.()}}));
root.querySelector=sel=>sel==='.hero-options'?stage:null;
root.addEventListener=(kind,cb,capture)=>{if(!capture)events[kind]=cb;else events[kind+'Capture']=cb};
root.setPointerCapture=id=>capture.push(id);
empty.querySelector=()=>null;empty.addEventListener=()=>{};
const screen={dataset:{screen:'selection'}};
const el=id=>id==='heroes'?root:id==='overlay'?screen:id.startsWith('hero-')?sources[+id.slice(5)]:empty;
Object.assign(app,{HEROES:roster,selectedHero:0,mode:'menu',$:el,document:{createElement:()=>new Node()},cancelAnimationFrame(){}});
app.window.ZZProgression={garage:()=>G.expandRoster(data),chips:()=>0};
vm.runInContext(ui,app);
const proxies=()=>stage.children.filter(n=>n.className==='hero-card hero-reel-proxy');
const visible=()=>proxies().filter(n=>!n.hidden).map(n=>ids[Number(n.dataset.reelHero)]);
const center=()=>proxies().find(n=>n.dataset.reelOffset==='0');
const assertCenter=id=>{assert.equal(ids[app.selectedHero],id);assert.equal(ids[+center().dataset.reelHero],id);assert.match(center().style.transform,/translate3d\(0\.0px,0\.0px,0\)/)};
const target={closest:s=>s==='.hero-options'?stage:null};
let now=100;
function drag(dx,cancel=false){
 const ptr={button:0,pointerId:7,target,clientX:225,clientY:200,timeStamp:now};
 events.pointerdown({...ptr,type:'pointerdown'});
 events.pointermove({...ptr,type:'pointermove',clientX:225+dx,timeStamp:now+40,preventDefault(){}});
 const n=center(),x=Number(n.style.transform.match(/translate3d\((-?\d+\.\d+)px/)[1]);
 // All edge overshoot is at most .28 card step (~33.4px at 450px).
 events[cancel?'pointercancel':'pointerup']({...ptr,type:cancel?'pointercancel':'pointerup',clientX:225+dx,timeStamp:now+50});
 now+=600;return x;
}
function arrow(a){events.click({timeStamp:now+=600,target:{closest:s=>s==='[data-step]'?a:null}})}
function key(k){events.keydown({key:k,target,preventDefault(){},stopPropagation(){}})}
function tap(node){events.click({timeStamp:now+=600,target:{closest:s=>s==='[data-reel-hero],.hero-card'?node:null}})}
const sheet=()=>JSON.parse(JSON.stringify(data));
function catchHero(id){
 data.crane={version:C.BOARD_VERSION,round:1,attempts:0,kicks:3,stirs:0,last:null,bodies:[{id,serial:'real-chute-'+now,x:45,y:C.FLOOR+45,a:0,vx:0,vy:100,w:0}]};
 assert.equal(C.modify(data,'crane-settle',{kind:'settle',x:240},roster),0);
 assert.equal(data.crane.last.rewards[0].id,id);
 app.window.ZZRefreshHeroReel();
 return data.crane.last.rewards[0];
}
assert.deepEqual(visible(),['ace']);assertCenter('ace');assert(left.hidden&&right.hidden&&left.disabled&&right.disabled);
for(const dx of [-450,450,-1500,1500]){const x=drag(dx);assert(Math.abs(x)>5&&Math.abs(x)<=34,x);assertCenter('ace');assert.deepEqual(visible(),['ace'])}
assert.equal(capture.length,4,'capture begins only for actual drags');
 // Real touch starts with implicit capture on a descendant. Moving past the
 // drag threshold transfers capture to root, so a bubbled loss from that
 // descendant must not cancel the active pointer or reset the translation.
 {
  const ptr={button:0,pointerId:77,target,clientX:225,clientY:200,timeStamp:now};
  events.pointerdown({...ptr,type:'pointerdown'});
  events.pointermove({...ptr,type:'pointermove',clientX:193,timeStamp:now+10,preventDefault(){}});
  events.lostpointercapture({...ptr,type:'lostpointercapture'});
  events.pointermove({...ptr,type:'pointermove',clientX:30,timeStamp:now+50,preventDefault(){}});
  const moved=Number(center().style.transform.match(/translate3d\((-?\d+\.\d+)px/)[1]);
  assert(moved < -10 && Math.abs(moved)<=34,moved);
  events.pointerup({...ptr,type:'pointerup',clientX:30,timeStamp:now+60});
  assertCenter('ace');
  now+=600;
 }

events.pointerdown({button:0,pointerId:9,clientX:225,clientY:200,timeStamp:now,target});
events.pointerup({type:'pointerup',pointerId:9,clientX:225,clientY:200,timeStamp:now+10,target});
assert.equal(capture.length,5,'simple click is not retargeted to parent via pointer capture');
assert(catchHero('liam').newHero);assert.deepEqual(visible(),['ace','liam']);assertCenter('ace');
assert(!left.hidden&&left.disabled&&!right.disabled);
arrow(left);assertCenter('ace');key('ArrowLeft');assertCenter('ace');
assert(Math.abs(drag(550))<=34);assertCenter('ace');
tap(proxies().find(n=>n.dataset.reelOffset==='1'));assertCenter('liam');
assert(right.disabled&&!left.disabled);assert(Math.abs(drag(-550))<=34);assertCenter('liam');
key('ArrowRight');assertCenter('liam');
assert(catchHero('ruby').newHero);assertCenter('liam');assert.deepEqual(visible(),['ace','liam','ruby']);
assert(!catchHero('liam').newHero);assertCenter('liam');
assert.deepEqual(Array.from(data.craneOwned),['ace','liam','ruby'],'duplicate payout does not move acquired hero');
data=sheet();G.expandRoster(data);app.window.ZZRefreshHeroReel();assertCenter('liam');assert.deepEqual(visible(),['ace','liam','ruby']);
assert(catchHero('scarlet').newHero);assertCenter('liam');assert.deepEqual(visible(),['ace','liam','ruby','scarlet']);
arrow(right);assertCenter('ruby');key('ArrowRight');assertCenter('scarlet');
assert(right.disabled);drag(-800);assertCenter('scarlet');
drag(800,true);assertCenter('scarlet');
drag(800);assertCenter('ace');assert(left.disabled);
assert.equal(new Set(visible()).size,visible().length);
// Legacy ownership inference has no historical timestamps: stable roster fallback.
data=G.blank();delete data.craneOwned;data.xp[10]=6;data.xp[2]=2;G.expandRoster(data);
app.window.ZZRefreshHeroReel();assertCenter('ace');assert.deepEqual(visible(),['ace','liam','peach']);
// Already recorded order is preserved on load (including out-of-order ACE and duplicates).
data.craneOwned=['peach','ace','liam','peach','unknown'];G.expandRoster(data);app.window.ZZRefreshHeroReel();
assert.deepEqual(visible(),['ace','peach','liam']);
console.log('PASS single centered Ace, two-sided elastic cap, mouse/tap/key navigation, finite ends, actual chute acquisition order, duplicate/reload/legacy recovery');
