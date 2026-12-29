'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const soccer=fs.readFileSync('dist/zombie-soccer-view.js','utf8');
const section=soccer.slice(soccer.indexOf('let fullPending=false,lastAutoFullscreenAt=-Infinity;'),soccer.indexOf('function initSound(){'));
(async()=>{
 for(const embedded of [false,true]){
  const events={},hostCalls=[],root={style:{setProperty(){}}},button={setAttribute(){}};
  let calls=0,full=false,markedHidden=false;
  const doc={fullscreenElement:null,hidden:false,addEventListener(k,fn){events[k]=fn},exitFullscreen:async()=>{full=false;doc.fullscreenElement=null}};
  root.requestFullscreen=async()=>{calls++;full=true;doc.fullscreenElement=root};
  const host=action=>{
   if(!embedded)return null;
   if(action==='fullscreen-state')return full;
   hostCalls.push(action);
   if(action==='fullscreen-ensure'){full=true;calls++;return true}
   if(action==='fullscreen-toggle'){full=!full;return true}
   return null;
  };
  const context=vm.createContext({embedded,mobile:true,host,document:doc,root,window:{innerHeight:710,addEventListener(k,fn){events[k]=fn}},navigator:{userActivation:{isActive:true}},matchMedia:()=>({matches:markedHidden}),fitRenderSurface(){},$:()=>button,lang:'en',Date});
  vm.runInContext(section,context);
  const target={closest:()=>null},gesture=(type,extra={})=>events[type]({type,isTrusted:true,target,pointerType:'touch',isPrimary:true,...extra});
  const settle=()=>new Promise(r=>setImmediate(r));
  gesture('pointerup');await settle();assert.equal(calls,1);assert(full);
  gesture('touchend');gesture('click');await settle();assert.equal(calls,1);
  if(embedded)assert.deepEqual(hostCalls,['fullscreen-ensure']);
  full=false;doc.fullscreenElement=null;events[embedded?'zz-soccer-fullscreen':'fullscreenchange']();
  gesture('pointerup',{isTrusted:false});await settle();assert.equal(calls,1);
  gesture('pointerup',{target:{closest:()=>button}});await settle();assert.equal(calls,1);
  context.navigator.userActivation.isActive=false;gesture('pointerup');await settle();assert.equal(calls,1);
  context.navigator.userActivation.isActive=true;gesture('click');await settle();assert.equal(calls,2);assert(full);
  full=false;doc.fullscreenElement=null;events[embedded?'zz-soccer-fullscreen':'fullscreenchange']();
  markedHidden=true;gesture('click');await settle();assert.equal(calls,2);
  markedHidden=false;doc.hidden=true;gesture('click');await settle();assert.equal(calls,2);
  if(embedded)assert.deepEqual(hostCalls,['fullscreen-ensure','fullscreen-ensure'],'automatic Soccer entry never toggles or exits parent fullscreen');
 }
 console.log('PASS repeatable trusted Soccer gestures, embedded parent ensure and standalone, synthetic/hidden/immersive guard');
})().catch(e=>{console.error(e);process.exit(1)})
