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
// Mobile re-entry is repeatable, but only on real user gestures. A manual
// exit itself is not overridden; the next touch on the game restores it.
let calls=0;
const normalTarget={closest:()=>null};
const gesture=(type='pointerup',extra={})=>listeners[type]({type,isTrusted:true,pointerType:'touch',isPrimary:true,target:normalTarget,...extra});
const settle=()=>new Promise(r=>setImmediate(r));
const exit=async()=>{await el('fullscreen').onclick();listeners.fullscreenchange();assert.equal(s.document.fullscreenElement,null);};
s.navigator.userActivation={isActive:true};
root.requestFullscreen=async()=>{calls++;s.document.fullscreenElement=root};
gesture('pointerup');await settle();assert.equal(calls,1);assert(s.document.fullscreenElement);
gesture('touchend');gesture('click');await settle();assert.equal(calls,1,'one gesture, no overlapping request');
await exit();
gesture('pointerdown');await settle();assert.equal(calls,1,'touch down does not yet activate fullscreen');
gesture('touchend',{isTrusted:false});await settle();assert.equal(calls,1,'synthetic events ignored');
gesture('pointerup',{target:{closest:()=>el('fullscreen')}});await settle();assert.equal(calls,1,'manual exit control never auto enters');
s.navigator.userActivation.isActive=false;gesture('pointerup');await settle();assert.equal(calls,1,'requires transient activation');
s.navigator.userActivation.isActive=true;gesture('pointerup');await settle();assert.equal(calls,2,'second genuine touch restores after exit');
await exit();
let resolveRequest;
root.requestFullscreen=()=>{calls++;return new Promise(resolve=>{resolveRequest=()=>{s.document.fullscreenElement=root;resolve()}})};
gesture('pointerup');gesture('click');gesture('touchend');
assert.equal(calls,3,'pending fullscreen requests cannot overlap');resolveRequest();await settle();await exit();
root.requestFullscreen=async()=>{calls++;s.document.fullscreenElement=root};
s.window.matchMedia=q=>({matches:q==='(display-mode: standalone)'});
listeners.pageshow();assert.equal(el('overlay-fullscreen').hidden,false);
gesture('pointerup');await settle();assert.equal(calls,4,'older standalone restores fullscreen too');
await exit();
s.window.matchMedia=q=>({matches:q==='(display-mode: fullscreen)'});
listeners.pageshow();gesture('pointerup');await settle();assert.equal(calls,4,'immersive PWA needs no native request');
assert.equal(el('overlay-fullscreen').hidden,true,'immersive PWA hides manual entry shortcut');
s.window.matchMedia=q=>({matches:false});s.navigator.userAgent='Desktop Chrome';s.navigator.maxTouchPoints=0;gesture('pointerup');await settle();assert.equal(calls,4,'desktop never auto enters');
// A Windows touchscreen laptop is still a desktop when it exposes a fine pointer.
s.navigator.maxTouchPoints=5;s.window.matchMedia=q=>({matches:q==='(pointer: fine)'});
gesture('pointerup');await settle();assert.equal(calls,4,'touch-enabled PC never auto enters fullscreen');
s.window.innerWidth=900;s.window.innerHeight=1420;s.window.visualViewport.width=900;s.window.visualViewport.height=1420;
listeners.resize();assert.equal(vars['--desktop-lobby-scale'],2);assert(classes.has('zz-desktop-lobby-scale'));
s.window.matchMedia=q=>({matches:q==='(pointer: coarse)'});
s.navigator.userAgent='Android';s.navigator.maxTouchPoints=1;
let prompted=0;listeners.beforeinstallprompt({preventDefault(){},prompt:async()=>prompted++,userChoice:Promise.resolve({outcome:'accepted'})});await el('install').onclick();assert.equal(prompted,1);assert.match(el('install').textContent,/설치됨/);
s.navigator.userAgent='iPhone';await el('install').onclick();assert.match(el('app-message').textContent,/Safari/);
let prevented=0;listeners.touchmove({target:{closest:()=>null},preventDefault:()=>prevented++});listeners.touchmove({target:{closest:()=>({})},preventDefault:()=>prevented++});assert.equal(prevented,1);
const manifest=JSON.parse(fs.readFileSync('dist/manifest.webmanifest'));assert.equal(manifest.display,'fullscreen');for(const i of manifest.icons)assert(fs.existsSync('dist/'+i.src));assert(fs.readFileSync('dist/index.html','utf8').includes('manifest.webmanifest'));
console.log('PASS: all portrait and square viewports fill width/height, no bottom controls, options pause/resume and fullscreen/install');
})().catch(e=>{console.error(e);process.exit(1)});
