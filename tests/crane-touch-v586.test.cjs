'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ui=fs.readFileSync('dist/crane-ui.js','utf8'),css=fs.readFileSync('dist/crane.css','utf8');
const start=ui.indexOf(' function suppressNativeGameGesture'),end=ui.indexOf(' const C=window.ZZCrane',start);
assert(start>=0&&end>start);
const events={};
vm.runInNewContext(ui.slice(start,end),{document:{addEventListener:(name,fn,options)=>{events[name]={fn,options}}}});
for(const name of ['contextmenu','dragstart','selectstart']){
 const {fn,options}=events[name];assert(options.capture&&!options.passive);
 let blocked=false;
 fn({target:{closest:q=>q==='main,dialog'?{}:null},preventDefault(){blocked=true}});assert(blocked);
 blocked=false;fn({target:{closest:()=>({})},preventDefault(){blocked=true}});assert(!blocked,'editable controls are exempt');
 blocked=false;fn({target:{closest:()=>null},preventDefault(){blocked=true}});assert(!blocked,'outside game is exempt');
}
assert(!events.pointerdown&&!events.touchstart,'normal game touch remains available');
assert(css.includes('-webkit-touch-callout:none!important')&&css.includes('-webkit-user-drag:none!important'));
assert(css.includes('#radio-dialog img{pointer-events:none!important}'));
assert(css.includes('#radio-dialog #claw-joystick::before')&&css.includes('top:-65%;bottom:0'));
assert(ui.includes('img.draggable=false')&&ui.includes('joy.setPointerCapture?.(e.pointerId)'));
console.log('PASS mobile native gesture suppression and extended joystick hit area');
