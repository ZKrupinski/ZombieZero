const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
const listeners={},els={},vars={},classes=new Set();function el(id){return els[id]??={textContent:'',style:{},handlers:{},children:[],appendChild(item){this.children.push(item);item.parentNode=this},addEventListener(k,f){this.handlers[k]=f},showModal(){this.open=true},close(){this.open=false;this.handlers.close?.()},getBoundingClientRect(){return{height:50}}}}
const root={style:{setProperty:(k,v)=>vars[k]=parseFloat(v)},classList:{toggle:(k,on)=>on?classes.add(k):classes.delete(k),contains:k=>classes.has(k)}};
const stage={},main={},bar=el('bar'),machine={children:[stage,...[62,34,34,0,18,28].map(h=>({getBoundingClientRect:()=>({height:h})}))]};let resumed=0;
const s={console,mode:'playing',pause:()=>s.mode=s.mode==='paused'?'playing':'paused',resizeCanvas:()=>resumed++,getComputedStyle:()=>({paddingTop:'0',paddingBottom:'0'}),requestAnimationFrame:fn=>fn(),navigator:{userAgent:'Android',platform:'Linux',maxTouchPoints:1},window:{innerWidth:390,innerHeight:800,matchMedia:q=>({matches:q==='(pointer: coarse)'}),visualViewport:{height:800,width:390,addEventListener(){}},addEventListener:(k,f)=>listeners[k]=f},document:{documentElement:root,fullscreenElement:null,getElementById:el,querySelector:q=>({'main':main,'.machine':machine,'.stage':stage,'.app-bar':bar,'.guide':el('guide')})[q],addEventListener:(k,f)=>listeners[k]=f}};
vm.createContext(s);vm.runInContext(fs.readFileSync('dist/app.js','utf8'),s);
for(const [width,height] of [[390,800],[360,640],[412,915],[660,720],[720,720],[844,390],[658,1536],[1182,1344]]){
 s.window.innerWidth=width;s.window.innerHeight=height;
 s.window.visualViewport.width=width;s.window.visualViewport.height=height;
 listeners.resize();
 assert(classes.has('compact-app'),'all modes hide bottom chrome');
 const scale=Math.min(width/450,height/710);
 const boardWidth=450*scale,boardHeight=710*scale;
 assert.equal(vars['--board-width'],boardWidth,'contain game board width at fixed 450:710 aspect');
 assert.equal(vars['--board-height'],boardHeight,'contain board height prevents ultra-long and squashed games');
 assert.equal(vars['--board-offset-x'],(width-boardWidth)/2,'symmetric left/right letterboxing');
 assert.equal(vars['--board-offset-y'],(height-boardHeight)/2,'symmetric top/bottom letterboxing');
 assert.equal(vars['--ui-scale'],scale,'HUD and game canvas share one uniform scale');
 assert(Math.abs(boardWidth/boardHeight-450/710)<1e-10,'game aspect ratio is invariant');
 assert.equal(classes.has('portrait-play'),height>=width,'square and portrait are full-bleed');
 assert.equal(classes.has('landscape-game'),height<width,'landscape preserves sprite aspect');
}
const actions=el('options-actions').children;
for(const id of ['sound','bgm','fx','fullscreen','install','share','zz-language-option','share-url']){
 assert(actions.includes(el(id)),id+' moved into options');
}
assert(!actions.includes(el("help")),"Help no longer appears in options");
assert.equal(actions.indexOf(el("zz-language-option")),actions.indexOf(el("share"))+1,"Language occupies the former Help slot");
// All core buttons still function from the options menu.
s.mode='playing';el('options-toggle').onclick();
assert.equal(s.mode,'paused');assert(el('options-dialog').open);
el('options-close').onclick();assert.equal(s.mode,'playing');
await el('fullscreen').onclick();assert.equal(el('app-dialog').open,true);assert.equal(s.mode,'paused');assert.match(el('app-message').textContent,/지원하지/);
root.requestFullscreen=async()=>s.document.fullscreenElement=root;s.document.exitFullscreen=async()=>s.document.fullscreenElement=null;await el('fullscreen').onclick();assert(s.document.fullscreenElement);await el('fullscreen').onclick();assert.equal(s.document.fullscreenElement,null);
// Explicit fullscreen use consumes the automatic attempt for this page.
assert.equal(typeof el('start').handlers.click,'function');
let calls=0;
root.requestFullscreen=async()=>{calls++;s.document.fullscreenElement=root};
await el('start').handlers.click();await el('endless').handlers.click();
assert.equal(calls,0,'manual exit never re-arms automatic fullscreen');
// A fresh page permits exactly one auto request, including simultaneous taps.
vm.runInContext(fs.readFileSync('dist/app.js','utf8'),s);
let resolveRequest;
root.requestFullscreen=()=>{calls++;return new Promise(resolve=>{resolveRequest=()=>{s.document.fullscreenElement=root;resolve()}})};
const first=el('start').handlers.click();
await el('endless').handlers.click();
assert.equal(calls,1,'pending fullscreen requests cannot overlap');
resolveRequest();await first;
s.document.fullscreenElement=null;
await el('start').handlers.click();await el('endless').handlers.click();
assert.equal(calls,1,'no automatic re-entry after native exit');
root.requestFullscreen=async()=>{calls++;s.document.fullscreenElement=root};
await el('fullscreen').onclick();assert.equal(calls,2,'manual retry still works');
await el('fullscreen').onclick();assert.equal(s.document.fullscreenElement,null);
// An older standalone install still needs native immersive mode.
// Repeated start after manual exit must not re-enter; explicit retry must work.
s.window.matchMedia=q=>({matches:q==='(display-mode: standalone)'});
listeners.pageshow();
assert.equal(el('overlay-fullscreen').hidden,false,'standalone retains manual fullscreen shortcut');
await el('start').handlers.click();await el('endless').handlers.click();
assert.equal(calls,2,'no automatic reentry in standalone after exit');
await el('fullscreen').onclick();assert.equal(calls,3,'standalone explicit fullscreen works');
await el('fullscreen').onclick();assert.equal(s.document.fullscreenElement,null);
vm.runInContext(fs.readFileSync('dist/app.js','utf8'),s);
await el('start').handlers.click();await el('endless').handlers.click();
assert.equal(calls,4,'fresh standalone launch requests fullscreen once');
s.document.fullscreenElement=null;
await el('start').handlers.click();assert.equal(calls,4,'standalone exit does not rearm');
s.window.matchMedia=q=>({matches:q==='(display-mode: fullscreen)'});
listeners.pageshow(); // Apply installed display mode on launch.
await el('start').handlers.click();await el('endless').handlers.click();await el('fullscreen').onclick();
assert.equal(calls,4,'immersive PWA launches without native fullscreen requests');
assert.equal(el('overlay-fullscreen').hidden,true,'immersive PWA hides manual entry shortcut');
s.window.matchMedia=q=>({matches:q==='(pointer: coarse)'});
s.navigator.userAgent='Android';s.navigator.maxTouchPoints=1;
let prompted=0;listeners.beforeinstallprompt({preventDefault(){},prompt:async()=>prompted++,userChoice:Promise.resolve({outcome:'accepted'})});await el('install').onclick();assert.equal(prompted,1);assert.match(el('install').textContent,/설치됨/);
s.navigator.userAgent='iPhone';await el('install').onclick();assert.match(el('app-message').textContent,/Safari/);
let prevented=0;listeners.touchmove({target:{closest:()=>null},preventDefault:()=>prevented++});listeners.touchmove({target:{closest:()=>({})},preventDefault:()=>prevented++});assert.equal(prevented,1);
const manifest=JSON.parse(fs.readFileSync('dist/manifest.webmanifest'));assert.equal(manifest.display,'fullscreen');for(const i of manifest.icons)assert(fs.existsSync('dist/'+i.src));assert(fs.readFileSync('dist/index.html','utf8').includes('manifest.webmanifest'));
console.log('PASS: all portrait and square viewports fill width/height, no bottom controls, options pause/resume and fullscreen/install');
})().catch(e=>{console.error(e);process.exit(1)});
