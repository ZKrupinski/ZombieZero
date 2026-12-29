'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const noop=()=>{},els={},requested=[];
const ctx=new Proxy({},{get:(o,k)=>o[k]??noop,set:(o,k,v)=>(o[k]=v,true)});
function el(id){return els[id]??={textContent:'',innerHTML:'',style:{},hidden:false,onclick:noop,setAttribute:noop,addEventListener:noop,getContext:()=>ctx,getBoundingClientRect:()=>({width:450,height:710,left:0,top:0}),setPointerCapture:noop}}
class AudioMock{constructor(){this.currentTime=0;this.sampleRate=44100;this.destination={}}resume(){}createBuffer(n,l,s){return{getChannelData:()=>new Float32Array(l)}}createBufferSource(){return{connect:noop,start:noop,stop:noop}}createDelay(){return{delayTime:{value:0},connect:noop}}createDynamicsCompressor(){return{threshold:{value:0},ratio:{value:0},connect:noop}}createGain(){return{gain:{value:1,setValueAtTime:noop,exponentialRampToValueAtTime:noop},connect:noop}}createOscillator(){return{frequency:{setValueAtTime:noop,exponentialRampToValueAtTime:noop},connect:noop,start:noop,stop:noop}}}
const saved={};
const body={children:[],appendChild(node){this.children.push(node);node.parent=this;}};
function create(tag){
 const node={tag,children:[],attrs:{},listeners:{},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,f){this.listeners[k]=f;},append(...nodes){this.children.push(...nodes);},
  appendChild(child){this.children.push(child);},style:{},focus(){},
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}};
 if(tag==='dialog'){node.showModal=()=>{node.open=true;};node.close=()=>{node.open=false;node.listeners.close?.();};}
 return node;
}
const sandbox={navigator:{},document:{getElementById:el,addEventListener:noop},window:{AudioContext:AudioMock,addEventListener:noop},localStorage:{getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v},Path2D:class{},requestAnimationFrame:noop,setTimeout:()=>0,clearTimeout:noop,Math:Object.create(Math),console};
vm.createContext(sandbox);
for(const f of ['crane','garage','progression','fortress-mode','game'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),sandbox);
sandbox.document.createElement=create;sandbox.document.body=body;
const run=s=>vm.runInContext(s,sandbox);
const clear=(m,n)=>run(`mode='playing';runMode='${m}';wave=${n};window.ZZProgression.startRun(runMode);foes=[];beginClear()`);
const dialog=()=>body.children.find(n=>n.tag==='dialog'&&n.open);
function unlock(m,n,label){
 clear(m,n);assert.equal(run('mode'),'clearing');assert(!dialog(),'do not interrupt the start of stage clear');
 run('update(1)');assert(!dialog());run('update(1.81)');const d=dialog();assert(d,'open after stage clear');
 assert.equal(d.attrs['aria-labelledby'],'mode-unlock-title');assert.equal(d.children[1].textContent,label);assert.equal(d.children[2].tag,'img');assert.equal(d.children[2].src,'./assets/loading-v724/'+label.toLowerCase()+'.webp');assert.equal(d.children[5].textContent,'OK');
 let cancelled=false;d.listeners.cancel({preventDefault(){cancelled=true;}});assert(cancelled);
 run('pause();update(5)');assert.equal(run('wave'),n,'hold stage until OK');assert.equal(run('mode'),'clearing');
 d.children[5].onclick();assert(!dialog());run('update(.01)');assert.equal(run('wave'),n+1,'resume normal next-stage flow');
}
unlock('campaign',3,'SWARM');
// Campaign art/comic starts normally on returning to the stage flow.
run('campaignComicSession?.panel.remove();campaignComicSession=null');
clear('campaign',20);run('update(2.81)');assert(!dialog(),'campaign stage 20 cannot skip SWARM');
run('campaignComicSession?.panel.remove();campaignComicSession=null');
unlock('mini',3,'DEFENSE');
clear('mini',3);run('update(2.81)');assert(!dialog(),'repeat clear cannot repeat notice');
unlock('fortress',3,'ENDLESS');
clear('endless',51);run('update(.35);update(1.45)');assert(!dialog(),'no Soccer before Endless stage 3');
clear('endless',52);run('update(.35);update(1.45)');assert(!dialog(),'no Soccer before Endless stage 3');
clear('endless',53);assert(!dialog());run('update(.36)');const soccer=dialog();assert(soccer,'Soccer popup before next Endless stage');assert.equal(soccer.children[1].textContent,'SOCCER');assert.equal(soccer.children[2].src,'./assets/loading-v724/soccer.webp');run('update(5)');assert.equal(run('wave'),53);soccer.children[5].onclick();run('update(.36);update(1.45)');assert.equal(run('wave'),54);clear('endless',53);run('update(2)');assert(!dialog(),'repeat clear cannot repeat Soccer unlock');
console.log('PASS clear celebration waits for OK on first unlock, true sequential thresholds, repeats and Endless stage 3 unlocks Soccer');
// The actual locale module is used here, including its KO fallback path.
sandbox.URLSearchParams=URLSearchParams;
sandbox.document.documentElement={lang:'ko'};
const localeSource=fs.readFileSync('dist/locale-preview.js','utf8');
const expected={
 ko:['새 모드 해금!','메인 메뉴에서 플레이할 수 있어요.'],
 en:['NEW MODE UNLOCKED','Available from the main menu.'],
 ja:['新モード解放','メインメニューからプレイできます。']
};
const modeNames={mini:'SWARM',fortress:'DEFENSE',endless:'ENDLESS',soccer:'SOCCER'};
for(const [lang,[tag,info]] of Object.entries(expected)){
 sandbox.location={search:'?lang='+lang};
 vm.runInContext(localeSource,sandbox);
 assert.equal(sandbox.window.ZZLocale.language,lang);
 for(const [id,name] of Object.entries(modeNames)){
  assert(run(`showStageModeUnlock('${id}')`));
  const d=dialog();
  assert.equal(d.children[0].textContent,tag);
  assert.equal(d.children[1].textContent,name);
  assert.equal(d.children[4].textContent,info);
  assert.equal(d.children[5].textContent,'OK');
  d.children[5].onclick();
 }
}
console.log('PASS all 12 unlock dialogs use the selected locale and retain mode names and OK');
