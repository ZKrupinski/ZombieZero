'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ui=fs.readFileSync('dist/crane-ui.js','utf8'),css=fs.readFileSync('dist/crane.css','utf8'),style=fs.readFileSync('dist/style.css','utf8'),html=fs.readFileSync('dist/index.html','utf8');
const source=html.match(/<script id="zz-game-gesture-guard-v587">([\s\S]*?)<\/script>/)[1];
const events={},existing={draggable:true},dynamic={nodeType:1,draggable:true,matches:q=>q==='img',querySelectorAll:()=>[]},nested={draggable:true};let mutate,observed;
const document={nodeType:9,documentElement:{},querySelectorAll:()=>[existing],addEventListener:(name,fn,options)=>{events[name]={fn,options}}};
class MutationObserver{constructor(fn){mutate=fn;}observe(node,opts){observed={node,opts};}}
vm.runInNewContext(source,{document,MutationObserver});
assert.equal(existing.draggable,false);assert(observed.opts.subtree&&observed.opts.childList);
mutate([{addedNodes:[dynamic,{nodeType:1,matches:()=>false,querySelectorAll:()=>[nested]}]}]);assert.equal(dynamic.draggable,false);assert.equal(nested.draggable,false);
for(const name of ['contextmenu','dragstart','selectstart']){
 const {fn,options}=events[name];assert(options.capture&&!options.passive);
 let blocked=false;fn({target:{closest:()=>null},preventDefault(){blocked=true}});assert(blocked,'all document surfaces guarded');
 blocked=false;fn({target:{closest:()=>({})},preventDefault(){blocked=true}});assert(!blocked,'editable controls are exempt');
}
assert(!events.pointerdown&&!events.touchstart&&!events.touchmove,'normal game touch and scrolling remain available');
assert(style.includes('-webkit-touch-callout:none!important')&&style.includes('-webkit-user-drag:none!important'));
assert(style.includes('body img:not([tabindex])')&&style.includes('pointer-events:none!important'));
assert(css.includes('#radio-dialog img{pointer-events:none!important}'));
assert(css.includes('#radio-dialog #claw-joystick::before')&&css.includes('top:-65%;bottom:0'));
assert(ui.includes('img.draggable=false')&&ui.includes('joy.setPointerCapture?.(e.pointerId)'));
assert(!ui.includes('function suppressNativeGameGesture'),'single common guard independent of crane');
console.log('PASS global game gesture suppression, dynamic images and joystick input');
